// Domain types shared by mock fixtures and (later) Supabase/PowerSync rows.
// Keep these free of presentation concerns (no colors, icons, or layout).

/** What a list hook knows about its data. `offline`: nothing cached and no connection. */
export type ListStatus = "loading" | "error" | "offline" | "ready";

/** Returned by every hook that reads a list. */
export type ListResult<T> = { items: T[]; status: ListStatus; retry: () => void };

/** A list that grows with "Load more" (never infinite scroll). */
export type PagedResult<T> = ListResult<T> & { hasMore: boolean; loadingMore: boolean; loadMore: () => void };

export type FeedSegment = "Region" | "Following" | "Saved";

export type Coordinates = { latitude: number; longitude: number };

/** Every field is optional; an omitted one doesn't filter. */
export type ListingFilters = {
  sellerId?: string;
  /** Device position. Without it, maxDistanceMiles and the Nearest sort do nothing and `distance` is null. */
  near?: Coordinates;
  category?: string;
  query?: string;
  maxPrice?: number;
  condition?: string;
  maxDistanceMiles?: number;
  sort?: "Recommended" | "Nearest" | "Price: low" | "Newest";
};

/** Server-only (Supabase): community feed. */
export type Post = {
  id: string;
  authorId: string;
  initials: string;
  name: string;
  location: string;
  object: string;
  gear: string;
  time: string;
  /** null when the post has no photo. */
  image: string | null;
  imageAlt: string;
  caption: string;
  likes: number;
  liked: boolean;
  comments: number;
  saved: boolean;
  following: boolean;
  region: string;
  photoType: string;
};

export type Reply = {
  id: string;
  authorId: string;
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
  id: string;
  sellerId: string;
  title: string;
  price: number;
  condition: string;
  /** null when the listing or the device has no location. */
  distance: string | null;
  category: string;
  location: string;
  description: string;
  /** Cover photo; null when there is none. */
  image: string | null;
  /** Every photo in order, cover first. */
  photos: string[];
  seller: string;
  initials: string;
  /** "December 2026"; null when the seller's profile isn't readable. */
  memberSince: string | null;
};

/** Server-only (Supabase): messaging. */
export type Conversation = {
  id: string;
  initials: string;
  name: string;
  item: string;
  preview: string;
  time: string;
  unread: boolean;
};

/** Local-first (PowerSync `sessions`). */
export type ObservationSession = {
  id: string;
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

/** Computed-local: one object at one place and time. x and y are in the SkyChart's width×height space. */
export type SkyObject = {
  /** Catalog id: "M42", or lowercase for solar system bodies ("jupiter"). */
  id: string;
  name: string;
  shortName: string;
  type: string;
  magnitude: number;
  /** Degrees above the horizon (negative: below it), with refraction. */
  altitude: number;
  /** Degrees clockwise from north. */
  azimuth: number;
  x: number;
  y: number;
  kind: "planet" | "moon" | "deepSky";
  /** Notable enough to name on the map. */
  labelled: boolean;
};

export type Star = { name: string; x: number; y: number; radius: number; opacity: number; labelled: boolean };

/** Everything here is above the horizon. */
export type SkyChart = {
  width: number;
  height: number;
  /** The horizon circle; its centre is the zenith. */
  horizon: { x: number; y: number; radius: number };
  /** Degrees; tells day, twilight and night apart. */
  sunAltitude: number;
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
