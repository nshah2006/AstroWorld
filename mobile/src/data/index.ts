// The data seam. Screens read data ONLY through "@/data", never from ./mock directly.
// One file per domain, so each can move to its real source without touching the others:
//   log, sites          local-first     -> PowerSync / local SQLite
//   community, market   server-only     -> Supabase + TanStack Query
//   sky                 computed-local  -> on-device ephemeris
// Lists that load over time are hooks returning ListResult / PagedResult.
export * from "./community";
export * from "./home";
export * from "./log";
export * from "./market";
export * from "./messages";
export * from "./sites";
export * from "./sky";
export type * from "./types";
