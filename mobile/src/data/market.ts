// Server-only: marketplace & messaging. Stubbed on mock data until M1 swaps the hook body for Supabase + TanStack Query.
import { CATEGORIES, CONVERSATIONS, LISTINGS, PINNED_LISTING_IMAGE } from "./mock/market";
import type { Listing, ListingFilters, PagedResult } from "./types";

export const getListings = () => LISTINGS;
export const getListingCategories = () => CATEGORIES;
export const getConversations = () => CONVERSATIONS;
export const getPinnedListingImage = () => PINNED_LISTING_IMAGE;

/** The stub applies category and text only; M1 adds the rest on the server. */
export function useListings({ category, query = "" }: ListingFilters): PagedResult<Listing> {
  const items = LISTINGS.filter(
    (listing) => (!category || listing.category === category) && listing.title.toLowerCase().includes(query.toLowerCase()),
  );
  return { items, status: "ready", retry: () => {}, hasMore: false, loadingMore: false, loadMore: () => {} };
}
