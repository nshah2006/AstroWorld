// Pure row-to-Post mapping and paging. No React Native or "@/" runtime imports, so
// `node src/data/communityRows.check.ts` can run it directly.
import type { Post } from "./types";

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

export type FeedCursor = { createdAt: string; id: string };
export type FeedPage = { posts: Post[]; next: FeedCursor | null };

/** PostgREST `or` filter for rows older than the cursor, in (created_at desc, id desc) order. */
export function olderThan({ createdAt, id }: FeedCursor): string {
  return `created_at.lt."${createdAt}",and(created_at.eq."${createdAt}",id.lt.${id})`;
}

/** `rows` holds up to pageSize + 1 rows; the extra one only proves there is another page. */
export function toFeedPage(rows: FeedRow[], pageSize: number, toPhotoUrl: (path: string) => string, now = Date.now()): FeedPage {
  const shown = rows.slice(0, pageSize);
  const last = shown.at(-1);
  return {
    posts: shown.map((row) => toPost(row, toPhotoUrl, now)),
    next: last && rows.length > pageSize ? { createdAt: last.created_at, id: last.id } : null,
  };
}

function toPost(row: FeedRow, toPhotoUrl: (path: string) => string, now: number): Post {
  const displayName = row.author?.display_name.trim() ?? "";
  const name = displayName || "Unnamed observer";
  const object = row.object?.name ?? "";
  const photo = row.media[0];
  return {
    id: row.id,
    authorId: row.author_id,
    initials: toInitials(displayName),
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
