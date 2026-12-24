// Server-only: messaging about listings, through Supabase and TanStack Query.
import { type InfiniteData, skipToken, useInfiniteQuery, useMutation, useQuery } from "@tanstack/react-query";
// Already part of Expo. newId() in "@/sync/database" would tie messaging to the local database, which web doesn't have.
import { uuid } from "expo-modules-core";
import { useEffect } from "react";

import { queryClient, toListStatus } from "@/lib/queryClient";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/state/auth";
import { useConnectivity } from "@/state/connectivity";

import { timeAgo, toInitials } from "./communityRows";
import { listingPhotoUrl } from "./market";
import { CONDITION_LABELS } from "./marketQuery";
import {
  findOrCreateConversation,
  MESSAGE_SELECT,
  type MessageRow,
  olderRows,
  type OutgoingMessage,
  postMessage,
  toThread,
} from "./messagesQuery";
import type { Conversation, Listing, ListResult, Message, PagedResult } from "./types";

/** An id for a new server row, chosen on the device so a repeated request can't create it twice. */
export const newServerId = () => uuid.v4();

const INBOX_PAGE = 20;
const THREAD_PAGE = 30;
// Live updates arrive over Realtime. This catches what it misses, and is all there is until `messages` is published to it.
const REFETCH_MS = 15_000;

type Person = { display_name: string; username: string | null } | null;
type ConversationRow = {
  id: string;
  buyer_id: string;
  last_message_at: string;
  listing: { title: string; price_cents: number; condition: string; listing_photos: { storage_path: string }[] } | null;
  buyer: Person;
  seller: Person;
  messages: { body: string; offer_cents: number | null }[];
};

/** `!inner` leaves out conversations that were opened but never written in. */
function conversationsQuery(messages: "messages" | "messages!inner") {
  return supabase
    .from("conversations")
    .select(
      "id,buyer_id,last_message_at,listing:listings(title,price_cents,condition,listing_photos(storage_path))," +
        "buyer:profiles!conversations_buyer_id_fkey(display_name,username)," +
        `seller:profiles!conversations_seller_id_fkey(display_name,username),${messages}(body,offer_cents)`,
    )
    .order("position", { referencedTable: "listing.listing_photos" })
    .order("created_at", { referencedTable: "messages", ascending: false })
    .limit(1, { referencedTable: "messages" })
    .retry(false);
}

function toConversation(row: ConversationRow, userId: string | undefined): Conversation {
  const selling = row.buyer_id !== userId;
  const other = selling ? row.buyer : row.seller;
  const name = other?.display_name.trim() || other?.username || "AstroWorld member";
  const last = row.messages[0];
  const photo = row.listing?.listing_photos[0];
  return {
    id: row.id,
    initials: toInitials(name),
    name,
    listing: row.listing && {
      title: row.listing.title,
      price: row.listing.price_cents / 100,
      condition: CONDITION_LABELS[row.listing.condition] ?? row.listing.condition,
      image: photo ? listingPhotoUrl(photo.storage_path) : null,
    },
    selling,
    preview: last ? last.body || "Sent an offer" : null,
    time: timeAgo(row.last_message_at, Date.now()),
  };
}

/** Refreshes open message lists when a message arrives, and after every (re)connect. `live`: the screen is in front. */
export function useMessageUpdates(live: boolean) {
  const userId = useAuth().user?.id;
  useEffect(() => {
    if (!live || !userId) return;
    // Refetching keeps one source of order and duplicates: the server.
    const refresh = () => void queryClient.invalidateQueries({ queryKey: ["messages"] });
    // A new name each time, because leaving a channel takes a moment and its name would return the old one.
    const channel = supabase
      .channel(`messages:${newServerId()}`)
      // RLS decides which rows reach this user, so no filter is needed.
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, refresh)
      .subscribe((status) => {
        if (status === "SUBSCRIBED") refresh();
      });
    return () => void supabase.removeChannel(channel);
  }, [live, userId]);
}

export function useConversations(live: boolean): PagedResult<Conversation> {
  const userId = useAuth().user?.id;
  const { isOnline } = useConnectivity();
  const query = useInfiniteQuery({
    queryKey: ["messages", "inbox", userId],
    enabled: userId !== undefined,
    subscribed: live,
    staleTime: 0,
    refetchInterval: REFETCH_MS,
    initialPageParam: null as ConversationRow | null,
    queryFn: async ({ pageParam: after, signal }) => {
      let request = conversationsQuery("messages!inner");
      if (after) request = request.or(olderRows("last_message_at", after.last_message_at, after.id));
      const { data } = await request
        .order("last_message_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(INBOX_PAGE + 1)
        .abortSignal(signal)
        .overrideTypes<ConversationRow[], { merge: false }>()
        .throwOnError();
      return data;
    },
    getNextPageParam: (rows) => (rows.length > INBOX_PAGE ? rows[INBOX_PAGE - 1] : undefined),
  });
  const status = toListStatus(query);
  return {
    items: query.data?.pages.flatMap((rows) => rows.slice(0, INBOX_PAGE).map((row) => toConversation(row, userId))) ?? [],
    status: status !== "ready" && !isOnline ? "offline" : status,
    retry: () => void query.refetch(),
    hasMore: query.hasNextPage,
    loadingMore: query.isFetchingNextPage,
    loadMore: () => void query.fetchNextPage(),
  };
}

/** One conversation, as a list of zero or one. */
export function useConversation(id: string): ListResult<Conversation> {
  const userId = useAuth().user?.id;
  const { isOnline } = useConnectivity();
  const query = useQuery({
    queryKey: ["messages", "conversation", id],
    queryFn: async ({ signal }) => {
      const { data } = await conversationsQuery("messages")
        .eq("id", id)
        .abortSignal(signal)
        .overrideTypes<ConversationRow[], { merge: false }>()
        .throwOnError();
      return data;
    },
  });
  const status = toListStatus(query);
  return {
    items: query.data?.map((row) => toConversation(row, userId)) ?? [],
    status: status !== "ready" && !isOnline ? "offline" : status,
    retry: () => void query.refetch(),
  };
}

const threadKey = (conversationId: string) => ["messages", "thread", conversationId];
const outboxKey = (conversationId: string) => ["outbox", conversationId];

const setOutbox = (conversationId: string, update: (current: OutgoingMessage[]) => OutgoingMessage[]) =>
  queryClient.setQueryData<OutgoingMessage[]>(outboxKey(conversationId), (current = []) => update(current));

async function deliver(message: OutgoingMessage, senderId: string) {
  const { id, conversationId } = message;
  setOutbox(conversationId, (all) => [...all.filter((other) => other.id !== id), { ...message, failed: false }]);
  try {
    const row = await postMessage(supabase, message, senderId);
    // Straight into the cache, so the message stays on screen even if the refresh below fails.
    await queryClient.cancelQueries({ queryKey: threadKey(conversationId) });
    queryClient.setQueryData<InfiniteData<MessageRow[]>>(threadKey(conversationId), (data) =>
      !data || data.pages.some((rows) => rows.some((other) => other.id === id))
        ? data
        : { ...data, pages: [[row, ...data.pages[0]], ...data.pages.slice(1)] },
    );
    setOutbox(conversationId, (all) => all.filter((other) => other.id !== id));
    void queryClient.invalidateQueries({ queryKey: ["messages"] });
  } catch {
    setOutbox(conversationId, (all) => all.map((other) => (other.id === id ? { ...other, failed: true } : other)));
  }
}

/** Messages oldest first; `loadMore` loads earlier ones. */
export function useThread(conversationId: string, live: boolean) {
  const userId = useAuth().user?.id;
  const { isOnline } = useConnectivity();
  const query = useInfiniteQuery({
    queryKey: threadKey(conversationId),
    subscribed: live,
    staleTime: 0,
    refetchInterval: REFETCH_MS,
    initialPageParam: null as MessageRow | null,
    queryFn: async ({ pageParam: before, signal }) => {
      let request = supabase.from("messages").select(MESSAGE_SELECT).eq("conversation_id", conversationId);
      if (before) request = request.or(olderRows("created_at", before.created_at, before.id));
      const { data } = await request
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(THREAD_PAGE)
        .retry(false)
        .abortSignal(signal)
        .overrideTypes<MessageRow[], { merge: false }>()
        .throwOnError();
      return data;
    },
    getNextPageParam: (rows) => (rows.length >= THREAD_PAGE ? rows.at(-1) : undefined),
  });
  // shortcut: unsent messages live in memory and are lost if the app closes, store them if people write offline.
  const { data: outbox = [] } = useQuery<OutgoingMessage[]>({ queryKey: outboxKey(conversationId), queryFn: skipToken, gcTime: Infinity });

  const status = toListStatus(query);
  const thread: PagedResult<Message> = {
    items: toThread(query.data?.pages.flat() ?? [], outbox, userId),
    status: status !== "ready" && !isOnline ? "offline" : status,
    retry: () => void query.refetch(),
    hasMore: query.hasNextPage,
    loadingMore: query.isFetchingNextPage,
    loadMore: () => void query.fetchNextPage(),
  };
  return {
    ...thread,
    send: (body: string, offerCents: number | null) => {
      if (userId) void deliver({ id: newServerId(), conversationId, body, offerCents, failed: false }, userId);
    },
    resend: (id: string) => {
      const message = outbox.find((other) => other.id === id);
      if (message?.failed && userId) void deliver(message, userId);
    },
  };
}

/** Finds or opens the signed-in buyer's conversation about a listing, and gives its id. */
export function useStartConversation() {
  const userId = useAuth().user?.id;
  return useMutation({
    networkMode: "always",
    mutationFn: async (listing: Listing) => {
      if (!userId) throw new Error("Not signed in");
      return findOrCreateConversation(supabase, listing, userId);
    },
  });
}
