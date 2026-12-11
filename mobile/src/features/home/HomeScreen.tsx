import { useRouter } from "expo-router";
import { Bookmark, Heart, MapPin, MessageCircle, Orbit, Sparkles, X } from "lucide-react-native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Defs, Ellipse, RadialGradient, Stop } from "react-native-svg";

import { ShellScreen } from "@/shell/ShellScreen";
import { useOnboarding } from "@/state/onboarding";
import { alpha, font, type Palette, useStyles, useTheme } from "@/theme";
import { ListStateBoundary } from "@/ui/ListStateBoundary";
import { AppText, Gradient, Icon, Tap } from "@/ui/primitives";
import { Photo } from "@/ui/Photo";

type Tone = "blue" | "violet" | "teal";

const POSTS: {
  initials: string;
  name: string;
  details: string;
  text: string;
  image: string;
  imageAlt: string;
  likes: number;
  comments: number;
  color: Tone;
}[] = [
  {
    initials: "NK",
    name: "Noah Kim",
    details: "M51 · 8″ Dobsonian · 42m ago",
    text: "The Whirlpool Galaxy was faint but unmistakable just after midnight.",
    image:
      "https://images.unsplash.com/photo-1604423477447-70dd36d47c61?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080",
    imageAlt: "Blue spiral galaxy surrounded by stars",
    likes: 84,
    comments: 12,
    color: "blue",
  },
  {
    initials: "AR",
    name: "Amelia Reyes",
    details: "Pleiades · 70mm Refractor · 2h ago",
    text: "A calm, clear view from the edge of Lake Grapevine tonight.",
    image:
      "https://images.unsplash.com/photo-1708559831534-44c30eb3ab0e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080",
    imageAlt: "A bright star cluster against the dark sky",
    likes: 57,
    comments: 8,
    color: "violet",
  },
];

const STATS: { value: string; label: string; color: Tone }[] = [
  { value: "12", label: "Sessions", color: "blue" },
  { value: "248", label: "Following", color: "teal" },
  { value: "37", label: "Objects", color: "violet" },
];

function toneColor(colors: Palette, tone: Tone) {
  return tone === "blue" ? colors.tertiary : tone === "teal" ? colors.primary : colors.secondary;
}

function PostCard({ post }: { post: (typeof POSTS)[number] }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const accent = post.color === "violet" ? colors.secondary : colors.primary;

  return (
    <Gradient colors={colors.surfaceGradient} angle={145} locations={colors.surfaceGradient.length === 3 ? [0, 0.62, 1] : undefined} style={s.postCard}>
      <View style={s.postHeader}>
        <Gradient colors={[accent, colors.tertiary]} angle={145} style={[s.postAvatar, { borderColor: alpha(accent, 0.45) }]}>
          <AppText style={s.postAvatarLabel}>{post.initials}</AppText>
        </Gradient>
        <View style={s.postIdentity}>
          <AppText style={s.postName}>{post.name}</AppText>
          <AppText style={s.postDetails} numberOfLines={1}>
            {post.details}
          </AppText>
        </View>
        <Tap style={s.postMenu} accessibilityLabel={`More from ${post.name}`}>
          {[0, 1, 2].map((dot) => (
            <View key={dot} style={s.postMenuDot} />
          ))}
        </Tap>
      </View>

      <AppText style={s.postCopy}>{post.text}</AppText>
      <View style={s.postImage}>
        <Photo uri={post.image} label={post.imageAlt} style={StyleSheet.absoluteFill} />
        <Gradient
          colors={["rgba(0, 0, 0, 0.56)", "rgba(0, 0, 0, 0)"]}
          locations={[0, 0.55]}
          angle={0}
          style={StyleSheet.absoluteFill}
        />
        <View style={s.imageLocation}>
          <Icon icon={MapPin} size={11} color={colors.white} />
          <AppText style={s.imageLocationLabel}>DFW AREA</AppText>
        </View>
      </View>

      <View style={s.postActions}>
        <Tap style={s.postAction} accessibilityLabel={`Like ${post.name}'s observation`}>
          <Icon icon={Heart} size={17} color={colors.textMuted} />
          <AppText style={s.postActionLabel}>{post.likes}</AppText>
        </Tap>
        <Tap style={s.postAction} accessibilityLabel={`Comment on ${post.name}'s observation`}>
          <Icon icon={MessageCircle} size={17} color={colors.textMuted} />
          <AppText style={s.postActionLabel}>{post.comments}</AppText>
        </Tap>
        <Tap style={[s.postAction, s.bookmark]} accessibilityLabel={`Bookmark ${post.name}'s observation`}>
          <Icon icon={Bookmark} size={17} color={colors.textMuted} />
        </Tap>
      </View>
    </Gradient>
  );
}

export function HomeScreen() {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const router = useRouter();
  const { showFirstSessionPrompt, dismissFirstSessionPrompt } = useOnboarding();
  const [loaded, setLoaded] = useState(false);
  const openStarmap = () => router.navigate("/starmap");

  return (
    <ShellScreen>
      <Tap style={s.tonightCard} accessibilityRole="link" accessibilityLabel="Open Orion Nebula in Starmap" onPress={openStarmap}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.surface }]} />
        <Gradient colors={[alpha(colors.primary, 0.14), alpha(colors.primary, 0)]} locations={[0, 0.45]} angle={145} style={StyleSheet.absoluteFill} />
        <Gradient colors={[alpha(colors.secondary, 0.15), alpha(colors.secondary, 0)]} locations={[0, 0.52]} angle={320} style={StyleSheet.absoluteFill} />
        {/* Figma `.hero-aurora` is a CSS-blurred ellipse; a radial fade gives the same soft glow natively. */}
        <Svg style={s.heroAurora} width={270} height={170}>
          <Defs>
            <RadialGradient id="heroAurora" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={colors.primary} stopOpacity={0.22} />
              <Stop offset="0.6" stopColor={colors.secondary} stopOpacity={0.1} />
              <Stop offset="1" stopColor={colors.secondary} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={135} cy={85} rx={135} ry={85} fill="url(#heroAurora)" />
        </Svg>
        <View style={s.heroIcon}>
          <Icon icon={Orbit} size={22} color={colors.primary} />
        </View>
        <AppText style={[s.sectionLabel, s.heroLabel]}>TONIGHT · IRVING, TX</AppText>
        <AppText style={s.heroOverline}>Tonight&apos;s Sky</AppText>
        <AppText style={s.heroTitle}>Orion Nebula</AppText>
        <View style={s.heroStatus}>
          <View style={s.heroStatusDot} />
          <AppText style={s.heroStatusLabel}>Well-placed · 78% clear</AppText>
        </View>
        <View style={s.heroActions}>
          <Tap style={s.primaryButton} onPress={openStarmap}>
            <AppText style={[s.buttonLabel, { color: colors.background }]}>Plan session</AppText>
          </Tap>
          <Tap style={s.secondaryButton} onPress={() => router.navigate("/sites")}>
            <Icon icon={MapPin} size={14} color={colors.secondary} />
            <AppText style={[s.buttonLabel, { color: colors.secondary }]}>Relocate</AppText>
          </Tap>
        </View>
      </Tap>

      <View style={s.statsRow} accessibilityLabel="Your astronomy statistics">
        {STATS.map((stat) => (
          <View style={s.statTile} key={stat.label}>
            <AppText style={[s.statValue, { color: toneColor(colors, stat.color) }]}>{stat.value}</AppText>
            <AppText style={s.statLabel} numberOfLines={1}>
              {stat.label.toUpperCase()}
            </AppText>
          </View>
        ))}
      </View>

      {showFirstSessionPrompt && (
        <View style={s.firstSession}>
          <Gradient
            colors={[alpha(colors.secondary, 0.09), alpha(colors.primary, 0.06)]}
            angle={130}
            style={[StyleSheet.absoluteFill, { borderRadius: 18 }]}
          />
          <View style={s.firstSessionIcon}>
            <Icon icon={Sparkles} size={18} color={colors.background} />
          </View>
          <View style={s.firstSessionText}>
            <AppText style={s.firstSessionTitle}>Log your first session</AppText>
            <AppText style={s.firstSessionCopy}>Save what you see under tonight&apos;s sky.</AppText>
          </View>
          <Tap style={s.firstSessionStart} onPress={() => router.navigate("/log")}>
            <AppText style={s.firstSessionStartLabel}>Start</AppText>
          </Tap>
          <Tap style={s.firstSessionDismiss} hitSlop={10} accessibilityLabel="Dismiss first session prompt" onPress={dismissFirstSessionPrompt}>
            <Icon icon={X} size={14} color={colors.textMuted} />
          </Tap>
        </View>
      )}

      <View style={s.regionalFeed}>
        <View style={s.sectionHeading}>
          <AppText style={s.sectionLabel}>FROM YOUR REGION</AppText>
          <View style={s.regionPulse}>
            <Icon icon={Sparkles} size={12} color={colors.primary} />
            <AppText style={s.regionPulseLabel}>18 active</AppText>
          </View>
        </View>

        <ListStateBoundary count={POSTS.length} skeletons={2}>
          <View style={s.postList}>
            {POSTS.map((post) => (
              <PostCard post={post} key={post.name} />
            ))}
          </View>
        </ListStateBoundary>

        <Tap
          style={[s.loadMore, loaded && s.loadMoreDisabled]}
          disabled={loaded}
          accessibilityState={{ disabled: loaded }}
          onPress={() => setLoaded(true)}
        >
          <AppText style={[s.buttonLabel, { color: colors.secondary }]}>{loaded ? "You’re all caught up" : "Load more"}</AppText>
        </Tap>
      </View>
    </ShellScreen>
  );
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    sectionLabel: { ...font(10, 600, { tracking: 0.17, leading: 1.2 }), color: c.textMuted },
    tonightCard: {
      minHeight: 270,
      padding: 22,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 20,
    },
    heroAurora: {
      position: "absolute",
      width: 270,
      height: 170,
      right: -80,
      top: -65,
      transform: [{ rotate: "-18deg" }],
    },
    heroIcon: {
      position: "absolute",
      top: 18,
      right: 18,
      width: 42,
      height: 42,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: alpha(c.primary, 0.32),
      borderRadius: 14,
      backgroundColor: alpha(c.background, 0.18),
    },
    heroLabel: { paddingRight: 54 },
    heroOverline: { ...font(13, 500), marginTop: 42, color: c.textMuted },
    heroTitle: { ...font(34, 650, { tracking: -0.045, leading: 1.08 }), marginTop: 4 },
    heroStatus: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 9 },
    heroStatusDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: c.primary,
      shadowColor: c.primary,
      shadowOpacity: 0.7,
      shadowRadius: 4.5,
    },
    heroStatusLabel: { ...font(12), color: c.textMuted },
    heroActions: { flexDirection: "row", gap: 9, marginTop: 24 },
    buttonLabel: { ...font(12, 650) },
    primaryButton: {
      minHeight: 44,
      justifyContent: "center",
      paddingHorizontal: 19,
      borderWidth: 1,
      borderColor: c.primary,
      borderRadius: 999,
      backgroundColor: c.primary,
    },
    secondaryButton: {
      minHeight: 44,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 16,
      borderWidth: 1,
      borderColor: c.secondary,
      borderRadius: 999,
    },
    statsRow: { flexDirection: "row", gap: 8, marginTop: 10 },
    statTile: {
      flex: 1,
      paddingVertical: 14,
      paddingHorizontal: 12,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 17,
      backgroundColor: alpha(c.surface, 0.88),
    },
    statValue: { ...font(25, 650, { tracking: -0.04, leading: 1 }) },
    statLabel: { ...font(9, 600, { tracking: 0.08 }), marginTop: 7, color: c.textMuted },
    firstSession: {
      minHeight: 76,
      marginTop: 10,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingVertical: 12,
      paddingLeft: 12,
      paddingRight: 38,
      borderWidth: 1,
      borderColor: alpha(c.secondary, 0.38),
      borderRadius: 18,
      backgroundColor: c.surface,
    },
    firstSessionIcon: {
      width: 39,
      height: 39,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 13,
      backgroundColor: c.secondary,
    },
    firstSessionText: { flex: 1 },
    firstSessionTitle: { ...font(10, 650) },
    firstSessionCopy: { ...font(8), marginTop: 4, color: c.textMuted },
    firstSessionStart: {
      minHeight: 31,
      justifyContent: "center",
      paddingHorizontal: 10,
      borderRadius: 999,
      backgroundColor: c.primary,
    },
    firstSessionStartLabel: { ...font(8, 650), color: c.background },
    firstSessionDismiss: {
      position: "absolute",
      top: 7,
      right: 7,
      width: 24,
      height: 24,
      alignItems: "center",
      justifyContent: "center",
    },
    regionalFeed: { marginTop: 30 },
    sectionHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
    regionPulse: { flexDirection: "row", alignItems: "center", gap: 5 },
    regionPulseLabel: { ...font(10, 500), color: c.primary },
    postList: { gap: 12 },
    postCard: { padding: 15, overflow: "hidden", borderWidth: 1, borderColor: c.line, borderRadius: 20 },
    postHeader: { flexDirection: "row", alignItems: "center" },
    postAvatar: { width: 36, height: 36, alignItems: "center", justifyContent: "center", borderWidth: 1, borderRadius: 18 },
    postAvatarLabel: { ...font(10, 700), color: c.background },
    postIdentity: { flex: 1, marginLeft: 10 },
    postName: { ...font(12, 650) },
    postDetails: { ...font(9), marginTop: 3, color: c.textMuted },
    postMenu: { width: 30, height: 30, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 2 },
    postMenuDot: { width: 3, height: 3, borderRadius: 2, backgroundColor: c.textMuted },
    postCopy: { ...font(12, 400, { leading: 1.55 }), marginTop: 13 },
    postImage: { height: 160, marginTop: 13, overflow: "hidden", borderRadius: 15, backgroundColor: c.background },
    imageLocation: { position: "absolute", left: 10, bottom: 9, flexDirection: "row", alignItems: "center", gap: 4 },
    imageLocationLabel: { ...font(8, 650, { tracking: 0.08 }), color: c.white },
    postActions: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 8 },
    postAction: { minHeight: 32, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 8 },
    postActionLabel: { ...font(10), color: c.textMuted },
    bookmark: { marginLeft: "auto", paddingHorizontal: 7 },
    loadMore: {
      width: "100%",
      minHeight: 44,
      marginTop: 14,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: alpha(c.secondary, 0.7),
      borderRadius: 999,
      backgroundColor: alpha(c.secondary, 0.05),
    },
    loadMoreDisabled: { opacity: 0.65 },
  });
