// Self-check: node src/data/communityRows.check.ts
// @ts-expect-error Node types are not part of the app's tsconfig.
import assert from "node:assert/strict";

// @ts-expect-error Node needs the .ts extension; tsc only allows it behind a flag.
import { type FeedRow, olderThan, timeAgo, toFeedPage, toInitials } from "./communityRows.ts";

const now = Date.parse("2026-12-23T12:00:00Z");
const url = (path: string) => `https://cdn/${path}`;
const full: FeedRow = {
  id: "p1",
  author_id: "u1",
  body: "Six stars naked-eye.",
  gear_label: "8″ SkyQuest",
  region: "DFW",
  photo_type: "Tracked",
  created_at: "2026-12-23T11:26:00.123456+00:00",
  author: { id: "u1", display_name: "Amelia de la Reyes", home_region: "DFW", followers: [{}] },
  object: { name: "The Pleiades" },
  media: [{ storage_path: "u1/p1/0.jpg", alt_text: "" }],
  likes: [{ count: 3 }],
  replies: [{ count: 2 }],
  my_likes: [{}],
  my_saves: [],
};
const bare: FeedRow = {
  ...full, id: "p2", region: null, photo_type: null, author: null, object: null, media: [], likes: [], replies: [], my_likes: [], my_saves: [{}],
};

const [post, empty] = toFeedPage([full, bare], 2, url, now).posts;
assert.equal(post.initials, "AR");
assert.equal(post.time, "33m ago");
assert.equal(post.image, "https://cdn/u1/p1/0.jpg");
assert.equal(post.imageAlt, "Photo of The Pleiades");
assert.deepEqual([post.likes, post.comments, post.liked, post.saved, post.following], [3, 2, true, false, true]);
assert.deepEqual([empty.image, empty.name, empty.initials, empty.object, empty.region], [null, "Unnamed observer", "?", "", ""]);
assert.deepEqual([empty.likes, empty.liked, empty.saved, empty.following, empty.authorId], [0, false, true, false, "u1"]);

const prefixed = { ...full, media: [{ storage_path: "post-media/u1/p1/0.jpg", alt_text: "M45" }] };
assert.equal(toFeedPage([prefixed], 2, url, now).posts[0].image, "https://cdn/u1/p1/0.jpg");

// A full page with nothing after it has no next cursor; the extra row is never shown.
assert.equal(toFeedPage([full, bare], 2, url, now).next, null);
assert.equal(toFeedPage([], 2, url, now).next, null);
const more = toFeedPage([full, bare], 1, url, now);
assert.equal(more.posts.length, 1);
assert.deepEqual(more.next, { createdAt: full.created_at, id: "p1" });
// The cursor keeps microseconds: rounding through Date would skip or repeat posts.
assert.equal(olderThan(more.next!), `created_at.lt."${full.created_at}",and(created_at.eq."${full.created_at}",id.lt.p1)`);

assert.equal(toInitials("nirmal"), "N");
assert.equal(toInitials("🔭 Club"), "🔭C");
const ago = (ms: number) => timeAgo(new Date(now - ms).toISOString(), now);
const HOUR = 3_600_000;
assert.deepEqual(
  [-HOUR, 0, 59 * 60_000, HOUR, 24 * HOUR, 7 * 24 * HOUR, 364 * 24 * HOUR, 365 * 24 * HOUR].map(ago),
  ["just now", "just now", "59m ago", "1h ago", "1d ago", "1w ago", "52w ago", "1y ago"],
);
