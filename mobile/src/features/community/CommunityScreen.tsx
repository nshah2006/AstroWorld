import { useLocalSearchParams, useRouter } from "expo-router";
import {
  Bookmark,
  Check,
  ChevronLeft,
  Heart,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Search,
  Send,
  Telescope,
  UserPlus,
} from "lucide-react-native";
import { useState } from "react";
import { ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from "react-native";
import Animated, { useAnimatedKeyboard, useAnimatedStyle } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ShellHeader } from "@/shell/ShellHeader";
import { ShellScreen } from "@/shell/ShellScreen";
import { useAuth } from "@/state/auth";
import { useConnectivity } from "@/state/connectivity";
import {
  type FeedSegment,
  type Post,
  type Reply,
  REPLY_MAX_LENGTH,
  useBlock,
  useCreateReply,
  useFeed,
  useFollow,
  useHomeRegion,
  usePost,
  usePostActions,
  useReplies,
} from "@/data";
import { alpha, font, type Palette, useStyles, useTheme } from "@/theme";
import { ListStateBoundary } from "@/ui/ListStateBoundary";
import { Photo } from "@/ui/Photo";
import { AppText, Gradient, Icon, Tap } from "@/ui/primitives";
import { InitialsAvatar, SectionLabel, SubHeader } from "@/ui/shared";
import { ActionNote, BlockedNotice, type MenuTarget, PersonMenu } from "./PersonMenu";

type CommunityView = "feed" | "search" | "detail" | "profile";
/** What the person typed under each post, kept while they look around. `failed`: it was sent and didn't arrive. */
type Drafts = Record<string, { text: string; failed: boolean }>;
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
  onOpenMenu,
  imageHeight = 218,
}: {
  post: Post;
  onOpenMenu: (target: MenuTarget) => void;
  onOpenPost?: () => void;
  onOpenProfile?: () => void;
  imageHeight?: number;
}) {
  const s = useStyles(createStyles);
  const { colors, resolvedTheme } = useTheme();
  const { isOnline } = useConnectivity();
  const isMine = useAuth().user?.id === post.authorId;
  const { toggleLike, toggleSave, likeFailed, saveFailed } = usePostActions(post);
  const { liked, saved } = post;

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
        {!isMine && (
          <Tap
            style={s.more}
            accessibilityLabel={`Report or block ${post.name}`}
            onPress={() => onOpenMenu({ authorId: post.authorId, name: post.name, postId: post.id })}
          >
            <Icon icon={MoreHorizontal} size={18} color={colors.textMuted} />
          </Tap>
        )}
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
        <Tap
          style={[s.postAction, !isOnline && s.disabled]}
          disabled={!isOnline}
          accessibilityState={{ selected: liked, disabled: !isOnline }}
          accessibilityLabel={`Like, ${post.likes}`}
          onPress={toggleLike}
        >
          <Icon icon={Heart} size={17} color={liked ? colors.secondary : colors.textMuted} fill={liked ? colors.secondary : "none"} />
          <AppText style={[s.postActionLabel, liked && { color: colors.secondary }]}>{post.likes}</AppText>
        </Tap>
        <Tap style={s.postAction} accessibilityLabel={`Replies, ${post.comments}`} onPress={onOpenPost}>
          <Icon icon={MessageCircle} size={17} color={colors.textMuted} />
          <AppText style={s.postActionLabel}>{post.comments}</AppText>
        </Tap>
        <Tap
          style={[s.postAction, s.bookmark, !isOnline && s.disabled]}
          disabled={!isOnline}
          accessibilityState={{ selected: saved, disabled: !isOnline }}
          accessibilityLabel={saved ? "Remove from saved" : "Save post"}
          onPress={toggleSave}
        >
          <Icon icon={Bookmark} size={17} color={saved ? colors.primary : colors.textMuted} fill={saved ? colors.primary : "none"} />
        </Tap>
      </View>
      {(likeFailed || saveFailed) && (
        <View style={s.cardNote}>
          {likeFailed && <ActionNote>Couldn’t update your like. Try again.</ActionNote>}
          {saveFailed && <ActionNote>Couldn’t update your saved posts. Try again.</ActionNote>}
        </View>
      )}
    </Gradient>
  );
}

function ReplyItem({ reply, onOpenMenu }: { reply: Reply; onOpenMenu: (target: MenuTarget) => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const isMine = useAuth().user?.id === reply.authorId;
  return (
    <View style={s.reply}>
      <InitialsAvatar initials={reply.initials} size={31} tone={isMine ? "secondary" : "primary"} fontSize={8} />
      <View style={s.replyBody}>
        <AppText style={s.authorName}>{reply.name}</AppText>
        <AppText style={s.authorMeta}>{reply.pending ? "Posting…" : reply.time}</AppText>
        <AppText style={s.replyText}>{reply.text}</AppText>
      </View>
      {!isMine && (
        <Tap
          style={s.more}
          accessibilityLabel={`Report or block ${reply.name}`}
          onPress={() => onOpenMenu({ authorId: reply.authorId, name: reply.name })}
        >
          <Icon icon={MoreHorizontal} size={18} color={colors.textMuted} />
        </Tap>
      )}
    </View>
  );
}

function LoadMore({ list, label, doneLabel }: { list: Pick<ReturnType<typeof useReplies>, "hasMore" | "loadingMore" | "loadMore">; label: string; doneLabel: string }) {
  const s = useStyles(createStyles);
  const { isOnline } = useConnectivity();
  const disabled = !list.hasMore || !isOnline || list.loadingMore;
  return (
    <Tap
      style={[s.loadMore, disabled && s.loadMoreDisabled]}
      disabled={disabled}
      accessibilityState={{ disabled, busy: list.loadingMore }}
      onPress={list.loadMore}
    >
      <AppText style={s.loadMoreLabel}>
        {!list.hasMore ? doneLabel : !isOnline ? "Reconnect to load more" : list.loadingMore ? "Loading…" : label}
      </AppText>
    </Tap>
  );
}

function PostDetail({
  postId,
  draft,
  onDraft,
  onBack,
  onOpenProfile,
  onOpenMenu,
}: {
  postId: string;
  draft?: Drafts[string];
  onDraft: (text: string, failed?: boolean) => void;
  onBack: () => void;
  onOpenProfile: () => void;
  onOpenMenu: (target: MenuTarget) => void;
}) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const { isOnline } = useConnectivity();
  const tabBarTop = useTabBarTop();
  const { post, gone, status, retry } = usePost(postId);
  const replies = useReplies(postId);
  const block = useBlock(post?.authorId ?? "");
  const createReply = useCreateReply(postId, (text) => onDraft(text, true));
  const keyboard = useAnimatedKeyboard();
  const composerStyle = useAnimatedStyle(() => ({ bottom: Math.max(tabBarTop + 6, keyboard.height.value + 8) }));

  const text = draft?.text ?? "";
  const canReply = post !== null && !gone && !block.blocked;
  const cannotSend = !isOnline || !text.trim() || createReply.pending;
  const submit = () => {
    if (!cannotSend && createReply.send(text)) onDraft("");
  };

  return (
    <View style={s.fill}>
      <ShellHeader title="Community" />
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: tabBarTop + 120 }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <SubHeader eyebrow="COMMUNITY" title="Observation" onBack={onBack} />
        {post && block.blocked ? (
          <BlockedNotice name={post.name} block={block} />
        ) : (
          <ListStateBoundary
            status={status}
            onRetry={retry}
            count={canReply ? 1 : 0}
            skeletons={1}
            emptyTitle="This post isn’t available"
            emptyMessage="It may have been removed since you last saw it."
          >
            {post && (
              <>
                <PostCard post={post} imageHeight={258} onOpenProfile={onOpenProfile} onOpenMenu={onOpenMenu} />
                <View style={s.thread}>
                  <View style={s.rowHeading}>
                    <SectionLabel>DISCUSSION</SectionLabel>
                    <AppText style={s.small}>
                      {post.comments} {post.comments === 1 ? "reply" : "replies"}
                      {post.comments > 1 ? ", newest first" : ""}
                    </AppText>
                  </View>
                  <ListStateBoundary
                    status={replies.status}
                    onRetry={replies.retry}
                    count={replies.items.length}
                    skeletons={2}
                    emptyTitle="No replies yet"
                    emptyMessage="Ask about the object, the conditions or the gear."
                  >
                    {replies.items.map((reply) => (
                      <ReplyItem key={reply.id} reply={reply} onOpenMenu={onOpenMenu} />
                    ))}
                    {replies.hasMore && <LoadMore list={replies} label="Load earlier replies" doneLabel="" />}
                  </ListStateBoundary>
                </View>
              </>
            )}
          </ListStateBoundary>
        )}
      </ScrollView>

      {canReply && (
        <Animated.View style={[s.composer, composerStyle]}>
          {!isOnline ? (
            <ActionNote>You’re offline. Your reply stays here until you reconnect and send it.</ActionNote>
          ) : (
            draft?.failed && <ActionNote>Couldn’t post your reply. It’s still here, try again.</ActionNote>
          )}
          <View style={s.composerRow}>
            <TextInput
              value={text}
              // Locked while sending, so a reply that comes back can't overwrite a newer one.
              editable={!createReply.pending}
              onChangeText={(value) => onDraft(value)}
              maxLength={REPLY_MAX_LENGTH}
              accessibilityLabel="Write a reply"
              placeholder={createReply.pending ? "Posting…" : "Add a thoughtful reply…"}
              placeholderTextColor={colors.textMuted}
              returnKeyType="send"
              onSubmitEditing={submit}
              style={s.composerInput}
            />
            <Tap
              style={[s.composerSend, cannotSend && s.disabled]}
              disabled={cannotSend}
              accessibilityState={{ disabled: cannotSend, busy: createReply.pending }}
              accessibilityLabel="Post reply"
              onPress={submit}
            >
              <Icon icon={Send} size={15} color={colors.background} />
            </Tap>
          </View>
        </Animated.View>
      )}
    </View>
  );
}

function UserProfile({
  postId,
  onBack,
  onOpenPost,
  onOpenMenu,
}: {
  postId: string;
  onBack: () => void;
  onOpenPost: () => void;
  onOpenMenu: (target: MenuTarget) => void;
}) {
  const { post, status, retry } = usePost(postId);
  return (
    <ShellScreen title="Community" contentStyle={{ paddingTop: 10, paddingBottom: 126 }}>
      <SubHeader eyebrow="ASTRONOMER" title="Profile" onBack={onBack} />
      <ListStateBoundary status={status} onRetry={retry} count={post ? 1 : 0} emptyTitle="This profile isn’t available">
        {post && <ProfileBody post={post} onOpenPost={onOpenPost} onOpenMenu={onOpenMenu} />}
      </ListStateBoundary>
    </ShellScreen>
  );
}

function ProfileBody({ post, onOpenPost, onOpenMenu }: { post: Post; onOpenPost: () => void; onOpenMenu: (target: MenuTarget) => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const { isOnline } = useConnectivity();
  const isMine = useAuth().user?.id === post.authorId;
  const follow = useFollow(post);
  const block = useBlock(post.authorId);
  const { following } = post;
  const [tab, setTab] = useState<ProfileTab>("Gallery");
  const tile = (width - 40 - 8) / 3;

  if (block.blocked) return <BlockedNotice name={post.name} block={block} />;

  return (
    <>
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
        {!isMine && (
          <View style={s.heroActions}>
            <Tap
              style={[s.followButton, following && s.followButtonFollowing, !isOnline && s.disabled]}
              disabled={!isOnline}
              accessibilityState={{ selected: following, disabled: !isOnline }}
              accessibilityLabel={following ? `Unfollow ${post.name}` : `Follow ${post.name}`}
              onPress={follow.toggle}
            >
              <Icon icon={following ? Check : UserPlus} size={14} color={following ? colors.primary : colors.background} />
              <AppText style={[s.followLabel, following && { color: colors.primary }]}>{following ? "Following" : "Follow"}</AppText>
            </Tap>
            <Tap
              style={s.more}
              accessibilityLabel={`Report or block ${post.name}`}
              onPress={() => onOpenMenu({ authorId: post.authorId, name: post.name })}
            >
              <Icon icon={MoreHorizontal} size={18} color={colors.textMuted} />
            </Tap>
          </View>
        )}
        {!isOnline && !isMine && <ActionNote>You’re offline. Reconnect to follow or unfollow.</ActionNote>}
        {follow.failed && <ActionNote>{`Couldn’t update who you follow. Try again.`}</ActionNote>}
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

      {/* shortcut: built from the one post that was opened, load the author's own posts when profiles are built */}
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
          <PostCard post={post} onOpenPost={onOpenPost} onOpenMenu={onOpenMenu} />
        </View>
      )}
    </>
  );
}

export function CommunityScreen() {
  // Home opens a post here with `post=<id>`. The key starts over on that post whatever was open before.
  const { post } = useLocalSearchParams<{ post?: string }>();
  const [drafts, setDrafts] = useState<Drafts>({});
  const [menu, setMenu] = useState<MenuTarget | null>(null);
  return (
    <>
      <CommunityViews
        key={post ?? ""}
        linkedPostId={post}
        drafts={drafts}
        onDraft={(postId, text, failed = false) => setDrafts((current) => ({ ...current, [postId]: { text, failed } }))}
        onOpenMenu={setMenu}
      />
      {/* Kept outside the views: blocking someone removes the card it was opened from, and the undo has to outlive it. */}
      {menu && <PersonMenu target={menu} onClose={() => setMenu(null)} />}
    </>
  );
}

function CommunityViews({
  linkedPostId,
  drafts,
  onDraft,
  onOpenMenu,
}: {
  linkedPostId?: string;
  drafts: Drafts;
  onDraft: (postId: string, text: string, failed?: boolean) => void;
  onOpenMenu: (target: MenuTarget) => void;
}) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const router = useRouter();
  // The event flow's Quick Share lands here with `eventPost=1` and a caption, but posting doesn't exist until C2.
  const params = useLocalSearchParams<{ eventPost?: string; caption?: string }>();
  const [view, setView] = useState<CommunityView>(linkedPostId ? "detail" : "feed");
  const [segment, setSegment] = useState<FeedSegment>("Region");
  const [selectedId, setSelectedId] = useState(linkedPostId ?? "");
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("");

  const { isOnline } = useConnectivity();
  const homeRegion = useHomeRegion();
  const feed = useFeed(segment);
  const regionLabel = homeRegion === null ? "ALL REGIONS" : (homeRegion?.toUpperCase() ?? "YOUR REGION");
  const feedLabel = segment === "Region" ? regionLabel : segment === "Following" ? "PEOPLE YOU FOLLOW" : "SAVED POSTS";

  // shortcut: searches only the posts already loaded in this segment, C4 searches on the server
  const searchResults = feed.items.filter((post) => {
    const searchMatch = `${post.name} ${post.object} ${post.gear} ${post.region}`.toLowerCase().includes(query.toLowerCase());
    if (activeFilter === "Region") return searchMatch && (!homeRegion || post.region === homeRegion);
    if (activeFilter === "Photo type") return searchMatch && ["Tracked", "Stacked"].includes(post.photoType);
    if (activeFilter === "Object") return searchMatch && post.object.toLowerCase().includes(query.toLowerCase());
    return searchMatch;
  });

  const open = (next: "detail" | "profile", postId: string) => {
    setSelectedId(postId);
    setView(next);
  };
  const backToFeed = () => {
    setView("feed");
    if (linkedPostId) router.setParams({ post: undefined });
  };
  const renderPost = (post: Post) => (
    <PostCard
      key={post.id}
      post={post}
      onOpenPost={() => open("detail", post.id)}
      onOpenProfile={() => open("profile", post.id)}
      onOpenMenu={onOpenMenu}
    />
  );

  if (view === "detail") {
    return (
      <PostDetail
        postId={selectedId}
        draft={drafts[selectedId]}
        onDraft={(text, failed) => onDraft(selectedId, text, failed)}
        onBack={backToFeed}
        onOpenProfile={() => setView("profile")}
        onOpenMenu={onOpenMenu}
      />
    );
  }
  if (view === "profile") {
    return <UserProfile postId={selectedId} onBack={backToFeed} onOpenPost={() => setView("detail")} onOpenMenu={onOpenMenu} />;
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
              status={feed.status}
              onRetry={feed.retry}
              count={searchResults.length}
              emptyTitle="No matching observations"
              emptyMessage="Search covers the posts loaded in your feed so far. Try another object, or load more posts first."
            >
              <View style={s.feed}>{searchResults.map(renderPost)}</View>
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
              {!isOnline && <AppText style={s.small}>Reconnect to like, save or reply</AppText>}
            </View>

            <View style={s.feed}>
              {params.eventPost === "1" && (
                <View style={s.notShared} accessibilityRole="alert">
                  <AppText style={s.authorName}>Your photo wasn’t shared</AppText>
                  <AppText style={s.authorMeta}>
                    {params.caption ? "Posting isn’t available yet. Here is your caption if you want to keep it:" : "Posting isn’t available yet."}
                  </AppText>
                  {params.caption && (
                    <AppText style={s.replyText} selectable>
                      {params.caption}
                    </AppText>
                  )}
                </View>
              )}
              <ListStateBoundary
                status={feed.status}
                onRetry={feed.retry}
                count={feed.items.length}
                skeletons={2}
                emptyTitle={EMPTY_FEED[segment].title}
                emptyMessage={EMPTY_FEED[segment].message}
              >
                {feed.items.map(renderPost)}
              </ListStateBoundary>
            </View>

            {feed.status === "ready" && feed.items.length > 0 && (
              <LoadMore list={feed} label="Load more" doneLabel="You’re all caught up" />
            )}
          </>
        )}
      </ShellScreen>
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
    reply: { flexDirection: "row", gap: 9, paddingVertical: 11, borderTopWidth: 1, borderTopColor: c.line },
    replyBody: { flex: 1, minWidth: 0, gap: 4 },
    replyText: { ...font(10, 400, { leading: 1.55 }) },
    notShared: { gap: 6, padding: 15, borderWidth: 1, borderColor: alpha(c.secondary, 0.38), borderRadius: 18, backgroundColor: c.surface },
    disabled: { opacity: 0.5 },
    cardNote: { paddingHorizontal: 13, paddingBottom: 12 },
    composer: {
      position: "absolute",
      left: 20,
      right: 20,
      zIndex: 4,
      minHeight: 57,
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
    composerRow: { flexDirection: "row", alignItems: "center", gap: 8 },
    composerInput: { ...font(9), flex: 1, minWidth: 0, minHeight: 40, color: c.textPrimary },
    composerSend: { width: 32, height: 32, alignItems: "center", justifyContent: "center", borderRadius: 16, backgroundColor: c.primary },
    hero: { padding: 18, overflow: "hidden", borderWidth: 1, borderColor: c.line, borderRadius: 20, backgroundColor: c.surface },
    profileName: { marginTop: 12 },
    profileNameText: { ...font(20, 650, { tracking: -0.035 }) },
    profileLocation: { marginTop: 5, flexDirection: "row", alignItems: "center", gap: 4 },
    heroActions: { position: "absolute", top: 23, right: 12, flexDirection: "row", alignItems: "center", gap: 6 },
    followButton: {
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
  });
