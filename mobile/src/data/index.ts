// The data seam. Screens read data ONLY through these accessors, never from ./mock directly.
// When the backend lands, swap each body for its real source without changing signatures:
//   local-first (sessions, gear, sites, plans)  -> PowerSync / local SQLite
//   server-only (feed, market, messages)         -> Supabase + TanStack Query
//   computed-local (sky, targets)                -> on-device ephemeris
import { eventPost, PHOTOS, POSTS, REPLIES } from "./mock/community";
import { REGIONAL_POSTS, USER_STATS } from "./mock/home";
import { CELESTIAL_OBJECTS, EQUIPMENT_CATALOG, SAVED_GEAR, SESSION_CONDITIONS, SESSIONS } from "./mock/log";
import { CATEGORIES, CONVERSATIONS, LISTINGS, PINNED_LISTING_IMAGE } from "./mock/market";
import { CONSTELLATION_PATHS, MAP_HEIGHT, MAP_WIDTH, SKY_OBJECTS, STARS, SUGGESTED_TARGETS } from "./mock/sky";
import { CURRENT_AREA, DOWNLOADED_AREAS, RELOCATION_SITES, SAVED_SITES, SUGGESTED_SITE, TONIGHT_CONDITIONS } from "./mock/sites";
import type { SkyChart } from "./types";

export type * from "./types";

// Home
export const getRegionalPosts = () => REGIONAL_POSTS;
export const getUserStats = () => USER_STATS;

// Community (server-only)
export const getCommunityPosts = () => POSTS;
export const getReplies = () => REPLIES;
export const getGalleryPhotos = () => [PHOTOS.violet, PHOTOS.milkyWay, PHOTOS.galaxy, PHOTOS.stars, PHOTOS.nebula];
/** Post produced by the event Quick Share flow (stand-in until posting hits the backend). */
export const buildEventPost = eventPost;

// Marketplace & messaging (server-only)
export const getListings = () => LISTINGS;
export const getListingCategories = () => CATEGORIES;
export const getConversations = () => CONVERSATIONS;
export const getPinnedListingImage = () => PINNED_LISTING_IMAGE;

// Log & equipment (local-first)
export const getSessions = () => SESSIONS;
export const getCelestialObjects = () => CELESTIAL_OBJECTS;
export const getSavedGear = () => SAVED_GEAR;
export const getEquipmentCatalog = () => EQUIPMENT_CATALOG;
export const getSessionConditions = () => SESSION_CONDITIONS;

// Sites & planning
export const getSavedSites = () => SAVED_SITES;
export const getSuggestedSite = () => SUGGESTED_SITE;
export const getRelocationSites = () => RELOCATION_SITES;
export const getTonightConditions = () => TONIGHT_CONDITIONS;
export const getDownloadedAreas = () => DOWNLOADED_AREAS;
export const getCurrentAreaDownload = () => CURRENT_AREA;

// Sky (computed-local)
export const getSkyObjects = () => SKY_OBJECTS;
export const getSuggestedTargets = () => SUGGESTED_TARGETS;
export const getSkyChart = (): SkyChart => ({
  width: MAP_WIDTH,
  height: MAP_HEIGHT,
  stars: STARS,
  constellationPaths: CONSTELLATION_PATHS,
});
