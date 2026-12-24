// Community rows, paging, and how writes change the query cache. No React Native or "@/" runtime imports, so
// `node src/data/communityRows.check.ts` can run it directly.
import type { InfiniteData, MutationOptions, QueryClient } from "@tanstack/react-query";

import type { Post, Reply } from "./types";

/** One row of the feed select in community.ts. */
export type FeedRow = {
  id: string;
  body: string;
  gear_label: string;
  region: string | null;
  photo_type: string | null;
  created_at: string;
  /** null when the author's profile is deleted (RLS hides it). */
  author: { id: string; display_name: string; home_region: string | null; followers: unknown[] } | null;
  author_id: string;
  object: { name: string } | null;
  /** Lowest position first, at most one. */
  media: { storage_path: string; alt_text: string }[];
  likes: { count: number }[];
  replies: { count: number }[];
  /** Filtered to the signed-in user, so non-empty means "yes". */
  my_likes: unknown[];
  my_saves: unknown[];
};

export type ReplyRow = {
  id: string;
  author_id: string;
  body: string;
  created_at: string;
  author: { display_name: string } | null;
};

export type FeedCursor = { createdAt: string; id: string };
export type FeedPage = { posts: Post[]; next: FeedCursor | null };
export type ReplyPage = { replies: Reply[]; next: FeedCursor | null };
/** `gone`: the server no longer shows it (deleted, or a block). `post` is then the last version seen, if any. */
export type CachedPost = { post: Post | null; gone: boolean };

/** PostgREST `or` filter for rows older than the cursor, in (created_at desc, id desc) order. */
export function olderThan({ createdAt, id }: FeedCursor): string {
  return `created_at.lt."${createdAt}",and(created_at.eq."${createdAt}",id.lt.${id})`;
}

/** `rows` holds up to pageSize + 1 rows; the extra one only proves there is another page. */
export function toFeedPage(rows: FeedRow[], pageSize: number, toPhotoUrl: (path: string) => string, now = Date.now()): FeedPage {
  return { posts: rows.slice(0, pageSize).map((row) => toPost(row, toPhotoUrl, now)), next: nextCursor(rows, pageSize) };
}

export function toReplyPage(rows: ReplyRow[], pageSize: number, now = Date.now()): ReplyPage {
  const replies = rows.slice(0, pageSize).map((row) => ({
    id: row.id,
    authorId: row.author_id,
    ...toAuthor(row.author?.display_name),
    time: timeAgo(row.created_at, now),
    text: row.body,
    pending: false,
  }));
  return { replies, next: nextCursor(rows, pageSize) };
}

function nextCursor(rows: { id: string; created_at: string }[], pageSize: number): FeedCursor | null {
  const last = rows[pageSize - 1];
  return rows.length > pageSize ? { createdAt: last.created_at, id: last.id } : null;
}

function toAuthor(displayName = "") {
  return { name: displayName.trim() || "Unnamed observer", initials: toInitials(displayName) };
}

function toPost(row: FeedRow, toPhotoUrl: (path: string) => string, now: number): Post {
  const { name, initials } = toAuthor(row.author?.display_name);
  const object = row.object?.name ?? "";
  const photo = row.media[0];
  return {
    id: row.id,
    authorId: row.author_id,
    initials,
    name,
    location: row.author?.home_region ?? "",
    object,
    gear: row.gear_label,
    // shortcut: ages only move on when the feed refetches, format in the card if stale ages get noticed
    time: timeAgo(row.created_at, now),
    // The schema documents paths with the bucket name in front; getPublicUrl adds it itself.
    image: photo ? toPhotoUrl(photo.storage_path.replace(/^post-media\//, "")) : null,
    imageAlt: photo?.alt_text || (object ? `Photo of ${object}` : `Photo by ${name}`),
    caption: row.body,
    likes: row.likes[0]?.count ?? 0,
    liked: row.my_likes.length > 0,
    comments: row.replies[0]?.count ?? 0,
    saved: row.my_saves.length > 0,
    following: (row.author?.followers.length ?? 0) > 0,
    region: row.region ?? "",
    photoType: row.photo_type ?? "",
  };
}

/** First letter of the first and last words; "?" when there is no name. */
export function toInitials(name: string): string {
  const words = name.split(/\s+/).filter(Boolean);
  const ends = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  // Spread, not [0], so an emoji or other astral character isn't cut in half.
  return ends.map((word) => [...word][0].toUpperCase()).join("") || "?";
}

export function timeAgo(iso: string, now: number): string {
  const minutes = Math.floor((now - Date.parse(iso)) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return days < 365 ? `${Math.floor(days / 7)}w ago` : `${Math.floor(days / 365)}y ago`;
}

// ─── writes

/** Every cached community query for this user sits under this key. */
export const communityKey = (userId: string, ...rest: unknown[]) => ["community", userId, ...rest];

/** A UUID made on the device, so sending the same thing again can't insert it twice. Not for secrets. */
export function randomId(): string {
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (digit) =>
    (Number(digit) ^ ((Math.random() * 16) >> (Number(digit) / 4))).toString(16),
  );
}

/** The id of the last attempt if it had the same content and never succeeded (its answer may just have been lost), else a new one. */
export function idForAttempt<T extends { id: string }>(client: QueryClient, mutationKey: unknown[], isSame: (last: T) => boolean): string {
  const last = client.getMutationCache().findAll({ mutationKey }).at(-1)?.state;
  const variables = last?.variables as T | undefined;
  return variables && last?.status !== "success" && isSame(variables) ? variables.id : randomId();
}

/** Stops refetches that would overwrite a change with older data. A first load is left alone, or its list would never fill. */
function cancelRefetches(client: QueryClient, userId: string) {
  void client.cancelQueries({ queryKey: communityKey(userId), predicate: (query) => query.state.data !== undefined });
}

/** Refetches what is on screen and out of date, including what cancelRefetches stopped. The rest refetches when opened. */
function refetchStale(client: QueryClient, userId: string) {
  void client.refetchQueries({ queryKey: communityKey(userId), type: "active", predicate: (query) => query.state.isInvalidated });
}

/** Unlike setQueryData alone, a query that was due a refetch still gets one. */
function patchCache<T>(client: QueryClient, queryKey: unknown[], change: (data: T) => T) {
  for (const query of client.getQueryCache().findAll({ queryKey })) {
    const { data, dataUpdatedAt, isInvalidated } = query.state;
    if (data === undefined) continue;
    client.setQueryData(query.queryKey, change(data as T), { updatedAt: dataUpdatedAt });
    if (isInvalidated) query.invalidate();
  }
}

/** Applies a change to every cached copy of a post: Region, Following, Saved, and the opened post. */
export function patchPosts(client: QueryClient, userId: string, change: (post: Post) => Post) {
  patchCache<InfiniteData<FeedPage>>(client, communityKey(userId, "feed"), (feed) => ({
    ...feed,
    pages: feed.pages.map((page) => ({ ...page, posts: page.posts.map(change) })),
  }));
  patchCache<CachedPost>(client, communityKey(userId, "post"), (cached) => ({ ...cached, post: cached.post && change(cached.post) }));
}

export const withLike = (post: Post, liked: boolean): Post =>
  post.liked === liked ? post : { ...post, liked, likes: Math.max(0, post.likes + (liked ? 1 : -1)) };

/**
 * An on/off write (like, save, follow, block). The variable is the wanted state, never "flip", so repeating it is harmless.
 * Taps on the same thing are sent in order, and once the last one settles the screen shows what the server accepted.
 */
export function switchOptions(
  client: QueryClient,
  userId: string,
  action: {
    key: string[];
    isOn: () => boolean;
    show: (on: boolean) => void;
    write: (on: boolean) => Promise<void>;
    /** Queries whose rows change with this, not just their fields. */
    outdates?: unknown[];
  },
): MutationOptions<void, Error, boolean> {
  const mutationKey = communityKey(userId, ...action.key);
  const acceptedKey = ["community-accepted", ...mutationKey];
  // A mutation still counts itself while its callbacks run.
  const isOnlyOne = () => client.isMutating({ mutationKey }) === 1;
  return {
    mutationKey,
    scope: { id: mutationKey.join(":") },
    // Fail at once without a connection. The default would hold the write and leave the screen claiming it worked.
    networkMode: "always",
    mutationFn: action.write,
    onMutate: (on) => {
      if (isOnlyOne()) client.setQueryData(acceptedKey, action.isOn());
      cancelRefetches(client, userId);
      action.show(on);
    },
    onSuccess: (_, on) => {
      client.setQueryData(acceptedKey, on);
    },
    onSettled: () => {
      if (!isOnlyOne()) return;
      cancelRefetches(client, userId);
      action.show(client.getQueryData<boolean>(acceptedKey)!);
      if (action.outdates) void client.invalidateQueries({ queryKey: action.outdates, refetchType: "none" });
      refetchStale(client, userId);
    },
  };
}

export type NewReply = { id: string; text: string };

/** Shows the reply as pending straight away, and takes it back out if it could not be posted. */
export function replyOptions(
  client: QueryClient,
  userId: string,
  postId: string,
  displayName: string | undefined,
  insert: (reply: NewReply) => Promise<void>,
): MutationOptions<void, Error, NewReply> {
  const repliesKey = communityKey(userId, "replies", postId);
  const changeCount = (by: number) =>
    patchPosts(client, userId, (post) => (post.id === postId ? { ...post, comments: Math.max(0, post.comments + by) } : post));
  const showReply = (id: string, reply?: Reply) =>
    patchCache<InfiniteData<ReplyPage>>(client, repliesKey, (list) => ({
      ...list,
      pages: list.pages.map((page, index) => {
        const others = page.replies.filter((other) => other.id !== id);
        return { ...page, replies: reply && index === 0 ? [reply, ...others] : others };
      }),
    }));
  const toReply = ({ id, text }: NewReply, pending: boolean): Reply => ({
    id,
    authorId: userId,
    ...toAuthor(displayName),
    time: "just now",
    text,
    pending,
  });
  return {
    mutationKey: communityKey(userId, "reply", postId),
    networkMode: "always",
    mutationFn: insert,
    onMutate: (reply) => {
      cancelRefetches(client, userId);
      showReply(reply.id, toReply(reply, true));
      changeCount(1);
    },
    onSuccess: (_, reply) => showReply(reply.id, toReply(reply, false)),
    onError: (_, reply) => {
      showReply(reply.id);
      changeCount(-1);
    },
    onSettled: () => {
      void client.invalidateQueries({ queryKey: repliesKey });
      void client.invalidateQueries({ queryKey: communityKey(userId, "post", postId) });
    },
  };
}
