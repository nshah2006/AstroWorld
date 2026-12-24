// Self-check against real SQLite. Run from mobile/: node src/data/localRows.check.ts
// @ts-expect-error The app's tsconfig doesn't load Node types.
import assert from "node:assert/strict";
// @ts-expect-error The app's tsconfig doesn't load Node types.
import { randomUUID } from "node:crypto";
// @ts-expect-error The app's tsconfig doesn't load Node types.
import { DatabaseSync } from "node:sqlite";

// @ts-expect-error Node needs the .ts extension, and the app's tsconfig doesn't allow it.
import { toSyncState } from "../sync/syncState.ts";
// prettier-ignore
// @ts-expect-error Node needs the .ts extension, and the app's tsconfig doesn't allow it.
import { CATALOG_SQL, GEAR_SQL, insertGear, insertSession, insertSite, type LocalTransaction, matchesObject, OBJECTS_SQL, parseObservedAt, REMOVE_SITE_SQL, SESSIONS_SQL, SITES_SQL, toCatalog, toDateInput, toGear, toObjects, toSessions, toSites, toTimeInput } from "./localRows.ts";
import type { NewSession } from "./types";

const sqlite = new DatabaseSync(":memory:");
sqlite.function("uuid", () => randomUUID());
// PowerSync exposes each table as a view with INSTEAD OF triggers, so upserts that work on tables fail there too.
const tables: Record<string, string> = {
  data_owner: "user_id",
  celestial_objects: "name, magnitude, aliases",
  equipment_catalog: "brand, model, category, aperture_mm",
  equipment: "user_id, catalog_id, name, category, notes, created_at, updated_at, deleted",
  sites: "user_id, name, location_label, latitude, longitude, bortle, last_visited_at, created_at, updated_at, deleted",
  sessions:
    "user_id, plan_id, site_id, observed_at, location_label, latitude, longitude, conditions, notes, created_at, updated_at, deleted",
  session_objects: "user_id, session_id, object_id, created_at, updated_at, deleted",
  session_equipment: "user_id, session_id, equipment_id, created_at, updated_at, deleted",
};
for (const [name, columns] of Object.entries(tables)) {
  const all = ["id", ...columns.split(", ")];
  sqlite.exec(`
    CREATE TABLE data_${name}_ (id TEXT PRIMARY KEY NOT NULL, ${columns});
    CREATE VIEW ${name} AS SELECT * FROM data_${name}_;
    CREATE TRIGGER ${name}_insert INSTEAD OF INSERT ON ${name} BEGIN
      INSERT INTO data_${name}_ VALUES (${all.map((column) => `NEW.${column}`).join(", ")});
    END;
    CREATE TRIGGER ${name}_update INSTEAD OF UPDATE ON ${name} BEGIN
      UPDATE data_${name}_ SET ${all.map((column) => `${column} = NEW.${column}`).join(", ")} WHERE id = OLD.id;
    END;`);
}

const all = (sql: string) => sqlite.prepare(sql).all();
const tx: LocalTransaction = {
  execute: async (sql, params = []) => sqlite.prepare(sql).run(...params),
  get: async (sql, params = []) => {
    const row = sqlite.prepare(sql).get(...params);
    if (!row) throw new Error("Result set is empty");
    return row;
  },
  getOptional: async (sql, params = []) => sqlite.prepare(sql).get(...params) ?? null,
};
async function transaction(write: () => Promise<void>) {
  sqlite.exec("BEGIN");
  try {
    await write();
    sqlite.exec("COMMIT");
  } catch (error) {
    sqlite.exec("ROLLBACK");
    throw error;
  }
}

const now = new Date("2026-01-25T12:00:00Z");
const session = (over: Partial<NewSession> = {}): NewSession => ({
  observedAt: new Date("2026-01-24T12:00:00Z"),
  location: " Cedar Hill ",
  site: null,
  conditions: { moonIllumination: 0.31, seeing: 4 },
  notes: "Trapezium split",
  objectIds: ["M42", "jupiter"],
  gearIds: ["g1", "g2"],
  ...over,
});

// Nobody signed in: nothing is written.
await assert.rejects(transaction(() => insertSession(tx, "x", session(), now)));
assert.equal(all("SELECT * FROM sessions").length, 0);

sqlite.exec(`
  INSERT INTO data_owner VALUES ('owner', 'u1');
  INSERT INTO celestial_objects VALUES ('M42', 'Orion Nebula', 4, '["NGC1976"]'), ('jupiter', 'Jupiter', NULL, '[]'), ('M45', 'Pleiades', 1.6, NULL);
  INSERT INTO equipment_catalog VALUES ('xt8', 'Orion', 'XT8', 'telescope', 203), ('uhc', 'Lumicon', 'UHC', 'filter', NULL);`);

await transaction(() => insertGear(tx, "g1", { name: " 8″ Dob ", category: "telescope", catalogId: null }, now));
await transaction(() => insertGear(tx, "g2", { name: "25mm Plössl", category: "eyepiece", catalogId: null }, new Date(+now + 1000)));
assert.deepEqual(toGear(all(GEAR_SQL)), [
  { id: "g2", name: "25mm Plössl", type: "Eyepiece" },
  { id: "g1", name: "8″ Dob", type: "Telescope" },
]);

// Write and read back: owner, children, conditions.
await transaction(() => insertSession(tx, "s1", session(), now));
const [saved] = toSessions(all(SESSIONS_SQL));
assert.deepEqual([...saved.objects].sort(), ["Jupiter", "Orion Nebula"]);
assert.deepEqual(saved.gear.split(" · ").sort(), ["25mm Plössl", "8″ Dob"]);
assert.equal(saved.date, "JAN 24, 2026");
assert.equal(saved.location, "Cedar Hill");
assert.equal(saved.conditions, "Moon 31% · Seeing good");
assert.equal(saved.notes, "Trapezium split");
for (const table of ["sessions", "session_objects", "session_equipment", "equipment"]) {
  assert.equal(all(`SELECT * FROM ${table} WHERE user_id IS NOT 'u1' OR deleted IS NOT 0 OR created_at IS NULL`).length, 0, table);
}

// A failure on a child row leaves no half-saved session.
await assert.rejects(
  transaction(() =>
    insertSession({ ...tx, execute: (sql, params) => (sql.includes("session_equipment") ? Promise.reject(new Error("disk full")) : tx.execute(sql, params)) }, "s2", session(), now),
  ),
);
assert.equal(all("SELECT * FROM sessions").length, 1);
assert.equal(all("SELECT * FROM session_objects").length, 2);

// Sites: saved once, session stores only a rounded position, last visit comes from the log.
const site = { name: "Cedar Hill", location: "TX", latitude: 32.6207, longitude: -96.9553, bortle: null };
await transaction(() => insertSite(tx, "p1", site, now));
await transaction(() => insertSite(tx, "p2", site, now));
assert.deepEqual(toSites(all(SITES_SQL)), [{ ...site, id: "p1", lastVisited: null }]);
await transaction(() =>
  insertSession(tx, "s3", session({ site: { ...site, id: "p1", lastVisited: null }, objectIds: [], gearIds: [], conditions: {}, notes: "" }), now),
);
assert.deepEqual({ ...sqlite.prepare("SELECT site_id, latitude, longitude FROM sessions WHERE id = 's3'").get() }, { site_id: "p1", latitude: 32.6, longitude: -97 });
assert.equal(toSites(all(SITES_SQL))[0].lastVisited, "Jan 24, 2026");
const bare = toSessions(all(SESSIONS_SQL)).find(({ id }: { id: string }) => id === "s3")!;
assert.deepEqual([bare.objects, bare.gear, bare.conditions], [[], "", ""]);

// Soft delete hides the site and allows saving it again; the row itself stays for sync.
sqlite.prepare(REMOVE_SITE_SQL).run("p1");
assert.equal(all(SITES_SQL).length, 0);
assert.equal(all("SELECT * FROM sites WHERE deleted = 1").length, 1);
await transaction(() => insertSite(tx, "p3", site, now));
assert.equal(all(SITES_SQL)[0].id, "p3");

// Newest first across the server's and the device's timestamp formats; deleted and unknown rows don't break it.
sqlite.exec(`
  UPDATE sessions SET deleted = 1 WHERE id = 's3';
  INSERT INTO sessions (id, observed_at, conditions, deleted) VALUES ('new', '2026-01-24 23:00:00.000000Z', 'oops', 0), ('old', '2026-01-24 06:00:00Z', 'null', 0);
  INSERT INTO session_objects (id, session_id, object_id, deleted) VALUES ('a', 'new', 'M99', 0), ('b', 'new', 'M42', 1);`);
const listed = toSessions(all(SESSIONS_SQL));
assert.deepEqual(listed.map(({ id }: { id: string }) => id), ["new", "s1", "old"]);
assert.deepEqual([listed[0].objects, listed[0].conditions, listed[2].conditions], [["M99"], "", ""]);

// Catalogs.
const objects = toObjects(all(OBJECTS_SQL));
assert.deepEqual(objects.map(({ id }: { id: string }) => id), ["M45", "M42", "jupiter"]);
for (const query of ["ngc 1976", "m42", "Orion N", ""]) assert.equal(matchesObject(objects[1], query), true, query);
assert.equal(matchesObject(objects[1], "saturn"), false);
assert.deepEqual(toCatalog(all(CATALOG_SQL)).map(({ aperture }: { aperture: string }) => aperture), ["", "203mm · 8″"]);

// Typed dates.
assert.equal(+parseObservedAt("2026-01-24", "20:45", new Date(2026, 5, 1))!, +new Date(2026, 0, 24, 20, 45));
for (const [day, time] of [["2026-02-31", "20:45"], ["2026-01-24", "24:00"], ["2026-01-24", "8:45 PM"], ["", ""], ["2027-01-01", "00:00"]]) {
  assert.equal(parseObservedAt(day, time, new Date(2026, 5, 1)), null, `${day} ${time}`);
}
const minute = new Date(2026, 0, 4, 5, 6);
assert.equal(+parseObservedAt(toDateInput(minute), toTimeInput(minute), minute)!, +minute);

// Sync state.
const idle = { connected: true, connecting: false, downloading: false, uploading: false, hasSynced: true };
const down = { ...idle, connected: false };
assert.equal(toSyncState(true, 0, idle), "synced");
assert.equal(toSyncState(true, 1, idle), "syncing");
assert.equal(toSyncState(true, 0, { ...idle, hasSynced: false }), "syncing");
assert.equal(toSyncState(false, 0, idle), "offline");
assert.equal(toSyncState(true, 0, down), "offline");
assert.equal(toSyncState(true, 0, { ...down, connecting: true }), "syncing");
assert.equal(toSyncState(true, 0, { ...down, connecting: true, downloadError: new Error() }), "offline");

console.info("localRows: ok");
