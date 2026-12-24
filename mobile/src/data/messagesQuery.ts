// Messaging query logic. No React Native or "@/" runtime imports, so messagesQuery.check.ts runs in plain Node.
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Message } from "./types";

export type MessageRow = { id: string; sender_id: string; body: string; offer_cents: number | null; created_at: string };
export const MESSAGE_SELECT = "id,sender_id,body,offer_cents,created_at";

/** Written on this device and not confirmed by the server yet. The id is chosen here, so sending again can't duplicate. */
export type OutgoingMessage = { id: string; conversationId: string; body: string; offerCents: number | null; failed: boolean };

/** Rows older than the last one loaded, newest first, with id breaking ties. */
export const olderRows = (column: string, value: string, id: string) =>
  `${column}.lt."${value}",and(${column}.eq."${value}",id.lt.${id})`;

/** The one conversation for this listing and buyer, created if it is missing. The database allows only one. */
export async function findOrCreateConversation(client: SupabaseClient, listing: { id: string; sellerId: string }, buyerId: string) {
  if (listing.sellerId === buyerId) throw new Error("Sellers can't message themselves");
  const find = async () => {
    const { data } = await client
      .from("conversations")
      .select("id")
      .match({ listing_id: listing.id, buyer_id: buyerId })
      .maybeSingle<{ id: string }>()
      .throwOnError();
    return data?.id;
  };
  // Looked up first because creating one needs an active listing, and an old conversation outlives that.
  const existing = await find();
  if (existing) return existing;
  await client
    .from("conversations")
    .upsert(
      { listing_id: listing.id, buyer_id: buyerId, seller_id: listing.sellerId },
      { onConflict: "listing_id,buyer_id", ignoreDuplicates: true },
    )
    .throwOnError();
  const created = await find();
  if (!created) throw new Error("Conversation was not created");
  return created;
}

export async function postMessage(client: SupabaseClient, message: OutgoingMessage, senderId: string): Promise<MessageRow> {
  const { data, error } = await client
    .from("messages")
    .insert({
      id: message.id,
      conversation_id: message.conversationId,
      sender_id: senderId,
      body: message.body,
      offer_cents: message.offerCents,
    })
    .select(MESSAGE_SELECT)
    .single<MessageRow>();
  if (!error) return data;
  if (error.code !== "23505") throw error;
  // Unique violation: an earlier try got through but its answer was lost.
  const sent = await client.from("messages").select(MESSAGE_SELECT).eq("id", message.id).single<MessageRow>().throwOnError();
  return sent.data;
}

/** Oldest first, in the server's order. Outgoing messages come last, unless a live update already brought them back. */
export function toThread(newestFirst: MessageRow[], outgoing: OutgoingMessage[], userId: string | undefined): Message[] {
  const delivered = new Set(newestFirst.map(({ id }) => id));
  const sent = newestFirst.map((row) => ({
    id: row.id,
    mine: row.sender_id === userId,
    body: row.body,
    offer: row.offer_cents === null ? null : row.offer_cents / 100,
    sentAt: row.created_at,
    failed: false,
  }));
  const unsent = outgoing
    .filter(({ id }) => !delivered.has(id))
    .map(({ id, body, offerCents, failed }) => ({
      id,
      mine: true,
      body,
      offer: offerCents === null ? null : offerCents / 100,
      sentAt: null,
      failed,
    }));
  return [...sent.reverse(), ...unsent];
}
