// Self-check: node src/data/communityRows.check.ts
// @ts-expect-error Node types are not part of the app's tsconfig.
import assert from "node:assert/strict";
import { type InfiniteData, MutationObserver, QueryClient } from "@tanstack/react-query";

import {
  type CachedPost,
  communityKey,
  type FeedPage,
  type FeedRow,
  idForAttempt,
  type NewReply,
  olderThan,
  patchPosts,
  randomId,
  type ReplyPage,
  replyOptions,
  switchOptions,
  timeAgo,
  toFeedPage,
  toInitials,
  toReplyPage,
  withLike,
  // @ts-expect-error Node needs the .ts extension; tsc only allows it behind a flag.
} from "./communityRows.ts";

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

const replyRow = { id: "r1", author_id: "u2", body: "Lovely.", created_at: full.created_at, author: null };
const replyPage = toReplyPage([replyRow, { ...replyRow, id: "r0" }], 1, now);
assert.deepEqual(replyPage.replies, [
  { id: "r1", authorId: "u2", name: "Unnamed observer", initials: "?", time: "33m ago", text: "Lovely.", pending: false },
]);
assert.deepEqual(replyPage.next, { createdAt: full.created_at, id: "r1" });

// ─── writes, against a real QueryClient and a pretend server

const ME = "me";
const SEGMENTS = ["Region", "Following", "Saved"];
const unliked = { ...post, likes: 3, liked: false, comments: 1 };
type Outcome = "ok" | "fail";

function setup(outcomes: Outcome[]) {
  const client = new QueryClient();
  const feed: InfiniteData<FeedPage> = { pages: [{ posts: [unliked], next: null }], pageParams: [null] };
  for (const segment of SEGMENTS) client.setQueryData(communityKey(ME, "feed", segment, null), feed);
  client.setQueryData<CachedPost>(communityKey(ME, "post", "p1"), { post: unliked, gone: false });
  const cached = () => [
    ...SEGMENTS.map((segment) => client.getQueryData<InfiniteData<FeedPage>>(communityKey(ME, "feed", segment, null))!.pages[0].posts[0]),
    client.getQueryData<CachedPost>(communityKey(ME, "post", "p1"))!.post!,
  ];
  const server = { on: false, sent: [] as unknown[] };
  /** Slow, so taps overlap. */
  const answer = async (value: unknown) => {
    server.sent.push(value);
    await new Promise((resolve) => setTimeout(resolve, 5));
    if (outcomes.shift() === "fail") throw new Error("refused");
  };
  const like = switchOptions(client, ME, {
    key: ["like", "p1"],
    isOn: () => cached()[0].liked,
    show: (on: boolean) => patchPosts(client, ME, (other: typeof post) => withLike(other, on)),
    write: async (on: boolean) => {
      await answer(on);
      server.on = on;
    },
    outdates: communityKey(ME, "feed", "Saved"),
  });
  const tap = (on: boolean) => new MutationObserver(client, like).mutate(on).catch(() => {});
  return { client, cached, server, answer, tap };
}

// Whatever mix of quick taps and failures, every copy ends on what the server holds, and the count moved at most once.
for (const taps of [[true], [true, false], [true, true], [true, false, true], [true, false, true, false]]) {
  for (let bits = 0; bits < 2 ** taps.length; bits++) {
    const { client, cached, server, tap } = setup(taps.map((_, index) => ((bits >> index) & 1 ? "fail" : "ok")));
    const settled = taps.map(tap);
    await Promise.resolve();
    assert.deepEqual(cached().map((copy) => copy.liked), Array(4).fill(taps.at(-1)), "shown at once");
    await Promise.all(settled);
    assert.deepEqual(server.sent, taps, "sent in order");
    assert.deepEqual(cached().map((copy) => [copy.liked, copy.likes]), Array(4).fill([server.on, server.on ? 4 : 3]), `${taps} ${bits}`);
    assert.equal(client.getQueryState(communityKey(ME, "feed", "Saved", null))!.isInvalidated, true);
    assert.equal(client.getQueryState(communityKey(ME, "feed", "Region", null))!.isInvalidated, false);
    client.clear();
  }
}

// A later like must not make an out-of-date feed look fresh.
{
  const { client, tap } = setup(["ok"]);
  const following = communityKey(ME, "feed", "Following", null);
  await client.invalidateQueries({ queryKey: following });
  await tap(true);
  assert.equal(client.getQueryState(following)!.isInvalidated, true);
  client.clear();
}

// Replies: pending at once, counted in every feed, taken back on failure, and sent again under the same id.
{
  const { client, cached, server, answer } = setup(["fail", "ok"]);
  const repliesKey = communityKey(ME, "replies", "p1");
  client.setQueryData<InfiniteData<ReplyPage>>(repliesKey, { pages: [{ replies: replyPage.replies, next: null }], pageParams: [null] });
  const replies = () => client.getQueryData<InfiniteData<ReplyPage>>(repliesKey)!.pages[0].replies;
  const options = replyOptions(client, ME, "p1", "Mira Vega", answer);
  const send = (text: string) => {
    const id = idForAttempt<NewReply>(client, [...options.mutationKey!], (last: NewReply) => last.text === text);
    return new MutationObserver(client, options).mutate({ id, text }).catch(() => {});
  };
  const first = send("Clear here too.");
  await Promise.resolve();
  assert.deepEqual(replies().map((reply) => [reply.text, reply.pending]), [["Clear here too.", true], ["Lovely.", false]]);
  assert.deepEqual(cached().map((copy) => copy.comments), [2, 2, 2, 2]);
  await first;
  assert.deepEqual(replies().map((reply) => reply.text), ["Lovely."]);
  assert.deepEqual(cached().map((copy) => copy.comments), [1, 1, 1, 1]);
  await send("Clear here too.");
  assert.deepEqual(replies().map((reply) => [reply.name, reply.pending]), [["Mira Vega", false], ["Unnamed observer", false]]);
  assert.deepEqual(cached().map((copy) => copy.comments), [2, 2, 2, 2]);
  await send("Clear here too.");
  const ids = (server.sent as NewReply[]).map((reply) => reply.id);
  assert.equal(ids[0], ids[1], "a retry keeps its id");
  assert.notEqual(ids[1], ids[2], "the same words posted again on purpose are a new reply");
  client.clear();
}

assert.match(randomId(), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
