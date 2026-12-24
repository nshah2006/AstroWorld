// Saved sites are local-first. Suggestions, tonight's conditions and downloaded areas are still mock.
import { db, newId } from "@/sync/local";
import { useLocalList } from "@/sync/useLocalList";
import { insertSite, REMOVE_SITE_SQL, SITES_SQL, toSites } from "./localRows";
import { CURRENT_AREA, DOWNLOADED_AREAS, RELOCATION_SITES, SUGGESTED_SITE, TONIGHT_CONDITIONS } from "./mock/sites";
import type { NewSite } from "./types";

export { milesBetween } from "./marketQuery";

/** Newest first. */
export const useSavedSites = () => useLocalList(SITES_SQL, toSites);

/** Resolves once stored on this device. Saving the same place twice keeps one. */
export async function addSite(site: NewSite): Promise<void> {
  const id = await newId();
  await db.writeTransaction((tx) => insertSite(tx, id, site, new Date()));
}

export async function removeSite(id: string): Promise<void> {
  await db.execute(REMOVE_SITE_SQL, [id]);
}

export const getSuggestedSite = () => SUGGESTED_SITE;
export const getRelocationSites = () => RELOCATION_SITES;
export const getTonightConditions = () => TONIGHT_CONDITIONS;
export const getDownloadedAreas = () => DOWNLOADED_AREAS;
export const getCurrentAreaDownload = () => CURRENT_AREA;
