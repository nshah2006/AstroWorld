// Domain types shared by mock fixtures and (later) Supabase/PowerSync rows.
// Keep these free of presentation concerns (no colors, icons, or layout).

/** Server-only (Supabase): community feed. */
export type Post = {
  id: number;
  initials: string;
  name: string;
  location: string;
  object: string;
  gear: string;
  time: string;
  image: string;
  imageAlt: string;
  caption: string;
  likes: number;
  comments: number;
  saved: boolean;
  following: boolean;
  region: string;
  photoType: string;
};

export type Reply = {
  id: number;
  initials: string;
  name: string;
  time: string;
  text: string;
  likes: number;
  /** 0 = top-level reply, 1 = nested under the previous reply. */
  depth: number;
};

/** Compact post shown in Home's "From your region" preview. */
export type RegionalPostPreview = {
  initials: string;
  name: string;
  details: string;
  text: string;
  image: string;
  imageAlt: string;
  likes: number;
  comments: number;
};

/** Server-only (Supabase): marketplace. */
export type Listing = {
  id: number;
  title: string;
  price: number;
  condition: string;
  distance: string;
  category: string;
  image: string;
  seller: string;
  initials: string;
};

/** Server-only (Supabase): messaging. */
export type Conversation = {
  initials: string;
  name: string;
  item: string;
  preview: string;
  time: string;
  unread: boolean;
};

/** Local-first (PowerSync `sessions`). */
export type ObservationSession = {
  id: number;
  date: string;
  location: string;
  objects: string[];
  gear: string;
};

/** Local-first (PowerSync `equipment`): gear the user owns. */
export type GearItem = {
  id: string;
  name: string;
  type: string;
};

/** Equipment catalog entry (searchable reference database). */
export type EquipmentModel = {
  id: string;
  brand: string;
  model: string;
  aperture: string;
};

/** Local-first (PowerSync `plans` / sites). */
export type SavedSite = {
  id: string;
  name: string;
  location: string;
  bortle: number;
  lastVisited: string;
  distance: string;
};

/** AI Planner relocation suggestion. */
export type RelocationSite = {
  id: string;
  name: string;
  location: string;
  distance: string;
  drive: string;
  bortle: number;
};

export type ConditionKind = "date" | "time" | "location" | "clouds" | "moon" | "seeing" | "sky";

/** One observing-condition readout (live weather is server-only; the rest computed on device). */
export type Condition = { kind: ConditionKind; label: string; value: string };

export type UserStat = { value: string; label: string };

/** Computed-local: celestial positions. Coordinates are in the starmap's MAP_WIDTH×MAP_HEIGHT space. */
export type SkyObject = {
  id: string;
  name: string;
  shortName: string;
  type: string;
  magnitude: string;
  rise: string;
  set: string;
  altitude: string;
  x: number;
  y: number;
  kind: "planet" | "deepSky";
};

/** [x, y, radius, opacity] */
export type Star = readonly [number, number, number, number];

export type SkyChart = {
  width: number;
  height: number;
  stars: readonly Star[];
  /** SVG polyline point strings. */
  constellationPaths: readonly string[];
};

export type TargetThumbnail = "nebula" | "planet" | "cluster" | "galaxy" | "remnant";

export type SuggestedTarget = {
  id: string;
  name: string;
  type: string;
  window: string;
  visibility: number;
  thumbnail: TargetThumbnail;
};

/** Offline starmap download region. */
export type DownloadedArea = { id: number; name: string; detail: string; size: number };
