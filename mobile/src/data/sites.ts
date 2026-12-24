import { CURRENT_AREA, DOWNLOADED_AREAS, RELOCATION_SITES, SAVED_SITES, SUGGESTED_SITE, TONIGHT_CONDITIONS } from "./mock/sites";

export const getSavedSites = () => SAVED_SITES;
export const getSuggestedSite = () => SUGGESTED_SITE;
export const getRelocationSites = () => RELOCATION_SITES;
export const getTonightConditions = () => TONIGHT_CONDITIONS;
export const getDownloadedAreas = () => DOWNLOADED_AREAS;
export const getCurrentAreaDownload = () => CURRENT_AREA;
