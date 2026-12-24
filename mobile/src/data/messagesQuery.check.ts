// Self-check for messagesQuery. Run: node src/data/messagesQuery.check.ts
// Uses the real Supabase client over a small in-memory stand-in for the server.
// @ts-expect-error The app's tsconfig doesn't load Node types.
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";

// @ts-expect-error Node needs the .ts extension, and the app's tsconfig doesn't allow it.
import { findOrCreateConversation, type MessageRow, olderRows, postMessage, toThread } from "./messagesQuery.ts";

type Row = Record<string, unknown>;
const tables: Record<string, Row[]> = { conversations: [], messages: [] };
let loseNextAnswer = false;

const client = createClient("http://check.test", "key", {
  auth: { persistSession: false },
  global: {
    fetch: async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input));
      const name = url.pathname.split("/").at(-1)!;
      const table = tables[name];
      const headers = new Headers(init?.headers);
      const reply = (status: number, body: unknown) => new Response(body === null ? null : JSON.stringify(body), { status });
      const matches = (row: Row) =>
        [...url.searchParams].every(([key, value]) => !value.startsWith("eq.") || row[key] === value.slice(3));
      if (init?.method !== "POST") {
        const rows = table.filter(matches);
        const single = headers.get("Accept")?.includes("vnd.pgrst.object");
        return single ? reply(rows.length === 1 ? 200 : 406, rows[0] ?? { code: "PGRST116" }) : reply(200, rows);
      }
      const row = JSON.parse(String(init.body)) as Row;
      const duplicate = table.some((other) =>
        name === "messages" ? other.id === row.id : other.listing_id === row.listing_id && other.buyer_id === row.buyer_id,
      );
      if (duplicate && !headers.get("Prefer")?.includes("ignore-duplicates")) return reply(409, { code: "23505" });
      const stored = { id: `c${table.length}`, created_at: "2026-12-23T00:00:00+00:00", ...row };
      if (!duplicate) table.push(stored);
      if (loseNextAnswer) {
        loseNextAnswer = false;
        throw new TypeError("Network request failed");
      }
      return reply(201, headers.get("Prefer")?.includes("return=representation") ? stored : null);
    },
  },
});

// One conversation per listing and buyer, however often the button is tapped
const listing = { id: "l1", sellerId: "seller" };
const both = await Promise.all([findOrCreateConversation(client, listing, "b1"), findOrCreateConversation(client, listing, "b1")]);
assert.deepEqual([both[0], tables.conversations.length], [both[1], 1]);
assert.notEqual(await findOrCreateConversation(client, listing, "b2"), both[0]);
await assert.rejects(findOrCreateConversation(client, listing, "seller"));
assert.equal(tables.conversations.length, 2);

// The answer is lost after the server stored the message: sending again finds it instead of storing it twice
const outgoing = { id: "m1", conversationId: both[0], body: "Is it collimated?", offerCents: 39050, failed: false };
loseNextAnswer = true;
await assert.rejects(postMessage(client, outgoing, "b1"));
assert.equal((await postMessage(client, outgoing, "b1")).id, "m1");
assert.equal(tables.messages.length, 1);

// Oldest first; a message that already came back live isn't shown twice; a failed one stays, last
const row = (id: string, sender_id: string): MessageRow => ({ id, sender_id, body: id, offer_cents: null, created_at: "t" });
const failed = { ...outgoing, id: "m9", failed: true };
const thread = toThread([row("m1", "b1"), row("m0", "seller")], [outgoing, failed], "b1");
assert.deepEqual(
  thread.map(({ id, mine, failed }) => [id, mine, failed]),
  [
    ["m0", false, false],
    ["m1", true, false],
    ["m9", true, true],
  ],
);
assert.equal(thread[2].offer, 390.5);

assert.equal(olderRows("created_at", "2026-12-23T00:00:00.1+00:00", "m1"), 'created_at.lt."2026-12-23T00:00:00.1+00:00",and(created_at.eq."2026-12-23T00:00:00.1+00:00",id.lt.m1)');

process.stdout.write("messagesQuery: all checks passed\n");
