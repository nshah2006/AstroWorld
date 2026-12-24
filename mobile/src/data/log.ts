// Local-first: sessions, gear and the reference catalogs, read from and written to the on-device database.
import { Body, Illumination } from "astronomy-engine";

import { db, newId, useQuery } from "@/sync/local";
import { useLocalList } from "@/sync/useLocalList";
import {
  CATALOG_SQL,
  GEAR_SQL,
  insertGear,
  insertSession,
  OBJECTS_SQL,
  SESSIONS_SQL,
  toCatalog,
  toGear,
  toObjects,
  toSessions,
} from "./localRows";
import { EQUIPMENT_CATALOG } from "./mock/log";
import type { NewGear, NewSession } from "./types";

export { GEAR_CATEGORIES, matchesObject, parseObservedAt, SEEING_LEVELS, toDateInput, toTimeInput } from "./localRows";

/** Newest first. */
export const useSessions = () => useLocalList(SESSIONS_SQL, toSessions);
/** Brightest first. Empty until the catalog has synced. */
export const useCelestialObjects = () => useLocalList(OBJECTS_SQL, toObjects);
/** Gear the user owns. */
export const useGear = () => useLocalList(GEAR_SQL, toGear);
export const useEquipmentCatalog = () => useLocalList(CATALOG_SQL, toCatalog);

/** Mock, only for onboarding until it moves to useEquipmentCatalog. */
export const getEquipmentCatalog = () => EQUIPMENT_CATALOG;

/** Records the server refused for good. They stay on this device. */
export function useRejectedCount(): number {
  const { data } = useQuery<{ count: number }>("SELECT count(*) AS count FROM rejected_ops", [], { reportFetching: false });
  return data[0]?.count ?? 0;
}

/** Fraction of the Moon's disc that is lit, 0 to 1. */
export const getMoonIllumination = (date: Date) => Math.round(Illumination(Body.Moon, date).phase_fraction * 100) / 100;

/** Resolves once the session is stored on this device; sync happens later. */
export async function saveSession(session: NewSession): Promise<void> {
  const id = await newId();
  await db.writeTransaction((tx) => insertSession(tx, id, session, new Date()));
}

/** Returns the new gear's id. */
export async function addGear(gear: NewGear): Promise<string> {
  const id = await newId();
  await db.writeTransaction((tx) => insertGear(tx, id, gear, new Date()));
  return id;
}
