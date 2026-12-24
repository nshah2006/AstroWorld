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
  /** Still being sent; the server has not accepted it yet. */
  pending: boolean;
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

/** What the sell form publishes. Keep `id` and each photo's `id` and `number` the same when trying again. */
export type ListingDraft = {
  id: string;
  title: string;
  description: string;
  /** Labels from getListingCategories and getListingConditions. */
  category: string;
  condition: string;
  priceCents: number;
  /** Coarse label the seller typed, such as a city. */
  location: string;
  /** Rounded, and only when the seller chose to add them. */
  coordinates: Coordinates | null;
  photos: ListingDraftPhoto[];
};

/** `number` names the file and is never reused within a draft. `base64` is a JPEG. */
export type ListingDraftPhoto = { id: string; number: number; base64: string };

export type PublishStep = { name: "photos"; photo: number } | { name: "saving" } | { name: "activating" };

/** Server-only (Supabase): messaging. */
export type Conversation = {
  id: string;
  /** The other person. */
  initials: string;
  name: string;
  /** null once the buyer can no longer see the listing (sold or removed). */
  listing: { title: string; price: number; condition: string; image: string | null } | null;
  /** The signed-in user is the seller. */
  selling: boolean;
  /** Last message; null when nothing has been sent yet. */
  preview: string | null;
  time: string;
};

export type Message = {
  id: string;
  mine: boolean;
  body: string;
  /** Dollars, when the message carries an offer. */
  offer: number | null;
  /** ISO time from the server; null until it has the message. */
  sentAt: string | null;
  failed: boolean;
};

/** Local-first (PowerSync `sessions`). */
export type ObservationSession = {
  id: string;
  date: string;
  /** "" when none was noted. */
  location: string;
  objects: string[];
  gear: string;
  /** "Moon 31% · Seeing good"; "" when nothing was noted. */
  conditions: string;
  notes: string;
};

/** Stored as JSON in `sessions.conditions`. Leave out what wasn't noted. */
export type SessionConditions = {
  /** 0 to 1. */
  moonIllumination?: number;
  /** 1 (very poor) to 5 (excellent). */
  seeing?: number;
  /** 0 to 1. */
  cloudCover?: number;
};

export type NewSession = {
  observedAt: Date;
  location: string;
  /** Where it took place, if that is a saved site. Only its rounded position is stored with the session. */
  site: SavedSite | null;
  conditions: SessionConditions;
  notes: string;
  /** Ids from useCelestialObjects only: the server refuses any other. */
  objectIds: string[];
  gearIds: string[];
};

/** Reference catalog entry. */
export type CelestialObject = {
  id: string;
  name: string;
  /** For matchesObject: id, name and aliases. */
  searchText: string;
};

/** Local-first (PowerSync `equipment`): gear the user owns. */
export type GearItem = {
  id: string;
  name: string;
  type: string;
};

export type NewGear = {
  name: string;
  category: string;
  /** null for custom gear. */
  catalogId: string | null;
};

/** Equipment catalog entry (searchable reference database). */
export type EquipmentModel = {
  id: string;
  brand: string;
  model: string;
  category: string;
  /** "" when it has none. */
  aperture: string;
};

/** Local-first (PowerSync `sites`). */
export type SavedSite = Coordinates & {
  id: string;
  name: string;
  location: string;
  bortle: number | null;
  /** null when never visited. */
  lastVisited: string | null;
};

export type NewSite = Omit<SavedSite, "id" | "lastVisited">;

/** AI Planner relocation suggestion. */
export type RelocationSite = Coordinates & {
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
