import { useIsFocused, useLocalSearchParams, useRouter } from "expo-router";
import { ChevronLeft, DollarSign, Send, Telescope } from "lucide-react-native";
import { useRef, useState } from "react";
import { ScrollView, StyleSheet, TextInput, View } from "react-native";
import Animated, { useAnimatedKeyboard, useAnimatedStyle } from "react-native-reanimated";

import {
  type Conversation,
  type Message,
  type PagedResult,
  parsePrice,
  useConversation,
  useConversations,
  useMessageUpdates,
  useThread,
} from "@/data";
import { formatPrice } from "@/features/market/formatPrice";
import { ShellHeader } from "@/shell/ShellHeader";
import { ShellScreen } from "@/shell/ShellScreen";
import { useConnectivity } from "@/state/connectivity";
import { alpha, font, mix, type Palette, useStyles, useTheme } from "@/theme";
import { ListStateBoundary } from "@/ui/ListStateBoundary";
import { Photo } from "@/ui/Photo";
import { AppText, Gradient, Icon, Tap } from "@/ui/primitives";

/** Composer floats above the tab bar (Figma: bottom 88px) and rides up with the keyboard. */
const COMPOSER_BOTTOM = 88;

const GONE = "Listing no longer available";

function MessageAvatar({ initials }: { initials: string }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  return (
    <Gradient colors={[colors.primary, colors.tertiary]} angle={145} style={s.avatar}>
      <AppText style={s.avatarLabel}>{initials}</AppText>
    </Gradient>
  );
}

function LoadMore({ list, label }: { list: Omit<PagedResult<unknown>, "items">; label: string }) {
  const s = useStyles(createStyles);
  const { isOnline } = useConnectivity();
  if (!list.hasMore) return null;
  const disabled = list.loadingMore || !isOnline;
  return (
    <Tap style={s.loadMore} disabled={disabled} accessibilityState={{ disabled, busy: list.loadingMore }} onPress={list.loadMore}>
      <AppText style={s.loadMoreLabel}>{!isOnline ? "Reconnect to load more" : list.loadingMore ? "Loading…" : label}</AppText>
    </Tap>
  );
}

function Bubble({ message, onResend }: { message: Message; onResend: () => void }) {
  const s = useStyles(createStyles);
  const { offer, body, mine, sentAt, failed } = message;
  const text = [offer !== null && `Offer: ${formatPrice(offer)}`, body].filter(Boolean).join("\n");
  return (
    <View style={[s.bubbleRow, mine && s.bubbleRowMine]}>
      <AppText style={[s.bubble, mine ? s.sent : s.received]}>{text}</AppText>
      {failed ? (
        <Tap style={s.resend} accessibilityLabel={`Not sent: ${text}. Try again`} onPress={onResend}>
          <AppText style={s.resendLabel}>Not sent. Tap to try again.</AppText>
        </Tap>
      ) : (
        <AppText style={s.bubbleTime}>
          {sentAt === null
            ? "Sending…"
            : new Date(sentAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
        </AppText>
      )}
    </View>
  );
}

function ChatThread({ id, live, onBack }: { id: string; live: boolean; onBack: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const details = useConversation(id);
  const thread = useThread(id, live);
  const [offerOpen, setOfferOpen] = useState(false);
  const [offer, setOffer] = useState("");
  const [message, setMessage] = useState("");
  const keyboard = useAnimatedKeyboard();
  const composerStyle = useAnimatedStyle(() => ({
    bottom: Math.max(COMPOSER_BOTTOM, keyboard.height.value + 8),
  }));

  // Follow new messages, but stay put when earlier ones load above.
  const scroll = useRef<ScrollView>(null);
  const lastShown = useRef<string | undefined>(undefined);
  const lastId = thread.items.at(-1)?.id;

  const conversation: Conversation | undefined = details.items[0];
  const offerCents = offerOpen ? parsePrice(offer) : null;
  const canSend = conversation !== undefined && (offerOpen ? offerCents !== null : message.trim() !== "");
  const send = () => {
    if (!canSend) return;
    thread.send(message.trim(), offerCents);
    setMessage("");
    setOffer("");
    setOfferOpen(false);
  };

  return (
    <View style={s.fill}>
      <ShellHeader title="Messages" />
      <View style={s.chatTop}>
        <View style={s.chatHeading}>
          <Tap style={s.backButton} accessibilityLabel="Back to conversations" onPress={onBack}>
            <Icon icon={ChevronLeft} size={19} color={colors.textMuted} />
          </Tap>
          {conversation && (
            <>
              <MessageAvatar initials={conversation.initials} />
              <View style={s.chatHeadingText}>
                <AppText style={s.chatName}>{conversation.name}</AppText>
                <AppText style={s.chatSubtitle}>{conversation.selling ? "Buyer" : "Seller"}</AppText>
              </View>
            </>
          )}
        </View>
        {conversation && (
          <View style={s.pinned}>
            <Photo uri={conversation.listing?.image ?? null} label="" style={s.pinnedImage} />
            <View style={s.pinnedText}>
              <AppText style={s.pinnedEyebrow}>DISCUSSING</AppText>
              <AppText style={s.pinnedTitle} numberOfLines={1}>
                {conversation.listing?.title ?? GONE}
              </AppText>
              {conversation.listing && (
                <AppText style={s.pinnedMeta}>
                  {formatPrice(conversation.listing.price)} · {conversation.listing.condition}
                </AppText>
              )}
            </View>
          </View>
        )}
      </View>

      <ScrollView
        ref={scroll}
        contentContainerStyle={s.chatContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => {
          if (lastShown.current === lastId) return;
          lastShown.current = lastId;
          scroll.current?.scrollToEnd({ animated: false });
        }}
      >
        {/* The details decide whether this conversation can be read at all; its messages load alongside. */}
        <ListStateBoundary
          count={details.items.length}
          status={details.status}
          onRetry={details.retry}
          emptyTitle="Conversation not found"
          emptyMessage="It may have been removed."
        >
          {/* Something written here stays visible even if the earlier messages can't load. */}
          <ListStateBoundary
            count={thread.items.length}
            status={thread.items.length ? "ready" : thread.status}
            onRetry={thread.retry}
            emptyTitle="No messages yet"
            emptyMessage="Ask about condition, accessories, or where to meet."
          >
            <LoadMore list={thread} label="Load earlier messages" />
            {thread.items.map((item) => (
              <Bubble key={item.id} message={item} onResend={() => thread.resend(item.id)} />
            ))}
          </ListStateBoundary>
        </ListStateBoundary>
      </ScrollView>

      <Animated.View style={[s.composer, composerStyle]}>
        {offerOpen && (
          <View style={s.offerPrice}>
            <Icon icon={DollarSign} size={15} color={colors.secondary} />
            <TextInput
              value={offer}
              onChangeText={setOffer}
              keyboardType="decimal-pad"
              keyboardAppearance="dark"
              placeholder="Your offer, like 390"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Offer price in US dollars"
              maxLength={13}
              style={s.offerInput}
            />
          </View>
        )}
        <View style={s.composeRow}>
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder={offerOpen ? "Add a note to your offer" : "Write a message"}
            placeholderTextColor={colors.textMuted}
            keyboardAppearance="dark"
            accessibilityLabel={offerOpen ? "Note" : "Message"}
            returnKeyType="send"
            maxLength={2000}
            submitBehavior="submit"
            onSubmitEditing={send}
            style={s.composeInput}
          />
          <Tap
            style={[s.sendButton, !canSend && s.sendDisabled]}
            disabled={!canSend}
            accessibilityLabel="Send"
            accessibilityState={{ disabled: !canSend }}
            onPress={send}
          >
            <Icon icon={Send} size={15} color={colors.background} />
          </Tap>
        </View>
        {conversation && !conversation.selling && (
          <Tap style={s.offerToggle} onPress={() => setOfferOpen((current) => !current)}>
            <AppText style={s.offerToggleLabel}>{offerOpen ? "Send a message instead" : "Make an offer"}</AppText>
          </Tap>
        )}
      </Animated.View>
    </View>
  );
}

function Inbox({ live, onOpen }: { live: boolean; onOpen: (id: string) => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const conversations = useConversations(live);

  return (
    <ShellScreen title="Messages" contentStyle={{ paddingTop: 10, paddingBottom: 122 }}>
      <View style={s.intro}>
        <AppText style={s.sectionLabel}>MARKET CONVERSATIONS</AppText>
        <AppText style={s.introCopy}>Keep arrangements clear and local.</AppText>
      </View>
      <ListStateBoundary
        count={conversations.items.length}
        status={conversations.status}
        onRetry={conversations.retry}
        emptyTitle="No conversations yet"
        emptyMessage="Message a seller from a listing in Market to start one."
      >
        <Gradient colors={colors.surfaceGradient} angle={145} style={s.list}>
          {conversations.items.map((conversation, index) => (
            <Tap
              key={conversation.id}
              style={[s.row, index < conversations.items.length - 1 && s.rowDivider]}
              accessibilityLabel={`Conversation with ${conversation.name} about ${conversation.listing?.title ?? "a listing no longer available"}`}
              onPress={() => onOpen(conversation.id)}
            >
              <MessageAvatar initials={conversation.initials} />
              <View style={s.rowCopy}>
                <AppText style={s.rowName} numberOfLines={1}>{conversation.name}</AppText>
                <AppText style={s.rowItem} numberOfLines={1}>{conversation.listing?.title ?? GONE}</AppText>
                <AppText style={s.rowPreview} numberOfLines={1}>{conversation.preview}</AppText>
              </View>
              <AppText style={s.rowTime}>{conversation.time}</AppText>
            </Tap>
          ))}
        </Gradient>
      </ListStateBoundary>
      <LoadMore list={conversations} label="Load more" />
      <View style={s.safety}>
        <Icon icon={Telescope} size={15} color={colors.primary} />
        <AppText style={s.safetyText}>Meet in a public place and inspect equipment before paying.</AppText>
      </View>
    </ShellScreen>
  );
}

/** Market opens a conversation by passing its id as `thread`. */
export function MessagesScreen() {
  const router = useRouter();
  const { thread } = useLocalSearchParams<{ thread?: string }>();
  // Tabs stay mounted, so being in front, not being mounted, is what keeps updates running.
  const live = useIsFocused();
  useMessageUpdates(live);

  if (thread) {
    return <ChatThread key={thread} id={thread} live={live} onBack={() => router.setParams({ thread: undefined })} />;
  }
  return <Inbox live={live} onOpen={(id) => router.setParams({ thread: id })} />;
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    fill: { flex: 1 },
    sectionLabel: { ...font(10, 600, { tracking: 0.17, leading: 1.2 }), color: c.textMuted },
    avatar: { width: 40, height: 40, alignItems: "center", justifyContent: "center", borderRadius: 20 },
    avatarLabel: { ...font(10, 700), color: c.background },
    intro: { marginBottom: 15, gap: 5 },
    introCopy: { ...font(9), color: c.textMuted },
    list: { overflow: "hidden", borderWidth: 1, borderColor: c.line, borderRadius: 20 },
    row: { minHeight: 79, flexDirection: "row", alignItems: "center", gap: 10, padding: 11 },
    rowDivider: { borderBottomWidth: 1, borderBottomColor: c.line },
    rowCopy: { flex: 1, minWidth: 0, gap: 3 },
    rowName: { ...font(10, 700) },
    rowItem: { ...font(7), color: c.primary },
    rowPreview: { ...font(8), color: c.textMuted },
    rowTime: { ...font(7), color: c.textMuted },
    safety: {
      marginTop: 12,
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
      padding: 11,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 14,
    },
    safetyText: { ...font(8, 400, { leading: 1.4 }), flex: 1, color: c.textMuted },
    chatTop: { paddingTop: 6, paddingHorizontal: 20, paddingBottom: 6 },
    chatContent: { paddingTop: 9, paddingHorizontal: 20, paddingBottom: 257 },
    chatHeading: { flexDirection: "row", alignItems: "center", gap: 9 },
    backButton: {
      width: 35,
      height: 35,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 18,
    },
    chatHeadingText: { gap: 3 },
    chatName: { ...font(11, 700) },
    chatSubtitle: { ...font(7), color: c.textMuted },
    pinned: {
      minHeight: 68,
      marginTop: 12,
      flexDirection: "row",
      gap: 10,
      padding: 8,
      borderWidth: 1,
      borderColor: alpha(c.primary, 0.32),
      borderRadius: 16,
      backgroundColor: mix(c.primary, c.surface, 0.05),
    },
    pinnedImage: { width: 52, height: 52, borderRadius: 10 },
    pinnedText: { flex: 1, minWidth: 0, justifyContent: "center", gap: 3 },
    pinnedEyebrow: { ...font(6, 650, { tracking: 0.08 }), color: c.primary },
    pinnedTitle: { ...font(9, 700) },
    pinnedMeta: { ...font(7), color: c.textMuted },
    loadMore: {
      minHeight: 44,
      marginVertical: 10,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 999,
    },
    loadMoreLabel: { ...font(9, 650), color: c.primary },
    bubbleRow: { maxWidth: "78%", marginTop: 9, alignSelf: "flex-start", alignItems: "flex-start" },
    bubbleRowMine: { alignSelf: "flex-end", alignItems: "flex-end" },
    bubbleTime: { ...font(7), marginTop: 3, color: c.textMuted },
    resend: { minHeight: 32, justifyContent: "center" },
    resendLabel: { ...font(8, 650), color: c.secondary },
    bubble: {
      ...font(9, 400, { leading: 1.5 }),
      paddingVertical: 10,
      paddingHorizontal: 12,
      overflow: "hidden",
      borderRadius: 15,
    },
    received: { borderBottomLeftRadius: 4, backgroundColor: c.surface },
    sent: { borderBottomRightRadius: 4, color: c.background, backgroundColor: c.primary },
    composer: {
      position: "absolute",
      left: 12,
      right: 12,
      zIndex: 6,
      padding: 9,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 18,
      backgroundColor: alpha(c.surface, 0.96),
      shadowColor: c.black,
      shadowOpacity: 0.44,
      shadowRadius: 17,
      shadowOffset: { width: 0, height: 10 },
    },
    offerPrice: {
      minHeight: 39,
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 11,
      borderWidth: 1,
      borderColor: alpha(c.secondary, 0.35),
      borderRadius: 12,
      backgroundColor: alpha(c.secondary, 0.06),
    },
    offerInput: { ...font(13, 650), flex: 1, minHeight: 39, color: c.textPrimary },
    composeRow: { marginTop: 6, flexDirection: "row", alignItems: "center", gap: 6 },
    sendButton: { width: 33, height: 33, alignItems: "center", justifyContent: "center", borderRadius: 17, backgroundColor: c.primary },
    sendDisabled: { opacity: 0.5 },
    composeInput: { ...font(9), flex: 1, minWidth: 0, minHeight: 36, paddingLeft: 8, color: c.textPrimary },
    offerToggle: { minHeight: 32, justifyContent: "center", marginLeft: 8, marginTop: 2, alignSelf: "flex-start" },
    offerToggleLabel: { ...font(7), color: c.secondary },
  });
