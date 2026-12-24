// Marketplace query logic. No React Native or "@/" runtime imports, so marketQuery.check.ts runs in plain Node.
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Coordinates, Listing, ListingDraft, ListingFilters, PublishStep } from "./types";

const PAGE_SIZE = 20;
export const NEAREST_LIMIT = 500;
const EARTH_RADIUS_MILES = 3958.8;

/** Database value -> label. */
export const CATEGORY_LABELS: Record<string, string> = {
  telescopes: "Telescopes",
  mounts: "Mounts",
  eyepieces: "Eyepieces",
  cameras: "Cameras",
  accessories: "Accessories",
};
export const CONDITION_LABELS: Record<string, string> = {
  new: "New",
  like_new: "Like new",
  excellent: "Excellent",
  good: "Good",
  fair: "Fair",
};

/** An unknown label is passed through, so it matches nothing instead of dropping the filter. */
export const toDbValue = (labels: Record<string, string>, label: string) =>
  Object.keys(labels).find((key) => labels[key] === label) ?? label;

export type ListingRow = {
  id: string;
  seller_id: string;
  title: string;
  description: string;
  category: string;
  condition: string;
  price_cents: number;
  location_label: string;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
  seller: { display_name: string; username: string | null; created_at: string } | null;
  listing_photos: { storage_path: string }[];
};

// listings also reaches profiles through listing_saves, so the embed names its foreign key.
const LISTING_SELECT =
  "id,seller_id,title,description,category,condition,price_cents,location_label,latitude,longitude,created_at," +
  "seller:profiles!listings_seller_id_fkey(display_name,username,created_at),listing_photos(storage_path)";

/** Words match in order. PostgREST turns * into % and has no escape for it, so a typed * matches any one character. */
export const searchPattern = (text: string) =>
  `%${text.trim().replace(/[\\%_]/g, "\\$&").replaceAll("*", "_").replace(/\s+/g, "%")}%`;

/** Rows after `row` in the current order, with id breaking ties. */
export function cursorFilter(row: Pick<ListingRow, "id" | "created_at" | "price_cents">, byPrice: boolean) {
  const [column, op, value] = byPrice ? ["price_cents", "gt", row.price_cents] : ["created_at", "lt", `"${row.created_at}"`];
  return `${column}.${op}.${value},and(${column}.eq.${value},id.${op}.${row.id})`;
}

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
const toDegrees = (radians: number) => (radians * 180) / Math.PI;

/** Box around a circle. west > east means it crosses the antimeridian; near a pole it spans every longitude. */
export function boundingBox({ latitude, longitude }: Coordinates, miles: number) {
  const radius = miles / EARTH_RADIUS_MILES;
  const south = latitude - toDegrees(radius);
  const north = latitude + toDegrees(radius);
  if (south <= -90 || north >= 90) return { south, north, west: -180, east: 180 };
  const spread = toDegrees(Math.asin(Math.sin(radius) / Math.cos(toRadians(latitude))));
  const west = longitude - spread;
  const east = longitude + spread;
  return { south, north, west: west < -180 ? west + 360 : west, east: east > 180 ? east - 360 : east };
}

export function milesBetween(a: Coordinates, b: Coordinates) {
  const h =
    Math.sin(toRadians(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(toRadians(a.latitude)) * Math.cos(toRadians(b.latitude)) * Math.sin(toRadians(b.longitude - a.longitude) / 2) ** 2;
  return 2 * EARTH_RADIUS_MILES * Math.asin(Math.min(1, Math.sqrt(h)));
}

function milesAway({ latitude, longitude }: ListingRow, near?: Coordinates) {
  return near && latitude !== null && longitude !== null ? milesBetween(near, { latitude, longitude }) : null;
}

/** Drops what can't apply without a position, and the position when nothing on the server needs it. */
export function normalizeFilters(filters: ListingFilters): ListingFilters {
  const query = filters.query?.trim() || undefined;
  if (filters.near && (filters.maxDistanceMiles !== undefined || filters.sort === "Nearest")) return { ...filters, query };
  const sort = filters.sort === "Price: low" ? filters.sort : "Newest";
  return { ...filters, query, near: undefined, maxDistanceMiles: undefined, sort };
}

/** Sorts by price when asked, otherwise newest first. */
export function listingsQuery(client: SupabaseClient, filters: ListingFilters, after: ListingRow | undefined, limit: number) {
  const byPrice = filters.sort === "Price: low";
  // RLS also returns the seller's own sold and removed listings.
  let request = client.from("listings").select(LISTING_SELECT).eq("status", "active");
  if (filters.sellerId) request = request.eq("seller_id", filters.sellerId);
  if (filters.category) request = request.eq("category", toDbValue(CATEGORY_LABELS, filters.category));
  if (filters.condition) request = request.eq("condition", toDbValue(CONDITION_LABELS, filters.condition));
  if (filters.maxPrice !== undefined) request = request.lte("price_cents", Math.round(filters.maxPrice * 100));
  if (filters.query) request = request.ilike("title", searchPattern(filters.query));
  if (filters.near && filters.maxDistanceMiles !== undefined) {
    const { south, north, west, east } = boundingBox(filters.near, filters.maxDistanceMiles);
    request = request.gte("latitude", south).lte("latitude", north);
    request =
      west > east
        ? request.or(`longitude.gte.${west},longitude.lte.${east}`)
        : request.gte("longitude", west).lte("longitude", east);
  }
  if (after) request = request.or(cursorFilter(after, byPrice));
  return request
    .order(byPrice ? "price_cents" : "created_at", { ascending: byPrice })
    .order("id", { ascending: byPrice })
    .order("position", { referencedTable: "listing_photos" })
    .limit(limit);
}

/** Where the next page starts: after a row on the server, or in rows already fetched and sorted here. */
export type ListingCursor = { after?: ListingRow; rest?: ListingRow[] };
export type ListingPage = { rows: ListingRow[]; next?: ListingCursor };

export async function loadListingPage(
  { near, maxDistanceMiles = Infinity, sort }: ListingFilters,
  cursor: ListingCursor,
  fetchRows: (after: ListingRow | undefined, limit: number) => Promise<ListingRow[]>,
): Promise<ListingPage> {
  // The box has corners outside the circle. Listings without a position only get past the server when no distance is set.
  const inRange = (row: ListingRow) => (milesAway(row, near) ?? 0) <= maxDistanceMiles;

  if (near && sort === "Nearest") {
    // shortcut: sorts only the 500 newest matches on the device, use a distance function in the database past that.
    const rows =
      cursor.rest ??
      (await fetchRows(undefined, NEAREST_LIMIT))
        .filter(inRange)
        .sort((a, b) => (milesAway(a, near) ?? Number.MAX_VALUE) - (milesAway(b, near) ?? Number.MAX_VALUE));
    const rest = rows.slice(PAGE_SIZE);
    return { rows: rows.slice(0, PAGE_SIZE), next: rest.length ? { rest } : undefined };
  }

  let { after } = cursor;
  for (;;) {
    const fetched = await fetchRows(after, PAGE_SIZE + 1);
    const page = fetched.slice(0, PAGE_SIZE);
    const more = fetched.length > PAGE_SIZE;
    after = page.at(-1);
    const rows = page.filter(inRange);
    // Keep going when every row was in a corner, so "Load more" never adds nothing while matches remain.
    if (rows.length || !more) return { rows, next: more ? { after } : undefined };
  }
}

function formatMiles(miles: number) {
  return miles < 1 ? "Under 1 mi" : `${Math.round(miles).toLocaleString("en-US")} mi`;
}

export function toListing(row: ListingRow, near: Coordinates | undefined, photoUrl: (path: string) => string): Listing {
  const miles = milesAway(row, near);
  const photos = row.listing_photos.map((photo) => photoUrl(photo.storage_path));
  const seller = row.seller?.display_name.trim() || row.seller?.username || "AstroWorld member";
  return {
    id: row.id,
    sellerId: row.seller_id,
    title: row.title,
    // shortcut: every price is shown as US dollars, format by listings.currency when others are allowed.
    price: row.price_cents / 100,
    condition: CONDITION_LABELS[row.condition] ?? row.condition,
    distance: miles === null ? null : formatMiles(miles),
    category: CATEGORY_LABELS[row.category] ?? row.category,
    location: row.location_label,
    description: row.description,
    image: photos[0] ?? null,
    photos,
    seller,
    initials: seller
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => Array.from(word)[0])
      .join("")
      .toUpperCase(),
    memberSince: row.seller
      ? new Date(row.seller.created_at).toLocaleDateString("en-US", { month: "long", year: "numeric" })
      : null,
  };
}

/** "1,200.50" -> 120050 cents; null for anything that isn't plainly a price, such as "12,50". */
export function parsePrice(text: string): number | null {
  const trimmed = text.trim();
  if (!/^(\d{1,3}(,\d{3})+|\d+)(\.\d{1,2})?$/.test(trimmed)) return null;
  const cents = Math.round(Number(trimmed.replaceAll(",", "")) * 100);
  return cents <= 2_147_483_647 ? cents : null; // Postgres integer
}

const toBytes = (base64: string) => Uint8Array.from(atob(base64), (char) => char.charCodeAt(0)).buffer;

/**
 * Photos first, then the listing as `removed` (which RLS hides from everyone else), and `active` last, so a listing is
 * never public half-finished. Every step can be repeated with the same draft: ids and paths are fixed before the first try.
 * shortcut: a draft that is given up leaves its photos and hidden row behind, clean them up on the server if they add up.
 */
export async function publishListing(
  client: SupabaseClient,
  sellerId: string,
  draft: ListingDraft,
  uploaded: Set<string>,
  onStep: (step: PublishStep) => void,
) {
  const paths = draft.photos.map((photo) => `${sellerId}/${draft.id}/${photo.number}.jpg`);
  for (const [index, path] of paths.entries()) {
    if (uploaded.has(path)) continue;
    onStep({ name: "photos", photo: index + 1 });
    const { error } = await client.storage
      .from("listing-photos")
      .upload(path, toBytes(draft.photos[index].base64), { contentType: "image/jpeg" });
    // Already there: an earlier try got through but its answer was lost. A path always means the same photo.
    if (error && (error as { statusCode?: string }).statusCode !== "409") throw error;
    uploaded.add(path);
  }

  onStep({ name: "saving" });
  await client
    .from("listings")
    .upsert({
      id: draft.id,
      seller_id: sellerId,
      title: draft.title.trim(),
      description: draft.description.trim(),
      category: toDbValue(CATEGORY_LABELS, draft.category),
      condition: toDbValue(CONDITION_LABELS, draft.condition),
      price_cents: draft.priceCents,
      location_label: draft.location.trim(),
      latitude: draft.coordinates?.latitude ?? null,
      longitude: draft.coordinates?.longitude ?? null,
      status: "removed",
    })
    .throwOnError();
  if (paths.length) {
    const rows = paths.map((path, position) => ({
      id: draft.photos[position].id,
      listing_id: draft.id,
      // The form the schema documents, with the bucket name in front.
      storage_path: `listing-photos/${path}`,
      position,
    }));
    await client.from("listing_photos").upsert(rows, { ignoreDuplicates: true }).throwOnError();
  }

  onStep({ name: "activating" });
  const { data } = await client.from("listings").update({ status: "active" }).eq("id", draft.id).select("id").throwOnError();
  // An update that matches no row is not an error to Postgres.
  if (!data.length) throw new Error("Listing was not published");
}
