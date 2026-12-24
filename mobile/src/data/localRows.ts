// SQL and row mapping for local-first data. No React Native or "@/" imports, so localRows.check.ts can run it in Node.
import type {
  CelestialObject,
  EquipmentModel,
  GearItem,
  NewGear,
  NewSession,
  NewSite,
  ObservationSession,
  SavedSite,
  SessionConditions,
} from "./types";

/** The part of a PowerSync transaction used here. */
export type LocalTransaction = {
  execute: (sql: string, params?: unknown[]) => Promise<unknown>;
  get: <T>(sql: string, params?: unknown[]) => Promise<T>;
  getOptional: <T>(sql: string, params?: unknown[]) => Promise<T | null>;
};

export const SEEING_LEVELS = ["Very poor", "Poor", "Fair", "Good", "Excellent"];
export const GEAR_CATEGORIES = ["telescope", "mount", "eyepiece", "camera", "binoculars", "filter", "accessory"];

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const percent = (fraction: number) => `${Math.round(fraction * 100)}%`;
const pad = (value: number) => String(value).padStart(2, "0");

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });

/** Synced and local timestamps are written differently, and Hermes parses only this form reliably. */
const isoColumn = (column: string) => `strftime('%Y-%m-%dT%H:%M:%SZ', ${column})`;

// ─────────────────────────────────────────── reads

export type SessionRow = {
  id: string;
  observed_at: string;
  location_label: string | null;
  notes: string | null;
  conditions: string | null;
  /** JSON array of names. */
  objects: string;
  gear: string | null;
};

// Gear removed since still belongs to the night it was used, so equipment.deleted is ignored here.
export const SESSIONS_SQL = `
  SELECT s.id, ${isoColumn("s.observed_at")} AS observed_at, s.location_label, s.notes, s.conditions,
    (SELECT json_group_array(coalesce(o.name, so.object_id))
       FROM session_objects so LEFT JOIN celestial_objects o ON o.id = so.object_id
      WHERE so.session_id = s.id AND so.deleted = 0) AS objects,
    (SELECT group_concat(e.name, ' · ')
       FROM session_equipment se JOIN equipment e ON e.id = se.equipment_id
      WHERE se.session_id = s.id AND se.deleted = 0) AS gear
  FROM sessions s
  WHERE s.deleted = 0
  ORDER BY datetime(s.observed_at) DESC, datetime(s.created_at) DESC, s.id`;

function describeConditions(json: string | null): string {
  let conditions: SessionConditions | null;
  try {
    conditions = JSON.parse(json || "{}");
  } catch {
    return "";
  }
  const { moonIllumination, seeing, cloudCover } = conditions ?? {};
  const level = typeof seeing === "number" ? SEEING_LEVELS[seeing - 1] : undefined;
  return [
    typeof moonIllumination === "number" && `Moon ${percent(moonIllumination)}`,
    level && `Seeing ${level.toLowerCase()}`,
    typeof cloudCover === "number" && `Clouds ${percent(cloudCover)}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

export const toSessions = (rows: readonly SessionRow[]): ObservationSession[] =>
  rows.map((row) => ({
    id: row.id,
    date: formatDate(row.observed_at).toUpperCase(),
    location: row.location_label ?? "",
    objects: JSON.parse(row.objects),
    gear: row.gear ?? "",
    conditions: describeConditions(row.conditions),
    notes: row.notes ?? "",
  }));

export const OBJECTS_SQL = `SELECT id, name, aliases FROM celestial_objects ORDER BY magnitude IS NULL, magnitude, name`;

/** "NGC 1976", "ngc1976" and "Ngc 1976" all have to match. */
const searchable = (text: string) => text.toLowerCase().replace(/\s/g, "");

export const toObjects = (rows: readonly { id: string; name: string; aliases: string | null }[]): CelestialObject[] =>
  rows.map(({ id, name, aliases }) => ({ id, name, searchText: searchable(`${id} ${name} ${aliases ?? ""}`) }));

export const matchesObject = (object: CelestialObject, query: string) => object.searchText.includes(searchable(query));

export const GEAR_SQL = `SELECT id, name, category FROM equipment WHERE deleted = 0 ORDER BY datetime(created_at) DESC, id`;

export const toGear = (rows: readonly { id: string; name: string; category: string }[]): GearItem[] =>
  rows.map(({ id, name, category }) => ({ id, name, type: capitalize(category) }));

export const CATALOG_SQL = `SELECT id, brand, model, category, aperture_mm FROM equipment_catalog ORDER BY brand, model`;

type CatalogRow = { id: string; brand: string; model: string; category: string; aperture_mm: number | null };

export const toCatalog = (rows: readonly CatalogRow[]): EquipmentModel[] =>
  rows.map(({ aperture_mm: mm, ...row }) => ({
    ...row,
    aperture: mm === null ? "" : `${mm}mm · ${Number((mm / 25.4).toFixed(1))}″`,
  }));

type SiteRow = {
  id: string;
  name: string;
  location_label: string | null;
  latitude: number;
  longitude: number;
  bortle: number | null;
  last_visited: string | null;
};

export const SITES_SQL = `
  SELECT id, name, location_label, latitude, longitude, bortle,
    coalesce(
      (SELECT max(${isoColumn("s.observed_at")}) FROM sessions s WHERE s.site_id = sites.id AND s.deleted = 0),
      ${isoColumn("last_visited_at")}
    ) AS last_visited
  FROM sites
  WHERE deleted = 0
  ORDER BY datetime(created_at) DESC, id`;

export const toSites = (rows: readonly SiteRow[]): SavedSite[] =>
  rows.map(({ location_label, last_visited, ...row }) => ({
    ...row,
    location: location_label ?? "",
    lastVisited: last_visited && formatDate(last_visited),
  }));

// ─────────────────────────────────────────── writes

/** Throws when nobody is signed in, which rolls the transaction back. */
async function readOwner(tx: LocalTransaction): Promise<string> {
  return (await tx.get<{ user_id: string }>("SELECT user_id FROM data_owner")).user_id;
}

/** About 10 km: enough for the sky, too coarse to give away where someone observes. */
const roundCoordinate = (degrees: number | undefined) => (degrees === undefined ? null : Math.round(degrees * 10) / 10);

/** Run inside one transaction, so a session never exists without its objects and gear. */
export async function insertSession(tx: LocalTransaction, id: string, session: NewSession, now: Date) {
  const userId = await readOwner(tx);
  const createdAt = now.toISOString();
  await tx.execute(
    `INSERT INTO sessions
       (id, user_id, site_id, observed_at, location_label, latitude, longitude, conditions, notes, created_at, deleted)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    [
      id,
      userId,
      session.site?.id ?? null,
      session.observedAt.toISOString(),
      session.location.trim(),
      roundCoordinate(session.site?.latitude),
      roundCoordinate(session.site?.longitude),
      JSON.stringify(session.conditions),
      session.notes.trim(),
      createdAt,
    ],
  );
  for (const objectId of session.objectIds) {
    await tx.execute(
      "INSERT INTO session_objects (id, user_id, session_id, object_id, created_at, deleted) VALUES (uuid(), ?, ?, ?, ?, 0)",
      [userId, id, objectId, createdAt],
    );
  }
  for (const gearId of session.gearIds) {
    await tx.execute(
      "INSERT INTO session_equipment (id, user_id, session_id, equipment_id, created_at, deleted) VALUES (uuid(), ?, ?, ?, ?, 0)",
      [userId, id, gearId, createdAt],
    );
  }
}

export async function insertGear(tx: LocalTransaction, id: string, gear: NewGear, now: Date) {
  await tx.execute(
    "INSERT INTO equipment (id, user_id, catalog_id, name, category, notes, created_at, deleted) VALUES (?, ?, ?, ?, ?, '', ?, 0)",
    [id, await readOwner(tx), gear.catalogId, gear.name.trim(), gear.category, now.toISOString()],
  );
}

/** Does nothing when the same place is already saved. */
export async function insertSite(tx: LocalTransaction, id: string, site: NewSite, now: Date) {
  const userId = await readOwner(tx);
  const saved = await tx.getOptional("SELECT id FROM sites WHERE name = ? AND location_label = ? AND deleted = 0", [
    site.name,
    site.location,
  ]);
  if (saved) return;
  await tx.execute(
    `INSERT INTO sites (id, user_id, name, location_label, latitude, longitude, bortle, created_at, deleted)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    [id, userId, site.name, site.location, site.latitude, site.longitude, site.bortle, now.toISOString()],
  );
}

export const REMOVE_SITE_SQL = "UPDATE sites SET deleted = 1 WHERE id = ?";

// ─────────────────────────────────────────── form dates

export const toDateInput = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const toTimeInput = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

/** "2026-01-24" and "20:45" in the device's time zone. null when it isn't a real date and time, or hasn't happened yet. */
export function parseObservedAt(dateText: string, timeText: string, now: Date): Date | null {
  const day = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(dateText.trim());
  const time = /^(\d{1,2}):(\d{2})$/.exec(timeText.trim());
  if (!day || !time) return null;
  const [year, month, date, hours, minutes] = [...day.slice(1), ...time.slice(1)].map(Number);
  const parsed = new Date(year, month - 1, date, hours, minutes);
  // Date rolls 31 February over into March instead of refusing it.
  const real = parsed.getMonth() === month - 1 && parsed.getDate() === date && hours < 24 && minutes < 60;
  return real && parsed <= now ? parsed : null;
}
