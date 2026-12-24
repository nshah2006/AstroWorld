// Server-only: marketplace & messaging. Listings come from Supabase; conversations are mock until M3.
import { useInfiniteQuery } from "@tanstack/react-query";

import { toListStatus } from "@/lib/queryClient";
import { supabase } from "@/lib/supabase";

import {
  CATEGORY_LABELS,
  CONDITION_LABELS,
  type ListingCursor,
  type ListingRow,
  listingsQuery,
  loadListingPage,
  normalizeFilters,
  toListing,
} from "./marketQuery";
import { CONVERSATIONS, PINNED_LISTING_IMAGE } from "./mock/market";
import type { Listing, ListingFilters, PagedResult } from "./types";

export { NEAREST_LIMIT } from "./marketQuery";
export const getListingCategories = () => Object.values(CATEGORY_LABELS);
export const getListingConditions = () => Object.values(CONDITION_LABELS);
export const getConversations = () => CONVERSATIONS;
export const getPinnedListingImage = () => PINNED_LISTING_IMAGE;

/** The schema documents paths with the bucket name in front; storage wants them without it. */
const photoUrl = (path: string) =>
  supabase.storage.from("listing-photos").getPublicUrl(path.replace(/^listing-photos\//, "")).data.publicUrl;

export function useListings(filters: ListingFilters): PagedResult<Listing> {
  const applied = normalizeFilters(filters);
  const query = useInfiniteQuery({
    queryKey: ["listings", applied],
    initialPageParam: {} as ListingCursor,
    queryFn: ({ pageParam, signal }) =>
      loadListingPage(applied, pageParam, async (after, limit) => {
        const { data } = await listingsQuery(supabase, applied, after, limit)
          .abortSignal(signal)
          // TanStack Query already retries; both together take over 30 seconds to report a failure.
          .retry(false)
          .overrideTypes<ListingRow[], { merge: false }>()
          .throwOnError();
        return data;
      }),
    getNextPageParam: (page) => page.next,
  });

  return {
    items: query.data?.pages.flatMap((page) => page.rows.map((row) => toListing(row, filters.near, photoUrl))) ?? [],
    status: toListStatus(query),
    retry: () => void query.refetch(),
    hasMore: query.hasNextPage,
    loadingMore: query.isFetchingNextPage,
    loadMore: () => {
      if (!query.isFetchingNextPage) void query.fetchNextPage();
    },
  };
}
