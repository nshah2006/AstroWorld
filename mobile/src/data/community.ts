// Server-only: community feed, replies and actions, on Supabase through TanStack Query.
import {
  type InfiniteData,
  queryOptions,
  useInfiniteQuery,
  type UseInfiniteQueryResult,
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";

import { toListStatus } from "@/lib/queryClient";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/state/auth";
import { useConnectivity } from "@/state/connectivity";
import {
  type CachedPost,
  communityKey,
  type FeedCursor,
  type FeedPage,
  type FeedRow,
  idForAttempt,
  type NewReply,
  olderThan,
  patchPosts,
  type ReplyRow,
  replyOptions,
  switchOptions,
  toFeedPage,
  toReplyPage,
  withLike,
} from "./communityRows";
import type { FeedSegment, ListStatus, PagedResult, Post, Reply } from "./types";

const PAGE_SIZE = 10;
/** Matches the check on replies.body. */
export const REPLY_MAX_LENGTH = 1000;

const toPhotoUrl = (path: string) => supabase.storage.from("post-media").getPublicUrl(path).data.publicUrl;

/**
 * Foreign keys are named because posts and profiles also meet through post_likes and post_saves.
 * `!inner` drops the posts with no matching row, which is how Following and Saved filter on the server.
 */
function selectPosts(userId: string, blockedIds: string[], segment?: FeedSegment) {
  const followed = segment === "Following" ? "!inner" : "";
  const saved = segment === "Saved" ? "!inner" : "";
  const query = supabase
    .from("posts")
    .select(
      [
        "id,author_id,body,gear_label,region,photo_type,created_at",
        `author:profiles!posts_author_id_fkey${followed}(id,display_name,home_region,followers:follows!follows_followee_id_fkey${followed}(follower_id))`,
        "object:celestial_objects(name)",
        "media:post_media(storage_path,alt_text)",
        "likes:post_likes(count)",
        "replies(count)",
        "my_likes:post_likes(user_id)",
        `my_saves:post_saves${saved}(user_id)`,
      ].join(","),
    )
    .eq("deleted", false)
    .eq("replies.deleted", false)
    .eq("author.followers.follower_id", userId)
    .eq("my_likes.user_id", userId)
    .eq("my_saves.user_id", userId)
    .order("position", { referencedTable: "media" })
    .limit(1, { referencedTable: "media" });
  // The database hides a blocked person's posts but not their replies, so the count leaves them out here.
  return blockedIds.length ? query.not("replies.author_id", "in", `(${blockedIds.join(",")})`) : query;
}

async function fetchFeedPage(
  segment: FeedSegment,
  userId: string,
  region: string | null,
  cursor: FeedCursor | null,
  blockedIds: string[],
  signal: AbortSignal,
) {
  let query = selectPosts(userId, blockedIds, segment);
  if (region) query = query.eq("region", region);
  if (cursor) query = query.or(olderThan(cursor));
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(PAGE_SIZE + 1)
    .abortSignal(signal)
    .overrideTypes<FeedRow[], { merge: false }>();
  if (error) throw error;
  return toFeedPage(data, PAGE_SIZE, toPhotoUrl);
}

/** Hooks that write only run inside the signed-in part of the app. */
const useUserId = () => useAuth().user?.id ?? "";

/** The signed-in user as the community sees them. */
function useMeQuery() {
  const userId = useUserId();
  return useQuery({
    queryKey: communityKey(userId, "me"),
    enabled: userId !== "",
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase
        .from("profiles")
        .select("home_region,display_name")
        .eq("id", userId)
        .abortSignal(signal)
        .single<{ home_region: string | null; display_name: string }>();
      if (error) throw error;
      return { homeRegion: data.home_region || null, displayName: data.display_name };
    },
  });
}

/** The signed-in user's region label. null = not set, so Region shows posts from everywhere; undefined = not known yet. */
export function useHomeRegion(): string | null | undefined {
  return useMeQuery().data?.homeRegion;
}

/** Ids of the people this user blocked. RLS lets nobody else read them. */
const blocksQuery = (userId: string) =>
  queryOptions({
    queryKey: communityKey(userId, "blocks"),
    enabled: userId !== "",
    staleTime: 30_000,
    // shortcut: the ids go into request URLs, filter in the database once someone blocks a few hundred people
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase.from("blocks").select("blocked_id").abortSignal(signal);
      if (error) throw error;
      return data.map((row) => row.blocked_id as string);
    },
  });

function useBlockedIds(): string[] {
  return useQuery(blocksQuery(useUserId())).data ?? [];
}

function useListStatus(query: Parameters<typeof toListStatus>[0]): ListStatus {
  const { isOnline } = useConnectivity();
  const status = toListStatus(query);
  // TanStack Query can miss that the app was opened offline, and would call that an error.
  return status !== "ready" && !isOnline ? "offline" : status;
}

const paging = (query: UseInfiniteQueryResult) => ({
  hasMore: query.hasNextPage,
  loadingMore: query.isFetchingNextPage,
  loadMore: () => {
    if (!query.isFetchingNextPage) void query.fetchNextPage();
  },
});

export function useFeed(segment: FeedSegment): PagedResult<Post> {
  const userId = useUserId();
  const client = useQueryClient();
  const blockedIds = useBlockedIds();
  const me = useMeQuery();
  const waitsForRegion = segment === "Region" && me.data === undefined;
  const region = segment === "Region" ? (me.data?.homeRegion ?? null) : null;

  const feed = useInfiniteQuery({
    queryKey: communityKey(userId, "feed", segment, region),
    enabled: userId !== "" && !waitsForRegion,
    queryFn: async ({ pageParam, signal }) =>
      fetchFeedPage(segment, userId, region, pageParam, await client.fetchQuery(blocksQuery(userId)), signal),
    initialPageParam: null as FeedCursor | null,
    getNextPageParam: (page) => page.next,
  });

  return {
    // Blocking takes effect here at once, and undoing it brings the posts straight back.
    items: feed.data?.pages.flatMap((page) => page.posts).filter((post) => !blockedIds.includes(post.authorId)) ?? [],
    status: useListStatus(waitsForRegion ? me : feed),
    retry: () => void (waitsForRegion ? me : feed).refetch(),
    ...paging(feed),
  };
}

function findInFeeds(client: QueryClient, userId: string, postId: string): CachedPost | undefined {
  for (const [, feed] of client.getQueriesData<InfiniteData<FeedPage>>({ queryKey: communityKey(userId, "feed") })) {
    const post = feed?.pages.flatMap((page) => page.posts).find(({ id }) => id === postId);
    if (post) return { post, gone: false };
  }
}

/** One post, shown from the feeds' cache while it refreshes. `gone`: the server no longer shows it to this user. */
export function usePost(postId: string): { post: Post | null; gone: boolean; status: ListStatus; retry: () => void } {
  const userId = useUserId();
  const client = useQueryClient();
  const queryKey = communityKey(userId, "post", postId);
  const query = useQuery({
    queryKey,
    enabled: userId !== "",
    initialData: () => findInFeeds(client, userId, postId),
    initialDataUpdatedAt: 0,
    queryFn: async ({ signal }): Promise<CachedPost> => {
      const blockedIds = await client.fetchQuery(blocksQuery(userId));
      const { data, error } = await selectPosts(userId, blockedIds)
        .eq("id", postId)
        .abortSignal(signal)
        .overrideTypes<FeedRow[], { merge: false }>();
      if (error) throw error;
      const post = toFeedPage(data, 1, toPhotoUrl).posts[0];
      return post ? { post, gone: false } : { post: client.getQueryData<CachedPost>(queryKey)?.post ?? null, gone: true };
    },
  });
  return {
    post: query.data?.post ?? null,
    gone: query.data?.gone ?? false,
    status: useListStatus(query),
    retry: () => void query.refetch(),
  };
}

/** Newest first. shortcut: one flat list, group by parent_reply_id when replying to a reply is added. */
export function useReplies(postId: string): PagedResult<Reply> {
  const userId = useUserId();
  const client = useQueryClient();
  const blockedIds = useBlockedIds();
  const list = useInfiniteQuery({
    queryKey: communityKey(userId, "replies", postId),
    enabled: userId !== "",
    queryFn: async ({ pageParam, signal }) => {
      const hidden = await client.fetchQuery(blocksQuery(userId));
      let query = supabase
        .from("replies")
        .select("id,author_id,body,created_at,author:profiles!replies_author_id_fkey(display_name)")
        .eq("post_id", postId)
        .eq("deleted", false);
      if (hidden.length) query = query.not("author_id", "in", `(${hidden.join(",")})`);
      if (pageParam) query = query.or(olderThan(pageParam));
      const { data, error } = await query
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(PAGE_SIZE + 1)
        .abortSignal(signal)
        .overrideTypes<ReplyRow[], { merge: false }>();
      if (error) throw error;
      return toReplyPage(data, PAGE_SIZE);
    },
    initialPageParam: null as FeedCursor | null,
    getNextPageParam: (page) => page.next,
  });
  return {
    items: list.data?.pages.flatMap((page) => page.replies).filter((reply) => !blockedIds.includes(reply.authorId)) ?? [],
    status: useListStatus(list),
    retry: () => void list.refetch(),
    ...paging(list),
  };
}

/** Adding a row that exists and removing one that doesn't both succeed, so a repeated request does no harm. */
async function writeSwitch(table: string, row: Record<string, string>, on: boolean) {
  const { error } = on
    ? await supabase.from(table).upsert(row, { ignoreDuplicates: true })
    : await supabase.from(table).delete().match(row);
  if (error) throw error;
}

/** No `.select()`: nobody may read reports back, so asking for the new row would make a good insert fail. */
async function insertOnce(table: string, row: Record<string, string>) {
  const { error } = await supabase.from(table).insert(row);
  // 23505: this id is already in, so an earlier attempt got through and only its answer was lost.
  if (error && error.code !== "23505") throw error;
}

/** Like and save. Both show at once on every copy of the post and go back if the server refuses. */
export function usePostActions(post: Post) {
  const userId = useUserId();
  const client = useQueryClient();
  const row = { post_id: post.id, user_id: userId };
  const patch = (change: (post: Post) => Post) =>
    patchPosts(client, userId, (other) => (other.id === post.id ? change(other) : other));

  const like = useMutation(
    switchOptions(client, userId, {
      key: ["like", post.id],
      isOn: () => post.liked,
      show: (liked) => patch((other) => withLike(other, liked)),
      write: (on) => writeSwitch("post_likes", row, on),
    }),
  );
  const save = useMutation(
    switchOptions(client, userId, {
      key: ["save", post.id],
      isOn: () => post.saved,
      show: (saved) => patch((other) => ({ ...other, saved })),
      write: (on) => writeSwitch("post_saves", row, on),
      outdates: communityKey(userId, "feed", "Saved"),
    }),
  );
  return {
    toggleLike: () => like.mutate(!post.liked),
    toggleSave: () => save.mutate(!post.saved),
    likeFailed: like.isError,
    saveFailed: save.isError,
  };
}

export function useFollow(post: Post) {
  const userId = useUserId();
  const client = useQueryClient();
  const follow = useMutation(
    switchOptions(client, userId, {
      key: ["follow", post.authorId],
      isOn: () => post.following,
      show: (following) => patchPosts(client, userId, (other) => (other.authorId === post.authorId ? { ...other, following } : other)),
      write: (on) => writeSwitch("follows", { follower_id: userId, followee_id: post.authorId }, on),
      outdates: communityKey(userId, "feed", "Following"),
    }),
  );
  return { toggle: () => follow.mutate(!post.following), failed: follow.isError };
}

/** Blocking hides a person's posts and replies from this user. A follow stays, so undoing the block restores everything. */
export function useBlock(personId: string) {
  const userId = useUserId();
  const client = useQueryClient();
  const blocked = useBlockedIds().includes(personId);
  const block = useMutation(
    switchOptions(client, userId, {
      key: ["block", personId],
      isOn: () => blocked,
      show: (on) =>
        client.setQueryData<string[]>(blocksQuery(userId).queryKey, (ids = []) => {
          const others = ids.filter((id) => id !== personId);
          return on ? [...others, personId] : others;
        }),
      write: (on) => writeSwitch("blocks", { blocker_id: userId, blocked_id: personId }, on),
      outdates: communityKey(userId),
    }),
  );
  return { blocked, toggle: () => block.mutate(!blocked), pending: block.isPending, failed: block.isError };
}

type NewReport = { id: string; targetType: "post" | "profile"; targetId: string; reason: string };

export function useReport() {
  const userId = useUserId();
  const client = useQueryClient();
  const mutationKey = communityKey(userId, "report");
  const report = useMutation({
    mutationKey,
    networkMode: "always",
    mutationFn: ({ id, targetType, targetId, reason }: NewReport) =>
      insertOnce("reports", { id, reporter_id: userId, target_type: targetType, target_id: targetId, reason }),
  });
  return {
    send: (targetType: NewReport["targetType"], targetId: string, reason: string) => {
      const id = idForAttempt<NewReport>(client, mutationKey, (last) => last.targetId === targetId && last.reason === reason);
      report.mutate({ id, targetType, targetId, reason });
    },
    pending: report.isPending,
    sent: report.isSuccess,
    failed: report.isError,
  };
}

/** `onFailed` gets the text back, and runs even if the screen has closed by then. */
export function useCreateReply(postId: string, onFailed: (text: string) => void) {
  const userId = useUserId();
  const client = useQueryClient();
  const options = replyOptions(client, userId, postId, useMeQuery().data?.displayName, ({ id, text }) =>
    insertOnce("replies", { id, post_id: postId, author_id: userId, body: text }),
  );
  // Not reply.isPending: the last reply can still be on its way after the post was closed and opened again.
  const pending = useIsMutating({ mutationKey: options.mutationKey }) > 0;
  const reply = useMutation({
    ...options,
    onError: (error, variables, ...rest) => {
      options.onError?.(error, variables, ...rest);
      onFailed(variables.text);
    },
  });
  return {
    /** False when nothing was sent: no text, or the last reply is still on its way. */
    send: (draft: string): boolean => {
      const text = draft.trim();
      const mutationKey = options.mutationKey as unknown[];
      if (!text || client.isMutating({ mutationKey }) > 0) return false;
      reply.mutate({ id: idForAttempt<NewReply>(client, mutationKey, (last) => last.text === text), text });
      return true;
    },
    pending,
  };
}
