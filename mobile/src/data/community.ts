// Server-only: community feed, read from Supabase through TanStack Query.
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";

import { toListStatus } from "@/lib/queryClient";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/state/auth";
import { useConnectivity } from "@/state/connectivity";
import { type FeedCursor, type FeedRow, olderThan, toFeedPage } from "./communityRows";
import { EVENT_POST_ID, eventPost } from "./mock/community";
import type { FeedSegment, PagedResult, Post } from "./types";

/** Post produced by the event Quick Share flow (stand-in until posting hits the backend). */
export const buildEventPost = eventPost;
/** Set on the event Quick Share stand-in post, so the feed can label it as waiting to sync. */
export { EVENT_POST_ID };

const PAGE_SIZE = 10;

const toPhotoUrl = (path: string) => supabase.storage.from("post-media").getPublicUrl(path).data.publicUrl;

/**
 * Foreign keys are named because posts and profiles also meet through post_likes and post_saves.
 * `!inner` drops the posts with no matching row, which is how Following and Saved filter on the server.
 */
function feedSelect(segment: FeedSegment) {
  const followed = segment === "Following" ? "!inner" : "";
  const saved = segment === "Saved" ? "!inner" : "";
  return [
    "id,author_id,body,gear_label,region,photo_type,created_at",
    `author:profiles!posts_author_id_fkey${followed}(id,display_name,home_region,followers:follows!follows_followee_id_fkey${followed}(follower_id))`,
    "object:celestial_objects(name)",
    "media:post_media(storage_path,alt_text)",
    "likes:post_likes(count)",
    "replies(count)",
    "my_likes:post_likes(user_id)",
    `my_saves:post_saves${saved}(user_id)`,
  ].join(",");
}

async function fetchFeedPage(segment: FeedSegment, userId: string, region: string | null, cursor: FeedCursor | null, signal: AbortSignal) {
  let query = supabase
    .from("posts")
    .select(feedSelect(segment))
    .eq("author.followers.follower_id", userId)
    .eq("my_likes.user_id", userId)
    .eq("my_saves.user_id", userId);
  if (region) query = query.eq("region", region);
  if (cursor) query = query.or(olderThan(cursor));
  const { data, error } = await query
    .order("position", { referencedTable: "media" })
    .limit(1, { referencedTable: "media" })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(PAGE_SIZE + 1)
    .abortSignal(signal)
    .overrideTypes<FeedRow[], { merge: false }>();
  if (error) throw error;
  return toFeedPage(data, PAGE_SIZE, toPhotoUrl);
}

function useHomeRegionQuery() {
  const userId = useAuth().user?.id;
  return useQuery({
    queryKey: ["home-region", userId],
    enabled: userId !== undefined,
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase
        .from("profiles")
        .select("home_region")
        .eq("id", userId!)
        .abortSignal(signal)
        .single<{ home_region: string | null }>();
      if (error) throw error;
      return data.home_region || null;
    },
  });
}

/** The signed-in user's region label. null = not set, so Region shows posts from everywhere; undefined = not known yet. */
export function useHomeRegion(): string | null | undefined {
  return useHomeRegionQuery().data;
}

export function useFeed(segment: FeedSegment): PagedResult<Post> {
  const userId = useAuth().user?.id;
  const { isOnline } = useConnectivity();
  const homeRegion = useHomeRegionQuery();
  const waitsForRegion = segment === "Region" && homeRegion.data === undefined;
  const region = segment === "Region" ? (homeRegion.data ?? null) : null;

  const feed = useInfiniteQuery({
    queryKey: ["feed", userId, segment, region],
    enabled: userId !== undefined && !waitsForRegion,
    queryFn: ({ pageParam, signal }) => fetchFeedPage(segment, userId!, region, pageParam, signal),
    initialPageParam: null as FeedCursor | null,
    getNextPageParam: (page) => page.next,
  });

  const status = toListStatus(waitsForRegion ? homeRegion : feed);
  return {
    items: feed.data?.pages.flatMap((page) => page.posts) ?? [],
    // TanStack Query can miss that the app was opened offline, and would call that an error.
    status: status !== "ready" && !isOnline ? "offline" : status,
    retry: () => void (waitsForRegion ? homeRegion : feed).refetch(),
    hasMore: feed.hasNextPage,
    loadingMore: feed.isFetchingNextPage,
    loadMore: () => void feed.fetchNextPage(),
  };
}
