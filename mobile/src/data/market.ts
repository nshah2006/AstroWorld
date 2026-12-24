// Server-only: marketplace listings and saves, through Supabase and TanStack Query.
import { useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { queryClient, toListStatus } from "@/lib/queryClient";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/state/auth";

import {
  CATEGORY_LABELS,
  CONDITION_LABELS,
  type ListingCursor,
  type ListingRow,
  listingsQuery,
  loadListingPage,
  normalizeFilters,
  publishListing,
  toListing,
} from "./marketQuery";
import type { Listing, ListingDraft, ListingFilters, PagedResult, PublishStep } from "./types";

export { NEAREST_LIMIT, parsePrice } from "./marketQuery";
export const getListingCategories = () => Object.values(CATEGORY_LABELS);
export const getListingConditions = () => Object.values(CONDITION_LABELS);

/** The schema documents paths with the bucket name in front; storage wants them without it. */
export const listingPhotoUrl = (path: string) =>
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
    items: query.data?.pages.flatMap((page) => page.rows.map((row) => toListing(row, filters.near, listingPhotoUrl))) ?? [],
    status: toListStatus(query),
    retry: () => void query.refetch(),
    hasMore: query.hasNextPage,
    loadingMore: query.isFetchingNextPage,
    loadMore: () => {
      if (!query.isFetchingNextPage) void query.fetchNextPage();
    },
  };
}

/** Publishes one draft. Calling `publish` again after a failure continues it, and never lists it twice. */
export function usePublishListing() {
  const userId = useAuth().user?.id;
  const [step, setStep] = useState<PublishStep | null>(null);
  const [uploaded] = useState(() => new Set<string>());
  const { mutate, isPending, isError, isSuccess } = useMutation({
    // Without this an offline attempt would wait silently and publish later.
    networkMode: "always",
    mutationFn: async (draft: ListingDraft) => {
      if (!userId) throw new Error("Not signed in");
      await publishListing(supabase, userId, draft, uploaded, setStep);
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["listings"] }),
  });
  return { publish: mutate, step, publishing: isPending, failed: isError, published: isSuccess };
}

/** `saved` is undefined until it is known. It only changes for good once the server has the change. */
export function useSavedListing(listingId: string) {
  const userId = useAuth().user?.id;
  const queryKey = ["listing-saved", userId, listingId];
  const query = useQuery({
    queryKey,
    enabled: userId !== undefined,
    queryFn: async ({ signal }) => {
      const { data } = await supabase
        .from("listing_saves")
        .select("listing_id")
        .match({ listing_id: listingId, user_id: userId! })
        .abortSignal(signal)
        .throwOnError();
      return data.length > 0;
    },
  });
  const change = useMutation({
    networkMode: "always",
    mutationFn: async (save: boolean) => {
      const saves = supabase.from("listing_saves");
      const row = { listing_id: listingId, user_id: userId! };
      if (save) await saves.upsert(row, { ignoreDuplicates: true }).throwOnError();
      else await saves.delete().match(row).throwOnError();
    },
    onSuccess: async (_, save) => {
      // A read that started before the change would bring the old answer back.
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData(queryKey, save);
    },
  });
  const saved = change.isPending ? change.variables : query.data;
  return { saved, busy: change.isPending, failed: change.isError, toggle: () => change.mutate(!saved) };
}
