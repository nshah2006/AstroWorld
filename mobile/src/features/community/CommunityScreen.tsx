import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams } from "expo-router";
import {
  Bookmark,
  Camera,
  Check,
  ChevronLeft,
  Heart,
  ImagePlus,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Search,
  Send,
  Telescope,
  UserPlus,
  X,
} from "lucide-react-native";
import { useState } from "react";
import { ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from "react-native";
import Animated, { useAnimatedKeyboard, useAnimatedStyle } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ShellHeader } from "@/shell/ShellHeader";
import { ShellScreen } from "@/shell/ShellScreen";
import { useConnectivity } from "@/state/connectivity";
import { buildEventPost, EVENT_POST_ID, type FeedSegment, type Post, useFeed, useHomeRegion } from "@/data";
import { alpha, font, type Palette, useStyles, useTheme } from "@/theme";
import { ListStateBoundary } from "@/ui/ListStateBoundary";
import { Photo } from "@/ui/Photo";
import { AppText, Gradient, Icon, Tap } from "@/ui/primitives";
import { InitialsAvatar, QueuedSyncLabel, SectionLabel, Sheet, SubHeader } from "@/ui/shared";

type CommunityView = "feed" | "search" | "detail" | "profile";
type ProfileTab = "Sessions" | "Gallery" | "Posts";

const FILTERS = ["Equipment model", "Object", "Region", "Photo type"];

const EMPTY_FEED: Record<FeedSegment, { title: string; message: string }> = {
  Region: {
    title: "No observations here yet",
    message: "When observers share what they saw, from first looks at the Moon to faint galaxies, their posts appear here.",
  },
  Following: { title: "Nothing from people you follow yet", message: "Posts from observers you follow appear here, newest first." },
  Saved: { title: "No saved posts yet", message: "Posts you save are kept here, handy when you plan your next session." },
};

function useTabBarTop() {
  const insets = useSafeAreaInsets();
  return Math.max(10, insets.bottom) + 76;
}

function CommunityAvatar({ post, onPress, large = false }: { post: Post; onPress?: () => void; large?: boolean }) {
  const s = useStyles(createStyles);
  const avatar = (
    <View style={[s.avatarRing, large && s.avatarRingLarge]}>
      <InitialsAvatar initials={post.initials} size={large ? 66 : 36} fontSize={large ? 16 : 9} />
    </View>
  );
  if (!onPress) return avatar;
  return (
    <Tap accessibilityLabel={`Open ${post.name}'s profile`} onPress={onPress}>
      {avatar}
    </Tap>
  );
}

function PostCard({
  post,
  onOpenPost,
  onOpenProfile,
  imageHeight = 218,
}: {
  post: Post;
  onOpenPost?: () => void;
  onOpenProfile?: () => void;
  imageHeight?: number;
}) {
  const s = useStyles(createStyles);
  const { colors, resolvedTheme } = useTheme();
  const [liked, setLiked] = useState(post.liked);
  const [saved, setSaved] = useState(post.saved);

  return (
    <Gradient colors={colors.surfaceGradient} angle={145} style={s.postCard}>
      <View style={s.postHeader}>
        <CommunityAvatar post={post} onPress={onOpenProfile} />
        <Tap style={s.author} onPress={onOpenProfile} accessibilityLabel={[post.name, post.object].filter(Boolean).join(", ")}>
          <AppText style={s.authorName} numberOfLines={1}>
            {post.name}
          </AppText>
          <AppText style={s.authorMeta} numberOfLines={1}>
            {[post.object, post.gear, post.time].filter(Boolean).join(" · ")}
          </AppText>
        </Tap>
        {post.id === EVENT_POST_ID && <QueuedSyncLabel />}
        <Tap style={s.more} accessibilityLabel="More options">
          <Icon icon={MoreHorizontal} size={18} color={colors.textMuted} />
        </Tap>
      </View>

      {post.image && (
        <Tap
          style={[s.postImage, { height: imageHeight }]}
          accessibilityLabel={post.object ? `Open ${post.name}'s post about ${post.object}` : `Open ${post.name}'s post`}
          onPress={onOpenPost}
        >
          <Photo uri={post.image} label={post.imageAlt} style={StyleSheet.absoluteFill} />
          <Gradient colors={["rgba(0, 0, 0, 0.5)", "rgba(0, 0, 0, 0)"]} locations={[0, 0.48]} angle={0} style={StyleSheet.absoluteFill} />
          <AppText style={[s.imageLabel, resolvedTheme === "red" && { color: colors.textPrimary }]}>{post.object.toUpperCase()}</AppText>
        </Tap>
      )}

      <Tap onPress={onOpenPost}>
        <AppText style={[s.caption, !post.image && s.captionNoPhoto]}>{post.caption}</AppText>
      </Tap>

      <View style={s.postActions}>
        <Tap style={s.postAction} accessibilityState={{ selected: liked }} accessibilityLabel="Like" onPress={() => setLiked((v) => !v)}>
          <Icon icon={Heart} size={17} color={liked ? colors.secondary : colors.textMuted} fill={liked ? colors.secondary : "none"} />
          <AppText style={[s.postActionLabel, liked && { color: colors.secondary }]}>{post.likes + Number(liked) - Number(post.liked)}</AppText>
        </Tap>
        <Tap style={s.postAction} accessibilityLabel="Comments" onPress={onOpenPost}>
          <Icon icon={MessageCircle} size={17} color={colors.textMuted} />
          <AppText style={s.postActionLabel}>{post.comments}</AppText>
        </Tap>
        <Tap
          style={[s.postAction, s.bookmark]}
          accessibilityLabel={saved ? "Remove bookmark" : "Bookmark post"}
          onPress={() => setSaved((v) => !v)}
        >
          <Icon icon={Bookmark} size={17} color={saved ? colors.primary : colors.textMuted} fill={saved ? colors.primary : "none"} />
        </Tap>
      </View>
    </Gradient>
  );
}

function QuickShareSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const { isOnline, queueItem } = useConnectivity();
  const [photoName, setPhotoName] = useState("");
  const [shared, setShared] = useState(false);

  const pickPhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"] });
      if (!result.canceled) setPhotoName(result.assets[0].fileName ?? "Night-sky photo");
    } catch (error) {
      console.warn("Photo picker failed", error);
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose}>
      <View style={s.sheetHeading}>
        <View>
          <SectionLabel>COMMUNITY</SectionLabel>
          <AppText style={s.sheetTitle}>Quick Share</AppText>
        </View>
        <Tap style={s.sheetClose} accessibilityLabel="Close Quick Share" onPress={onClose}>
          <Icon icon={X} size={18} color={colors.textMuted} />
        </Tap>
      </View>
      {shared ? (
        <View style={s.shareSuccess}>
          <Icon icon={Check} size={22} color={colors.primary} />
          <View style={s.shareSuccessText}>
            <AppText style={s.shareSuccessTitle}>Shared with your region</AppText>
            <AppText style={s.small}>Your observation is now in the DFW feed.</AppText>
          </View>
        </View>
      ) : (
        <>
          <Tap style={s.photoInput} accessibilityLabel="Choose a night-sky photo" onPress={pickPhoto}>
            <Icon icon={photoName ? Check : ImagePlus} size={photoName ? 21 : 22} color={colors.primary} />
            <AppText style={s.photoInputText} numberOfLines={1}>
              {photoName || "Choose a night-sky photo"}
            </AppText>
          </Tap>
          <TextInput
            multiline
            numberOfLines={3}
            accessibilityLabel="Photo caption"
            placeholder="What did you observe?"
            placeholderTextColor={colors.textMuted}
            style={s.shareCaption}
          />
          <Tap
            style={s.shareSubmit}
            onPress={() => {
              if (!isOnline) queueItem();
              setShared(true);
            }}
          >
            <Icon icon={Send} size={15} color={colors.background} />
            <AppText style={s.shareSubmitLabel}>Share photo</AppText>
          </Tap>
        </>
      )}
    </Sheet>
  );
}

function PostDetail({ post, onBack, onOpenProfile }: { post: Post; onBack: () => void; onOpenProfile: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const tabBarTop = useTabBarTop();
  const [reply, setReply] = useState("");
  const [replySent, setReplySent] = useState(false);
  const keyboard = useAnimatedKeyboard();
  const composerStyle = useAnimatedStyle(() => ({ bottom: Math.max(tabBarTop + 6, keyboard.height.value + 8) }));

  const submit = () => {
    if (!reply.trim()) return;
    setReply("");
    setReplySent(true);
  };

  return (
    <View style={s.fill}>
      <ShellHeader title="Community" />
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: tabBarTop + 90 }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <SubHeader eyebrow="COMMUNITY" title="Observation" onBack={onBack} />
        <PostCard post={post} imageHeight={258} onOpenProfile={onOpenProfile} />

        <View style={s.thread}>
          <View style={s.rowHeading}>
            <SectionLabel>DISCUSSION</SectionLabel>
            <AppText style={s.small}>{post.comments} {post.comments === 1 ? "reply" : "replies"}</AppText>
          </View>
          {/* shortcut: shows the count only, C3 lists the replies themselves */}
          <AppText style={s.small}>{post.comments ? "Reading replies in the app is coming soon." : "No replies yet."}</AppText>
          {replySent && (
            <View style={s.replySent}>
              <Icon icon={Check} size={13} color={colors.primary} />
              <AppText style={[s.small, { color: colors.primary }]}>Reply posted</AppText>
            </View>
          )}
        </View>
      </ScrollView>

      <Animated.View style={[s.composer, composerStyle]}>
        <InitialsAvatar initials="MV" size={31} tone="secondary" fontSize={8} />
        <TextInput
          value={reply}
          onChangeText={setReply}
          accessibilityLabel="Write a reply"
          placeholder="Add a thoughtful reply…"
          placeholderTextColor={colors.textMuted}
          returnKeyType="send"
          onSubmitEditing={submit}
          style={s.composerInput}
        />
        <Tap style={s.composerSend} accessibilityLabel="Post reply" onPress={submit}>
          <Icon icon={Send} size={15} color={colors.background} />
        </Tap>
      </Animated.View>
    </View>
  );
}

function UserProfile({ post, onBack, onOpenPost }: { post: Post; onBack: () => void; onOpenPost: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const [following, setFollowing] = useState(post.following);
  const [tab, setTab] = useState<ProfileTab>("Gallery");
  const tile = (width - 40 - 8) / 3;

  return (
    <ShellScreen title="Community" contentStyle={{ paddingTop: 10, paddingBottom: 126 }}>
      <SubHeader eyebrow="ASTRONOMER" title="Profile" onBack={onBack} />

      <View style={s.hero}>
        <Gradient colors={[alpha(colors.primary, 0.08), alpha(colors.secondary, 0.07)]} angle={140} style={StyleSheet.absoluteFill} />
        <CommunityAvatar post={post} large />
        <View style={s.profileName}>
          <AppText style={s.profileNameText}>{post.name}</AppText>
          {post.location !== "" && (
            <View style={s.profileLocation}>
              <Icon icon={MapPin} size={11} color={colors.textMuted} />
              <AppText style={s.small}>{post.location}</AppText>
            </View>
          )}
        </View>
        <Tap
          style={[s.followButton, following && s.followButtonFollowing]}
          accessibilityState={{ selected: following }}
          onPress={() => setFollowing((v) => !v)}
        >
          <Icon icon={following ? Check : UserPlus} size={14} color={following ? colors.primary : colors.background} />
          <AppText style={[s.followLabel, following && { color: colors.primary }]}>{following ? "Following" : "Follow"}</AppText>
        </Tap>
      </View>

      {post.gear !== "" && (
        <View style={s.gearSection}>
          <SectionLabel>GEAR</SectionLabel>
          <View style={s.gearList}>
            <View style={s.gearChip}>
              <Icon icon={Telescope} size={13} color={colors.primary} />
              <AppText style={s.chipText}>{post.gear}</AppText>
            </View>
          </View>
        </View>
      )}

      <View style={s.profileTabs}>
        {(["Sessions", "Gallery", "Posts"] as ProfileTab[]).map((item) => (
          <Tap
            key={item}
            style={[s.profileTab, tab === item && s.profileTabActive]}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === item }}
            onPress={() => setTab(item)}
          >
            <AppText style={[s.profileTabLabel, tab === item && { color: colors.primary }]}>{item}</AppText>
          </Tap>
        ))}
      </View>

      {/* shortcut: built from the one post that was opened, C3 loads the author's own profile */}
      {tab === "Gallery" && (
        <View style={s.gallery} accessibilityLabel={`${post.name}'s gallery`}>
          <ListStateBoundary count={post.image ? 1 : 0} emptyTitle="No photo with this post" emptyMessage="Plenty of good observing never touches a camera.">
            <Tap onPress={onOpenPost} accessibilityLabel={post.imageAlt}>
              <Photo uri={post.image} label={post.imageAlt} style={[s.galleryTile, { width: tile, height: tile }]} />
            </Tap>
          </ListStateBoundary>
        </View>
      )}

      {tab === "Sessions" && (
        <View style={s.gallery}>
          <ListStateBoundary count={0} emptyTitle="Sessions are private for now" emptyMessage="Observing logs aren’t shown on profiles yet.">
            {null}
          </ListStateBoundary>
        </View>
      )}

      {tab === "Posts" && (
        <View style={{ marginTop: 10 }}>
          <PostCard post={post} onOpenPost={onOpenPost} />
        </View>
      )}
    </ShellScreen>
  );
}

export function CommunityScreen() {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const tabBarTop = useTabBarTop();
  // The Perseids event flow lands here with `eventPost=1` (and optionally a caption) to show the new post first.
  const params = useLocalSearchParams<{ eventPost?: string; caption?: string }>();
  const [view, setView] = useState<CommunityView>("feed");
  const [segment, setSegment] = useState<FeedSegment>("Region");
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const [quickShareOpen, setQuickShareOpen] = useState(false);

  const { isOnline } = useConnectivity();
  const homeRegion = useHomeRegion();
  const feed = useFeed(segment);
  // Stand-in until C2 really posts it, so it sits on top of the feed even when the feed itself can't load.
  const eventPosts = params.eventPost === "1" && segment === "Region" ? [buildEventPost(params.caption)] : [];
  const regionLabel = homeRegion === null ? "ALL REGIONS" : (homeRegion?.toUpperCase() ?? "YOUR REGION");
  const feedLabel = segment === "Region" ? regionLabel : segment === "Following" ? "PEOPLE YOU FOLLOW" : "SAVED POSTS";
  const loadMoreLabel = !feed.hasMore
    ? "You’re all caught up"
    : !isOnline
      ? "Reconnect to load more"
      : feed.loadingMore
        ? "Loading…"
        : "Load more";
  const loadMoreDisabled = !feed.hasMore || !isOnline || feed.loadingMore;

  // shortcut: searches only the posts already loaded in this segment, C4 searches on the server
  const searchResults = [...eventPosts, ...feed.items].filter((post) => {
    const searchMatch = `${post.name} ${post.object} ${post.gear} ${post.region}`.toLowerCase().includes(query.toLowerCase());
    if (activeFilter === "Region") return searchMatch && (!homeRegion || post.region === homeRegion);
    if (activeFilter === "Photo type") return searchMatch && ["Tracked", "Stacked"].includes(post.photoType);
    if (activeFilter === "Object") return searchMatch && post.object.toLowerCase().includes(query.toLowerCase());
    return searchMatch;
  });

  const openPost = (post: Post) => {
    setSelectedPost(post);
    setView("detail");
  };
  const openProfile = (post: Post) => {
    setSelectedPost(post);
    setView("profile");
  };

  if (view === "detail" && selectedPost) {
    return <PostDetail post={selectedPost} onBack={() => setView("feed")} onOpenProfile={() => openProfile(selectedPost)} />;
  }
  if (view === "profile" && selectedPost) {
    return <UserProfile post={selectedPost} onBack={() => setView("feed")} onOpenPost={() => openPost(selectedPost)} />;
  }

  return (
    <View style={s.fill}>
      <ShellScreen title="Community" contentStyle={{ paddingTop: 10, paddingBottom: 126 }}>
        {view === "search" ? (
          <>
            <View style={s.searchHeading}>
              <Tap style={s.roundButton} accessibilityLabel="Back to feed" onPress={() => setView("feed")}>
                <Icon icon={ChevronLeft} size={19} color={colors.textMuted} />
              </Tap>
              <View style={s.searchField}>
                <Icon icon={Search} size={16} color={colors.textMuted} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search observations"
                  placeholderTextColor={colors.textMuted}
                  autoFocus
                  returnKeyType="search"
                  style={s.searchInput}
                />
              </View>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.filterScroller} contentContainerStyle={s.filterChips}>
              {FILTERS.map((filter) => {
                const active = activeFilter === filter;
                return (
                  <Tap
                    key={filter}
                    style={[s.filterChip, active && s.filterChipActive]}
                    accessibilityState={{ selected: active }}
                    onPress={() => setActiveFilter((current) => (current === filter ? "" : filter))}
                  >
                    <AppText style={[s.chipText, active && { color: colors.secondary }]}>{filter}</AppText>
                  </Tap>
                );
              })}
            </ScrollView>
            <View style={s.rowHeading}>
              <SectionLabel>RESULTS</SectionLabel>
              <AppText style={s.small}>{searchResults.length} observations</AppText>
            </View>
            <ListStateBoundary
              status={eventPosts.length ? "ready" : feed.status}
              onRetry={feed.retry}
              count={searchResults.length}
              emptyTitle="No matching observations"
              emptyMessage="Search covers the posts loaded in your feed so far. Try another object, or load more posts first."
            >
              <View style={s.feed}>
                {searchResults.map((post) => (
                  <PostCard key={post.id} post={post} onOpenPost={() => openPost(post)} onOpenProfile={() => openProfile(post)} />
                ))}
              </View>
            </ListStateBoundary>
          </>
        ) : (
          <>
            <View style={s.controls}>
              <View style={s.segments}>
                {(["Region", "Following", "Saved"] as FeedSegment[]).map((item) => {
                  const active = segment === item;
                  return (
                    <Tap
                      key={item}
                      style={[s.segment, active && s.segmentActive]}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      onPress={() => setSegment(item)}
                    >
                      <AppText style={[s.segmentLabel, active && { color: colors.background }]}>{item}</AppText>
                    </Tap>
                  );
                })}
              </View>
              <Tap style={s.searchButton} accessibilityLabel="Search community" onPress={() => setView("search")}>
                <Icon icon={Search} size={18} />
              </Tap>
            </View>

            <View style={s.regionLabel}>
              <View style={s.regionLeft}>
                <View style={s.regionDot} />
                <AppText style={s.regionText}>{feedLabel}</AppText>
              </View>
            </View>

            <View style={s.feed}>
              {eventPosts.map((post) => (
                <PostCard key={post.id} post={post} onOpenPost={() => openPost(post)} onOpenProfile={() => openProfile(post)} />
              ))}
              <ListStateBoundary
                status={feed.status}
                onRetry={feed.retry}
                count={eventPosts.length + feed.items.length}
                skeletons={2}
                emptyTitle={EMPTY_FEED[segment].title}
                emptyMessage={EMPTY_FEED[segment].message}
              >
                {feed.items.map((post) => (
                  <PostCard key={post.id} post={post} onOpenPost={() => openPost(post)} onOpenProfile={() => openProfile(post)} />
                ))}
              </ListStateBoundary>
            </View>

            {feed.status === "ready" && feed.items.length > 0 && (
              <Tap
                style={[s.loadMore, loadMoreDisabled && s.loadMoreDisabled]}
                disabled={loadMoreDisabled}
                accessibilityState={{ disabled: loadMoreDisabled, busy: feed.loadingMore }}
                onPress={feed.loadMore}
              >
                <AppText style={s.loadMoreLabel}>{loadMoreLabel}</AppText>
              </Tap>
            )}
          </>
        )}
      </ShellScreen>

      <Tap style={[s.quickShare, { bottom: tabBarTop + 12 }]} onPress={() => setQuickShareOpen(true)}>
        <Icon icon={Camera} size={16} color={colors.background} />
        <AppText style={s.quickShareLabel}>Quick Share</AppText>
      </Tap>
      <QuickShareSheet visible={quickShareOpen} onClose={() => setQuickShareOpen(false)} />
    </View>
  );
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    fill: { flex: 1 },
    content: { paddingTop: 10, paddingHorizontal: 20 },
    small: { ...font(8), color: c.textMuted },
    chipText: { ...font(8), color: c.textMuted },
    rowHeading: { marginBottom: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    avatarRing: { borderWidth: 1, borderColor: alpha(c.primary, 0.42), borderRadius: 999 },
    avatarRingLarge: { alignSelf: "flex-start", shadowColor: c.primary, shadowOpacity: 0.15, shadowRadius: 12 },
    postCard: {
      overflow: "hidden",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 20,
      shadowColor: c.black,
      shadowOpacity: 0.18,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 12 },
    },
    postHeader: { minHeight: 62, flexDirection: "row", alignItems: "center", gap: 9, paddingVertical: 11, paddingHorizontal: 13 },
    author: { flex: 1, minWidth: 0, gap: 4 },
    authorName: { ...font(11, 650) },
    authorMeta: { ...font(8), color: c.textMuted },
    more: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
    postImage: { width: "100%", overflow: "hidden", backgroundColor: c.background },
    imageLabel: { ...font(8, 650, { tracking: 0.1 }), position: "absolute", left: 12, bottom: 11, color: c.white },
    caption: { ...font(10, 400, { leading: 1.55 }), paddingTop: 12, paddingHorizontal: 13, paddingBottom: 6 },
    captionNoPhoto: { paddingTop: 2 },
    postActions: { minHeight: 43, flexDirection: "row", alignItems: "center", gap: 2, paddingTop: 3, paddingHorizontal: 8, paddingBottom: 7 },
    postAction: { minHeight: 32, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 8 },
    postActionLabel: { ...font(9), color: c.textMuted },
    bookmark: { marginLeft: "auto" },
    controls: { flexDirection: "row", gap: 9 },
    segments: {
      flex: 1,
      flexDirection: "row",
      padding: 3,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 999,
      backgroundColor: alpha(c.surface, 0.68),
    },
    segment: { flex: 1, minHeight: 34, alignItems: "center", justifyContent: "center", paddingHorizontal: 7, borderRadius: 999 },
    segmentActive: { backgroundColor: c.primary },
    segmentLabel: { ...font(9, 600), color: c.textMuted },
    searchButton: {
      width: 40,
      height: 40,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 20,
      backgroundColor: alpha(c.surface, 0.8),
    },
    regionLabel: { marginTop: 18, marginBottom: 10, marginHorizontal: 2, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    regionLeft: { flexDirection: "row", alignItems: "center", gap: 6 },
    regionDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: c.primary, shadowColor: c.primary, shadowOpacity: 0.7, shadowRadius: 4 },
    regionText: { ...font(9, 650, { tracking: 0.1 }), color: c.textMuted },
    feed: { gap: 13 },
    loadMore: {
      width: "100%",
      minHeight: 44,
      marginTop: 14,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: alpha(c.secondary, 0.5),
      borderRadius: 999,
      backgroundColor: alpha(c.secondary, 0.05),
    },
    loadMoreDisabled: { opacity: 0.62 },
    loadMoreLabel: { ...font(10, 650), color: c.secondary },
    quickShare: {
      position: "absolute",
      zIndex: 4,
      left: 22,
      minHeight: 44,
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
      paddingHorizontal: 14,
      borderRadius: 999,
      backgroundColor: c.primary,
      shadowColor: c.primary,
      shadowOpacity: 0.22,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 8 },
    },
    quickShareLabel: { ...font(10, 650), color: c.background },
    searchHeading: { flexDirection: "row", alignItems: "center", gap: 8 },
    roundButton: {
      width: 38,
      height: 38,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 19,
      backgroundColor: alpha(c.surface, 0.75),
    },
    searchField: {
      flex: 1,
      minHeight: 44,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingHorizontal: 12,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 14,
      backgroundColor: alpha(c.surface, 0.8),
    },
    searchInput: { ...font(11), flex: 1, minHeight: 44, color: c.textPrimary },
    filterScroller: { marginTop: 11, marginBottom: 18, marginHorizontal: -20 },
    filterChips: { gap: 6, paddingHorizontal: 20 },
    filterChip: {
      minHeight: 32,
      justifyContent: "center",
      paddingHorizontal: 10,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 999,
      backgroundColor: alpha(c.surface, 0.65),
    },
    filterChipActive: { borderColor: c.secondary, backgroundColor: alpha(c.secondary, 0.07) },
    thread: { marginTop: 22 },
    replySent: {
      minHeight: 35,
      marginTop: 10,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 5,
      borderWidth: 1,
      borderColor: alpha(c.primary, 0.3),
      borderRadius: 12,
      backgroundColor: alpha(c.primary, 0.06),
    },
    composer: {
      position: "absolute",
      left: 20,
      right: 20,
      zIndex: 4,
      minHeight: 57,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingVertical: 8,
      paddingHorizontal: 9,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 18,
      backgroundColor: alpha(c.surface, 0.95),
      shadowColor: c.black,
      shadowOpacity: 0.42,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 10 },
    },
    composerInput: { ...font(9), flex: 1, minWidth: 0, minHeight: 40, color: c.textPrimary },
    composerSend: { width: 32, height: 32, alignItems: "center", justifyContent: "center", borderRadius: 16, backgroundColor: c.primary },
    hero: { padding: 18, overflow: "hidden", borderWidth: 1, borderColor: c.line, borderRadius: 20, backgroundColor: c.surface },
    profileName: { marginTop: 12 },
    profileNameText: { ...font(20, 650, { tracking: -0.035 }) },
    profileLocation: { marginTop: 5, flexDirection: "row", alignItems: "center", gap: 4 },
    followButton: {
      position: "absolute",
      top: 23,
      right: 18,
      minHeight: 35,
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 12,
      borderWidth: 1,
      borderColor: c.primary,
      borderRadius: 999,
      backgroundColor: c.primary,
    },
    followButtonFollowing: { backgroundColor: "transparent" },
    followLabel: { ...font(9, 650), color: c.background },
    gearSection: { marginTop: 12, padding: 15, borderWidth: 1, borderColor: c.line, borderRadius: 18, backgroundColor: alpha(c.surface, 0.75) },
    gearList: { marginTop: 10, flexDirection: "row", flexWrap: "wrap", gap: 6 },
    gearChip: {
      minHeight: 29,
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 9,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 999,
      backgroundColor: alpha(c.background, 0.15),
    },
    profileTabs: { marginTop: 14, flexDirection: "row", borderBottomWidth: 1, borderBottomColor: c.line },
    profileTab: { flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center", borderBottomWidth: 2, borderBottomColor: "transparent" },
    profileTabActive: { borderBottomColor: c.primary },
    profileTabLabel: { ...font(9, 600), color: c.textMuted },
    gallery: { marginTop: 10 },
    galleryTile: { borderRadius: 8, backgroundColor: c.surface },
    sheetHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    sheetTitle: { ...font(22, 650, { tracking: -0.035 }), marginTop: 4 },
    sheetClose: { width: 36, height: 36, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: c.line, borderRadius: 18 },
    photoInput: {
      minHeight: 96,
      marginTop: 17,
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: alpha(c.primary, 0.38),
      borderRadius: 16,
      backgroundColor: alpha(c.primary, 0.05),
    },
    photoInputText: { ...font(9), maxWidth: 260, color: c.textMuted },
    shareCaption: {
      ...font(10),
      minHeight: 78,
      marginTop: 10,
      padding: 11,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 14,
      color: c.textPrimary,
      backgroundColor: alpha(c.background, 0.18),
      textAlignVertical: "top",
    },
    shareSubmit: {
      minHeight: 44,
      marginTop: 10,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
      borderRadius: 999,
      backgroundColor: c.primary,
    },
    shareSubmitLabel: { ...font(10, 650), color: c.background },
    shareSuccess: {
      minHeight: 92,
      marginTop: 18,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 15,
      borderWidth: 1,
      borderColor: alpha(c.primary, 0.35),
      borderRadius: 17,
      backgroundColor: alpha(c.primary, 0.07),
    },
    shareSuccessText: { gap: 4 },
    shareSuccessTitle: { ...font(10, 600) },
  });
