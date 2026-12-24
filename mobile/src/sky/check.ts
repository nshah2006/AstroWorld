// Self-check against independent references. Run from mobile/: node src/sky/check.ts
import { Body } from "astronomy-engine";

// @ts-expect-error Node needs the .ts extension; tsc only allows it behind a flag.
import { FIGURES, MESSIER, STARS } from "./catalog.ts";
// @ts-expect-error As above.
import { bodyPosition, fixedSky, type Horizontal, type Place, project, riseSet } from "./positions.ts";

const MAX_ERROR_DEGREES = 1;
const MAX_ERROR_MINUTES = 3;

const LONDON: Place = { latitude: 51.5, longitude: 0 };
const EDINBURGH: Place = { latitude: 56, longitude: -3.2 };
const SYDNEY: Place = { latitude: -33.9, longitude: 151.2 };
const WINTER = "2027-01-15T22:00:00Z";
const SPRING = "2026-10-10T12:00:00Z";

// Bodies: JPL Horizons API, quantity 4 (apparent, refracted), queried 2026-12-23.
// Messier: OpenNGC coordinates through astropy 7.1.1 (ERFA) with 1010 hPa, 10 C refraction.
const REFERENCES: [string | Body, Place, string, azimuth: number, altitude: number][] = [
  [Body.Jupiter, LONDON, WINTER, 102.874971, 27.856816],
  [Body.Mars, LONDON, WINTER, 92.21101, 16.223514],
  [Body.Moon, LONDON, WINTER, 257.389398, 27.518443],
  [Body.Saturn, SYDNEY, SPRING, 32.856171, 49.352105],
  ["M42", LONDON, WINTER, 181.152, 33.145],
  ["M31", LONDON, WINTER, 289.179, 40.25],
  ["M81", LONDON, WINTER, 35.214, 55.827],
  ["M6", SYDNEY, SPRING, 244.575, 21.238],
];

// Jupiter: JPL Horizons (true visual horizon). Moon: USNO rstt API. M42: astropy, geometric altitude -34 arcminutes.
const TIMES: [string | Body, "rise" | "set", string][] = [
  [Body.Jupiter, "rise", "2027-01-15T18:55:00Z"],
  [Body.Jupiter, "set", "2027-01-16T09:27:00Z"],
  [Body.Moon, "rise", "2027-01-15T10:27:00Z"],
  ["M42", "rise", "2027-01-15T16:21:00Z"],
  ["M42", "set", "2027-01-16T03:32:00Z"],
];

function check(ok: boolean, message: string) {
  if (!ok) throw new Error(`FAILED: ${message}`);
  console.info(`ok  ${message}`);
}

function target(id: string | Body) {
  const entry = MESSIER.find(([messierId]) => messierId === id);
  return entry ? { ra: entry[4], dec: entry[5] } : (id as Body);
}

function separation(a: Horizontal, b: Horizontal) {
  const rad = Math.PI / 180;
  const cosine =
    Math.sin(a.altitude * rad) * Math.sin(b.altitude * rad) +
    Math.cos(a.altitude * rad) * Math.cos(b.altitude * rad) * Math.cos((a.azimuth - b.azimuth) * rad);
  return Math.acos(Math.min(1, cosine)) / rad;
}

for (const [id, place, time, azimuth, altitude] of REFERENCES) {
  const date = new Date(time);
  const where = target(id);
  const actual = typeof where === "string" ? bodyPosition(where, place, date) : fixedSky(place, date)(where);
  const error = separation(actual, { azimuth, altitude });
  check(error < MAX_ERROR_DEGREES, `${id} position error ${error.toFixed(4)} degrees`);
}

for (const [id, event, time] of TIMES) {
  const actual = riseSet(target(id), LONDON, new Date(WINTER))[event];
  const error = actual ? Math.abs(actual.getTime() - Date.parse(time)) / 60000 : Infinity;
  check(error < MAX_ERROR_MINUTES, `${id} ${event} error ${error.toFixed(1)} minutes`);
}

const pattern = (id: string, place: Place) => riseSet(target(id), place, new Date(WINTER)).pattern;
check(pattern("M81", LONDON) === "alwaysUp", "M81 is circumpolar from London");
check(pattern("M81", SYDNEY) === "neverRises", "M81 never rises from Sydney");
check(pattern("M7", EDINBURGH) === "neverRises", "M7 never rises from Edinburgh");

check(project({ altitude: 0, azimuth: 0 }).y === -1, "north is up on the map");
check(project({ altitude: 0, azimuth: 90 }).x === -1, "east is left on the map");

const starNames = new Set(STARS.map(([name]) => name));
check(MESSIER.length === 110 && MESSIER.every(([id], index) => id === `M${index + 1}`), "catalog holds M1 to M110 in order");
check(FIGURES.flat().every((name) => starNames.has(name)), "every figure star is in the catalog");
