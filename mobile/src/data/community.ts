// Server-only: community feed. Stubbed on mock data until C1 swaps the hook body for Supabase + TanStack Query.
import { EVENT_POST_ID, eventPost, PHOTOS, POSTS, REPLIES } from "./mock/community";
import type { FeedSegment, PagedResult, Post } from "./types";

export const getCommunityPosts = () => POSTS;
export const getReplies = () => REPLIES;
export const getGalleryPhotos = () => [PHOTOS.violet, PHOTOS.milkyWay, PHOTOS.galaxy, PHOTOS.stars, PHOTOS.nebula];
/** Post produced by the event Quick Share flow (stand-in until posting hits the backend). */
export const buildEventPost = eventPost;
/** Set on the event Quick Share stand-in post, so the feed can label it as waiting to sync. */
export { EVENT_POST_ID };

export function useFeed(segment: FeedSegment): PagedResult<Post> {
  const items = POSTS.filter((post) => segment === "Region" || (segment === "Following" ? post.following : post.saved));
  return { items, status: "ready", retry: () => {}, hasMore: false, loadingMore: false, loadMore: () => {} };
}
