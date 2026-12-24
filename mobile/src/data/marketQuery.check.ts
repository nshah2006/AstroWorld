// Self-check for marketQuery. Run: node src/data/marketQuery.check.ts
// @ts-expect-error The app's tsconfig doesn't load Node types.
import assert from "node:assert/strict";

import {
  boundingBox,
  cursorFilter,
  type ListingCursor,
  type ListingRow,
  loadListingPage,
  milesBetween,
  normalizeFilters,
  searchPattern,
  toListing,
  // @ts-expect-error Node needs the .ts extension, and the app's tsconfig doesn't allow it.
} from "./marketQuery.ts";

const dallas = { latitude: 32.78, longitude: -96.8 };
const row = (id: number, latitude: number | null, longitude: number | null = -96.8): ListingRow => ({
  id: String(id).padStart(4, "0"),
  seller_id: "s",
  title: `Listing ${id}`,
  description: "",
  category: "telescopes",
  condition: "like_new",
  price_cents: 42550,
  location_label: "Plano, TX",
  latitude,
  longitude,
  created_at: "2026-12-15T12:00:00.123456+00:00",
  seller: { display_name: "Noah Kim", username: null, created_at: "2026-12-15T12:00:00+00:00" },
  listing_photos: [{ storage_path: "b" }, { storage_path: "a" }],
});

// Search text
assert.equal(searchPattern("  50% off_x\\y "), "%50\\%%off\\_x\\\\y%");
assert.equal(searchPattern('a*b,(c)"'), '%a_b,(c)"%');

// Cursors
assert.equal(cursorFilter(row(1, 0), true), "price_cents.gt.42550,and(price_cents.eq.42550,id.gt.0001)");
assert.equal(
  cursorFilter(row(1, 0), false),
  'created_at.lt."2026-12-15T12:00:00.123456+00:00",and(created_at.eq."2026-12-15T12:00:00.123456+00:00",id.lt.0001)',
);

// Distance: Dallas to Houston is about 225 miles
assert.ok(Math.abs(milesBetween(dallas, { latitude: 29.76, longitude: -95.37 }) - 225) < 3);
assert.ok(milesBetween({ latitude: 0, longitude: 179.9 }, { latitude: 0, longitude: -179.9 }) < 14);
const box = boundingBox(dallas, 50);
assert.ok(Math.abs(milesBetween(dallas, { latitude: box.north, longitude: -96.8 }) - 50) < 0.01);
assert.ok(milesBetween(dallas, { latitude: 32.78, longitude: box.east }) >= 50);
const fiji = boundingBox({ latitude: -17, longitude: 179.9 }, 50);
assert.ok(fiji.west > 0 && fiji.east < 0);
assert.deepEqual([boundingBox({ latitude: 89.9, longitude: 0 }, 50)].map(({ west, east }) => [west, east]), [[-180, 180]]);

// Distance options do nothing without a position, and the position stays out of queries that don't need it
assert.equal(normalizeFilters({ maxDistanceMiles: 10, sort: "Nearest" }).maxDistanceMiles, undefined);
assert.equal(normalizeFilters({ near: dallas, sort: "Newest" }).near, undefined);

// Labels, dollars, photo order
const listing = toListing(row(1, 32.78), dallas, (path) => `u/${path}`);
assert.deepEqual(
  [listing.price, listing.condition, listing.category, listing.distance, listing.image, listing.initials, listing.memberSince],
  [425.5, "Like new", "Telescopes", "Under 1 mi", "u/b", "NK", "December 2026"],
);
assert.equal(toListing(row(1, null), dallas, String).distance, null);
assert.equal(toListing({ ...row(1, null), seller: null, listing_photos: [] }, undefined, String).image, null);

// Paging: read everything through "Load more" and compare with the source
async function readAll(rows: ListingRow[], filters: Parameters<typeof loadListingPage>[0]) {
  let requests = 0;
  const pages: string[][] = [];
  let cursor: ListingCursor | undefined = {};
  while (cursor) {
    const page = await loadListingPage(filters, cursor, async (after, limit) => {
      requests++;
      const start = after ? rows.findIndex(({ id }) => id === after.id) + 1 : 0;
      return rows.slice(start, start + limit);
    });
    pages.push(page.rows.map(({ id }) => id));
    cursor = page.next;
  }
  return { pages, requests };
}
const ids = (rows: ListingRow[]) => rows.map(({ id }) => id);

const plain = Array.from({ length: 45 }, (_, i) => row(i, null));
assert.deepEqual((await readAll(plain, {})).pages.flat(), ids(plain));
assert.deepEqual((await readAll(plain.slice(0, 40), {})).pages.map((page) => page.length), [20, 20]);
assert.deepEqual((await readAll([], {})).pages, [[]]);

// 30 rows in the box corner come first: page one must skip past them, not come back empty
const corner = [...Array.from({ length: 30 }, (_, i) => row(i, 33.4, -96.1)), row(30, 32.8), row(31, 32.9)];
assert.deepEqual((await readAll(corner, { near: dallas, maxDistanceMiles: 50 })).pages, [["0030", "0031"]]);

// Nearest: one request, closest first, no position last
const spread = [row(99, null), ...Array.from({ length: 30 }, (_, i) => row(i, 33.78 - i / 100))];
const nearest = await readAll(spread, { near: dallas, sort: "Nearest" });
assert.equal(nearest.requests, 1);
assert.deepEqual(nearest.pages.map((page) => page.length), [20, 11]);
assert.deepEqual([nearest.pages[0][0], nearest.pages[1].at(-1)], ["0029", "0099"]);

process.stdout.write("marketQuery: all checks passed\n");
