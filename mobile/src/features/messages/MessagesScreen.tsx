import { useLocalSearchParams } from "expo-router";
import { ChevronLeft, DollarSign, ImagePlus, Send, Telescope } from "lucide-react-native";
import { useState } from "react";
import { ScrollView, StyleSheet, TextInput, View } from "react-native";
import Animated, { useAnimatedKeyboard, useAnimatedStyle } from "react-native-reanimated";

import { ShellHeader } from "@/shell/ShellHeader";
import { ShellScreen } from "@/shell/ShellScreen";
import { alpha, font, mix, type Palette, useStyles, useTheme } from "@/theme";
import { ListStateBoundary } from "@/ui/ListStateBoundary";
import { Photo } from "@/ui/Photo";
import { AppText, Gradient, Icon, Tap } from "@/ui/primitives";

const LISTING_IMAGE =
  "https://images.unsplash.com/photo-1509330763532-3d47d138ec25?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&h=400&q=82&w=600";

const CONVERSATIONS = [
  { initials: "NK", name: "Noah Kim", item: "Orion SkyQuest XT8", preview: "Yes, the base moves smoothly.", time: "4m", unread: true },
  { initials: "AR", name: "Amelia Reyes", item: "Advanced VX Mount", preview: "I can meet Saturday afternoon.", time: "2h", unread: false },
  { initials: "JM", name: "June Malik", item: "13mm Nagler", preview: "Thanks for the offer.", time: "Yesterday", unread: false },
];

/** Composer floats above the tab bar (Figma: bottom 88px) and rides up with the keyboard. */
const COMPOSER_BOTTOM = 88;

function MessageAvatar({ initials }: { initials: string }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  return (
    <Gradient colors={[colors.primary, colors.tertiary]} angle={145} style={s.avatar}>
      <AppText style={s.avatarLabel}>{initials}</AppText>
    </Gradient>
  );
}

function ChatThread({ index, startWithOffer, onBack }: { index: number; startWithOffer: boolean; onBack: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const conversation = CONVERSATIONS[index];
  const [offerOpen, setOfferOpen] = useState(startWithOffer);
  const [offer, setOffer] = useState("390");
  const [message, setMessage] = useState("");
  const [sentText, setSentText] = useState<string | null>(null);
  const keyboard = useAnimatedKeyboard();
  const composerStyle = useAnimatedStyle(() => ({
    bottom: Math.max(COMPOSER_BOTTOM, keyboard.height.value + 8),
  }));

  const send = () => {
    setSentText(offerOpen ? `Offer: $${offer}` : message || "Thanks!");
    setMessage("");
  };

  return (
    <View style={s.fill}>
      <ShellHeader title="Messages" />
      <ScrollView contentContainerStyle={s.chatContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={s.chatHeading}>
          <Tap style={s.backButton} accessibilityLabel="Back to conversations" onPress={onBack}>
            <Icon icon={ChevronLeft} size={19} color={colors.textMuted} />
          </Tap>
          <MessageAvatar initials={conversation.initials} />
          <View style={s.chatHeadingText}>
            <AppText style={s.chatName}>{conversation.name}</AppText>
            <AppText style={s.chatSubtitle}>Usually replies within an hour</AppText>
          </View>
        </View>

        <View style={s.pinned}>
          <Photo uri={LISTING_IMAGE} label="Orion SkyQuest XT8 telescope" style={s.pinnedImage} />
          <View style={s.pinnedText}>
            <AppText style={s.pinnedEyebrow}>DISCUSSING</AppText>
            <AppText style={s.pinnedTitle}>Orion SkyQuest XT8</AppText>
            <AppText style={s.pinnedMeta}>$425 · Excellent</AppText>
          </View>
        </View>

        <View style={s.thread}>
          <AppText style={s.chatDate}>TODAY</AppText>
          <AppText style={[s.bubble, s.received]}>
            Hi! The XT8 is still available. It’s been stored indoors since I bought it.
          </AppText>
          <AppText style={[s.bubble, s.sent]}>Great. Are the bearings and focuser both moving smoothly?</AppText>
          <AppText style={[s.bubble, s.received]}>Yes, both are smooth. I collimated it last weekend too.</AppText>
          {sentText !== null && <AppText style={[s.bubble, s.sent]}>{sentText}</AppText>}
        </View>
      </ScrollView>

      <Animated.View style={[s.composer, composerStyle]}>
        {offerOpen && (
          <View style={s.offerPrice}>
            <Icon icon={DollarSign} size={15} color={colors.secondary} />
            <TextInput
              value={offer}
              onChangeText={setOffer}
              keyboardType="number-pad"
              accessibilityLabel="Offer price"
              style={s.offerInput}
            />
          </View>
        )}
        <View style={s.composeRow}>
          <Tap style={s.composeButton} accessibilityLabel="Add photo">
            <Icon icon={ImagePlus} size={17} color={colors.textMuted} />
          </Tap>
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder={offerOpen ? "Add a note to your offer" : "Write a message"}
            placeholderTextColor={colors.textMuted}
            returnKeyType="send"
            onSubmitEditing={send}
            style={s.composeInput}
          />
          <Tap style={[s.composeButton, s.sendButton]} accessibilityLabel="Send" onPress={send}>
            <Icon icon={Send} size={15} color={colors.background} />
          </Tap>
        </View>
        <Tap style={s.offerToggle} onPress={() => setOfferOpen((current) => !current)}>
          <AppText style={s.offerToggleLabel}>{offerOpen ? "Send a message instead" : "Make an offer"}</AppText>
        </Tap>
      </Animated.View>
    </View>
  );
}

export function MessagesScreen() {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  // Market's "Message seller" opens straight into the first thread with an offer drafted.
  const params = useLocalSearchParams<{ thread?: string }>();
  const fromListing = params.thread !== undefined;
  const [thread, setThread] = useState(fromListing ? 0 : -1);

  if (thread >= 0) {
    return <ChatThread index={thread} startWithOffer={fromListing} onBack={() => setThread(-1)} />;
  }

  return (
    <ShellScreen title="Messages" contentStyle={{ paddingTop: 10, paddingBottom: 122 }}>
      <View style={s.intro}>
        <AppText style={s.sectionLabel}>MARKET CONVERSATIONS</AppText>
        <AppText style={s.introCopy}>Keep arrangements clear and local.</AppText>
      </View>
      <ListStateBoundary count={CONVERSATIONS.length}>
        <Gradient colors={colors.surfaceGradient} angle={145} style={s.list}>
          {CONVERSATIONS.map((conversation, index) => (
            <Tap
              key={conversation.name}
              style={[s.row, index < CONVERSATIONS.length - 1 && s.rowDivider]}
              accessibilityLabel={`Conversation with ${conversation.name} about ${conversation.item}`}
              onPress={() => setThread(index)}
            >
              <MessageAvatar initials={conversation.initials} />
              <View style={s.rowCopy}>
                <AppText style={s.rowName} numberOfLines={1}>{conversation.name}</AppText>
                <AppText style={s.rowItem} numberOfLines={1}>{conversation.item}</AppText>
                <AppText style={s.rowPreview} numberOfLines={1}>{conversation.preview}</AppText>
              </View>
              <View style={s.rowMeta}>
                <AppText style={s.rowTime}>{conversation.time}</AppText>
                {conversation.unread && <View style={s.unreadDot} accessibilityLabel="Unread" />}
              </View>
            </Tap>
          ))}
        </Gradient>
      </ListStateBoundary>
      <View style={s.safety}>
        <Icon icon={Telescope} size={15} color={colors.primary} />
        <AppText style={s.safetyText}>Meet in a public place and inspect equipment before paying.</AppText>
      </View>
    </ShellScreen>
  );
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
    rowMeta: { alignSelf: "stretch", alignItems: "flex-end", justifyContent: "space-between", paddingVertical: 4 },
    rowTime: { ...font(7), color: c.textMuted },
    unreadDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: c.secondary },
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
    chatContent: { paddingTop: 6, paddingHorizontal: 20, paddingBottom: 122 },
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
    pinnedText: { minWidth: 0, justifyContent: "center", gap: 3 },
    pinnedEyebrow: { ...font(6, 650, { tracking: 0.08 }), color: c.primary },
    pinnedTitle: { ...font(9, 700) },
    pinnedMeta: { ...font(7), color: c.textMuted },
    thread: { minHeight: 420, paddingTop: 15, paddingBottom: 135 },
    chatDate: { ...font(7), marginBottom: 13, color: c.textMuted, textAlign: "center" },
    bubble: {
      ...font(9, 400, { leading: 1.5 }),
      maxWidth: "78%",
      marginTop: 7,
      paddingVertical: 10,
      paddingHorizontal: 12,
      overflow: "hidden",
      borderRadius: 15,
    },
    received: { alignSelf: "flex-start", borderBottomLeftRadius: 4, backgroundColor: c.surface },
    sent: { alignSelf: "flex-end", borderBottomRightRadius: 4, color: c.background, backgroundColor: c.primary },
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
    composeButton: { width: 33, height: 33, alignItems: "center", justifyContent: "center", borderRadius: 17 },
    sendButton: { backgroundColor: c.primary },
    composeInput: { ...font(9), flex: 1, minWidth: 0, minHeight: 36, color: c.textPrimary },
    offerToggle: { minHeight: 24, justifyContent: "center", marginLeft: 40, marginTop: 4, alignSelf: "flex-start" },
    offerToggleLabel: { ...font(7), color: c.secondary },
  });
