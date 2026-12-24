// Pure sky math: place + time + catalog in, positions out. No React Native or "@/" imports, so check.ts runs in Node.
import {
  Body,
  DefineStar,
  Equator,
  Horizon,
  HorizonFromVector,
  Observer,
  RotateVector,
  Rotation_EQJ_HOR,
  SearchRiseSet,
  Spherical,
  VectorFromSphere,
} from "astronomy-engine";

export type Place = { latitude: number; longitude: number };
/** Degrees. Altitude includes normal refraction; azimuth runs clockwise from north. */
export type Horizontal = { altitude: number; azimuth: number };
/** J2000 RA in hours, Dec in degrees. */
export type FixedTarget = { ra: number; dec: number };
/** `null` rise or set: none within two days. */
export type RiseSet = { pattern: "risesAndSets" | "alwaysUp" | "neverRises"; rise: Date | null; set: Date | null };

const SEARCH_DAYS = 2;

const observerAt = (place: Place) => new Observer(place.latitude, place.longitude, 0);

/** Returns a converter for J2000 coordinates, so one precession + nutation + rotation matrix serves the whole catalog. */
export function fixedSky(place: Place, date: Date): (target: FixedTarget) => Horizontal {
  const rotation = Rotation_EQJ_HOR(date, observerAt(place));
  return ({ ra, dec }) => {
    const { lat, lon } = HorizonFromVector(RotateVector(rotation, VectorFromSphere(new Spherical(dec, ra * 15, 1), date)), "normal");
    return { altitude: lat, azimuth: lon };
  };
}

/** Topocentric, so the Moon's parallax (up to 1 degree) is included. */
export function bodyPosition(body: Body, place: Place, date: Date): Horizontal {
  const observer = observerAt(place);
  const { ra, dec } = Equator(body, date, observer, true, true);
  const { altitude, azimuth } = Horizon(date, observer, ra, dec, "normal");
  return { altitude, azimuth };
}

/** The current pass when the target is up, otherwise its next one. */
export function riseSet(target: Body | FixedTarget, place: Place, date: Date): RiseSet {
  let body: Body;
  if (typeof target === "string") body = target;
  else {
    body = Body.Star1;
    DefineStar(body, target.ra, target.dec, 1000);
  }
  const observer = observerAt(place);
  const isUp = bodyPosition(body, place, date).altitude > 0;
  const rise = SearchRiseSet(body, observer, +1, date, isUp ? -SEARCH_DAYS : SEARCH_DAYS)?.date ?? null;
  const set = SearchRiseSet(body, observer, -1, isUp ? date : (rise ?? date), SEARCH_DAYS)?.date ?? null;
  return { pattern: rise || set ? "risesAndSets" : isUp ? "alwaysUp" : "neverRises", rise, set };
}

/** Zenith-centred, equal steps of altitude: radius 0 is overhead, 1 the horizon. North is up, so east is left (looking up). */
export function project({ altitude, azimuth }: Horizontal): { x: number; y: number } {
  const radius = (90 - altitude) / 90;
  const angle = (azimuth * Math.PI) / 180;
  return { x: -radius * Math.sin(angle), y: -radius * Math.cos(angle) };
}
