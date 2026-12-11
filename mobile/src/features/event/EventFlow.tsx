import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { Camera, ChevronRight, Compass, ImagePlus, MapPin, Send, Settings, Sparkles, X } from "lucide-react-native";
import { useEffect, useState } from "react";
import { StyleSheet, TextInput, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Defs, Line, Polygon, RadialGradient, Rect, Stop } from "react-native-svg";

import { useConnectivity } from "@/state/connectivity";
import { alpha, font, mix, type Palette, useStyles, useTheme } from "@/theme";
import { AppText, Gradient, Icon, Tap } from "@/ui/primitives";
import { SectionLabel, Sheet } from "@/ui/shared";

const CAPTION_LIMIT = 140;
const DEFAULT_CAPTION = "The Perseid radiant is up over Irving—clear skies and a beautiful night to watch.";
// Figma `.tree-line` clip-path, as polygon points in a 100×100 box.
const TREE_LINE = "0,72 8,59 15,69 24,42 31,66 41,51 51,70 61,36 69,64 80,46 89,67 100,53 100,100 0,100";

/** Deterministic star dots standing in for Figma's tiled radial-gradient backgrounds. */
function StarField({ tiles, opacity }: { tiles: { x: number; y: number; w: number; h: number; r: number }[]; opacity: number }) {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const dots = tiles.flatMap((tile, index) => {
    const points: { cx: number; cy: number; r: number; key: string }[] = [];
    for (let x = 0; x < width; x += tile.w) {
      for (let y = 0; y < height; y += tile.h) points.push({ cx: x + tile.x * tile.w, cy: y + tile.y * tile.h, r: tile.r, key: `${index}-${x}-${y}` });
    }
    return points;
  });
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      {dots.map((dot) => (
        <Circle key={dot.key} cx={dot.cx} cy={dot.cy} r={dot.r} fill={colors.textPrimary} opacity={opacity} />
      ))}
    </Svg>
  );
}

function LockScreen({ onOpen, onSettings }: { onOpen: () => void; onSettings: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const now = new Date();
  const time = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(now);
  const date = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" }).format(now);

  return (
    <View style={s.fill}>
      <Gradient colors={[mix(colors.tertiary, colors.background, 0.14), colors.background]} locations={[0, 0.62]} angle={165} style={StyleSheet.absoluteFill} />
      <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <RadialGradient id="lockSecondary" cx={0.72} cy={0.26} r={0.27} gradientUnits="objectBoundingBox">
            <Stop offset="0" stopColor={colors.secondary} stopOpacity={0.24} />
            <Stop offset="1" stopColor={colors.secondary} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="lockPrimary" cx={0.18} cy={0.66} r={0.3} gradientUnits="objectBoundingBox">
            <Stop offset="0" stopColor={colors.primary} stopOpacity={0.16} />
            <Stop offset="1" stopColor={colors.primary} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#lockSecondary)" />
        <Rect width={width} height={height} fill="url(#lockPrimary)" />
      </Svg>
      <StarField
        opacity={0.58}
        tiles={[
          { x: 0.12, y: 0.16, w: 93, h: 111, r: 0.8 },
          { x: 0.78, y: 0.25, w: 137, h: 151, r: 0.6 },
          { x: 0.44, y: 0.55, w: 163, h: 127, r: 0.7 },
          { x: 0.86, y: 0.72, w: 181, h: 169, r: 0.7 },
        ]}
      />

      <View style={[s.lockTime, { paddingTop: Math.max(62, insets.top + 20) }]}>
        <AppText style={s.lockClock}>{time}</AppText>
        <AppText style={s.lockDate}>{date}</AppText>
      </View>

      <Animated.View entering={FadeInUp.duration(480)}>
        <Tap style={s.push} accessibilityLabel="Perseids peak tonight. Radiant rises at 10:40 PM in the northeast." onPress={onOpen}>
          <Gradient colors={[colors.primary, colors.secondary]} angle={145} style={s.pushIcon}>
            <Icon icon={Sparkles} size={18} color={colors.background} />
          </Gradient>
          <View style={s.pushCopy}>
            <View style={s.pushMeta}>
              <AppText style={s.pushMetaText}>ASTROWORLD</AppText>
              <AppText style={s.pushMetaText}>now</AppText>
            </View>
            <AppText style={s.pushTitle}>Perseids peak tonight</AppText>
            <AppText style={s.pushBody}>Radiant rises at 10:40 PM in the northeast.</AppText>
          </View>
          <View style={s.pushChevron}>
            <Icon icon={ChevronRight} size={17} color={colors.textMuted} />
          </View>
        </Tap>
      </Animated.View>

      <View style={s.hint}>
        <View style={s.hintLine} />
        <AppText style={s.hintText}>Tap the notification to find the radiant</AppText>
        <View style={s.hintLine} />
      </View>

      <Tap style={[s.lockSettings, { bottom: 49 + insets.bottom / 2 }]} onPress={onSettings}>
        <Icon icon={Settings} size={15} color={colors.textMuted} />
        <AppText style={s.lockSettingsLabel}>Notification settings</AppText>
      </Tap>
    </View>
  );
}

function RadiantPulse({ delay }: { delay: number }) {
  const s = useStyles(createStyles);
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withDelay(delay, withRepeat(withTiming(1, { duration: 2000, easing: Easing.out(Easing.quad) }), -1, false));
  }, [delay, progress]);
  const style = useAnimatedStyle(() => ({
    opacity: 0.7 * (1 - progress.value),
    transform: [{ scale: 0.8 + progress.value * 0.9 }],
  }));
  return <Animated.View style={[s.pulse, style]} />;
}

function QuickShareOverlay({ visible, onClose, onPost }: { visible: boolean; onClose: () => void; onPost: (caption: string) => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const [photoName, setPhotoName] = useState("");
  const [caption, setCaption] = useState(DEFAULT_CAPTION);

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
      <View style={s.shareHeading}>
        <View>
          <SectionLabel>PERSEIDS 2026</SectionLabel>
          <AppText style={s.shareTitle}>Quick Share</AppText>
        </View>
        <Tap style={s.shareClose} accessibilityLabel="Close Quick Share" onPress={onClose}>
          <Icon icon={X} size={18} color={colors.textMuted} />
        </Tap>
      </View>
      <Tap style={s.photoPicker} accessibilityLabel="Choose from camera roll" onPress={pickPhoto}>
        <Icon icon={photoName ? ImagePlus : Camera} size={21} color={colors.primary} />
        <View style={s.photoPickerText}>
          <AppText style={s.photoPickerTitle} numberOfLines={1}>
            {photoName || "Choose from camera roll"}
          </AppText>
          <AppText style={s.tiny}>{photoName ? "Ready to share" : "Add your view of the sky"}</AppText>
        </View>
      </Tap>
      <View style={s.captionField}>
        <AppText style={s.small}>Caption</AppText>
        <TextInput
          value={caption}
          onChangeText={setCaption}
          maxLength={CAPTION_LIMIT}
          accessibilityLabel="Caption"
          style={s.captionInput}
        />
        <AppText style={[s.tiny, s.captionCount]}>
          {caption.length}/{CAPTION_LIMIT}
        </AppText>
      </View>
      <Tap style={s.postButton} onPress={() => onPost(caption)}>
        <Icon icon={Send} size={15} color={colors.background} />
        <AppText style={s.postLabel}>Post to Community</AppText>
      </Tap>
    </Sheet>
  );
}

function EventAR({ onClose, onPost }: { onClose: () => void; onPost: (caption: string) => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [shareOpen, setShareOpen] = useState(false);
  const top = Math.max(24, insets.top);
  const gridLines = Array.from({ length: Math.ceil(Math.max(width, height) / 65) + 1 }, (_, index) => index * 65);

  return (
    <View style={s.fill}>
      {/* Stand-in for the live camera feed: sky gradient, stars, horizon glow, and tree silhouettes. */}
      <Gradient colors={[mix(colors.tertiary, colors.background, 0.16), colors.background]} locations={[0, 0.72]} style={StyleSheet.absoluteFill} />
      <StarField
        opacity={0.62}
        tiles={[
          { x: 0.18, y: 0.18, w: 97, h: 113, r: 1 },
          { x: 0.72, y: 0.27, w: 137, h: 157, r: 0.8 },
          { x: 0.43, y: 0.48, w: 179, h: 149, r: 0.9 },
        ]}
      />
      <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <RadialGradient id="horizon">
            <Stop offset="0" stopColor={colors.secondary} stopOpacity={0.14} />
            <Stop offset="1" stopColor={colors.secondary} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x={-10} y={height - 45 - 180} width={width + 20} height={180} fill="url(#horizon)" />
        {gridLines.map((p) => (
          <Line key={`v${p}`} x1={p} y1={height * 0.1} x2={p} y2={height * 0.85} stroke={colors.textMuted} strokeOpacity={0.08} />
        ))}
        {gridLines.map((p) =>
          p > height * 0.1 && p < height * 0.85 ? <Line key={`h${p}`} x1={0} y1={p} x2={width} y2={p} stroke={colors.textMuted} strokeOpacity={0.08} /> : null,
        )}
      </Svg>
      <Svg width={width * 1.2} height={170} viewBox="0 0 100 100" preserveAspectRatio="none" style={[s.treeLine, { left: -width * 0.1, bottom: 22, opacity: 0.5, transform: [{ scaleX: -1 }] }]}>
        <Polygon points={TREE_LINE} fill={colors.surface} />
      </Svg>
      <Svg width={width * 1.2} height={170} viewBox="0 0 100 100" preserveAspectRatio="none" style={[s.treeLine, { left: -width * 0.1, bottom: -2 }]}>
        <Polygon points={TREE_LINE} fill={colors.background} />
      </Svg>

      <Tap style={[s.arClose, { top }]} accessibilityLabel="Close AR view" onPress={onClose}>
        <Icon icon={X} size={20} />
      </Tap>
      <View style={[s.arChip, { top: top + 4 }]}>
        <Icon icon={Camera} size={13} color={colors.primary} />
        <AppText style={s.arChipText}>AR MODE</AppText>
      </View>
      <Tap style={[s.quickShare, { top: top + 1 }]} onPress={() => setShareOpen(true)}>
        <Icon icon={Camera} size={17} color={colors.background} />
        <AppText style={s.quickShareLabel}>Quick Share</AppText>
      </Tap>

      {[
        { name: "VEGA", mag: "0.0 mag", style: { top: 174, left: 58 }, planet: false },
        { name: "JUPITER", mag: "−2.4 mag", style: { top: 242, right: 40 }, planet: true },
        { name: "CAPELLA", mag: "0.1 mag", style: { top: 388, left: 75 }, planet: false },
      ].map((object) => (
        <View key={object.name} style={[s.arObject, object.style]}>
          <View style={[s.arDot, object.planet && s.arDotPlanet]} />
          <AppText style={s.arName}>{object.name}</AppText>
          <AppText style={s.arMag}>{object.mag}</AppText>
        </View>
      ))}

      <View style={[s.radiant, { top: height * 0.41 - 28, left: width * 0.56 - 60 }]}>
        <View style={s.radiantCoreWrap}>
          <RadiantPulse delay={0} />
          <RadiantPulse delay={1000} />
          <View style={s.radiantCore}>
            <Icon icon={Sparkles} size={20} color={colors.background} />
          </View>
        </View>
        <AppText style={s.radiantName}>PERSEID RADIANT</AppText>
        <AppText style={s.radiantHint}>Rising · Best after 11:20 PM</AppText>
      </View>

      <View style={[s.readout, { bottom: 125 + insets.bottom / 2 }]}>
        <View style={s.readoutCell}>
          <AppText style={s.readoutLabel}>ALTITUDE</AppText>
          <AppText style={s.readoutValue}>34°</AppText>
        </View>
        <View style={[s.readoutCell, s.compass]}>
          <Icon icon={Compass} size={17} color={colors.primary} />
          <AppText style={s.readoutLabel}>NE</AppText>
          <AppText style={s.readoutValue}>46°</AppText>
        </View>
        <View style={s.readoutCell}>
          <AppText style={s.readoutLabel}>AZIMUTH</AppText>
          <AppText style={s.readoutValue}>046°</AppText>
        </View>
      </View>

      <View style={[s.arLocation, { bottom: 91 + insets.bottom / 2 }]}>
        <Icon icon={MapPin} size={12} color={colors.textMuted} />
        <AppText style={s.tiny}>Irving, TX · Live orientation</AppText>
      </View>

      <QuickShareOverlay visible={shareOpen} onClose={() => setShareOpen(false)} onPost={onPost} />
    </View>
  );
}

export function EventFlow() {
  const router = useRouter();
  const { colors } = useTheme();
  const { isOnline, queueItem } = useConnectivity();
  const [step, setStep] = useState<"notification" | "ar">("notification");

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {step === "notification" ? (
        <LockScreen onOpen={() => setStep("ar")} onSettings={() => router.replace("/notification-settings")} />
      ) : (
        <EventAR
          onClose={() => router.replace("/starmap")}
          onPost={(caption) => {
            if (!isOnline) queueItem();
            router.replace({ pathname: "/community", params: { eventPost: "1", caption } });
          }}
        />
      )}
    </View>
  );
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    fill: { flex: 1, overflow: "hidden" },
    small: { ...font(8), color: c.textMuted },
    tiny: { ...font(7), color: c.textMuted },
    lockTime: { alignItems: "center" },
    lockClock: { ...font(66, 400, { tracking: -0.06, leading: 1.05 }) },
    lockDate: { ...font(13), marginTop: 7 },
    push: {
      minHeight: 116,
      marginTop: 64,
      marginHorizontal: 14,
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 10,
      paddingVertical: 13,
      paddingLeft: 13,
      paddingRight: 31,
      borderWidth: 1,
      borderColor: alpha(c.textPrimary, 0.15),
      borderRadius: 22,
      backgroundColor: alpha(c.surface, 0.7),
      shadowColor: c.black,
      shadowOpacity: 0.34,
      shadowRadius: 21,
      shadowOffset: { width: 0, height: 18 },
    },
    pushIcon: { width: 36, height: 36, alignItems: "center", justifyContent: "center", borderRadius: 11 },
    pushCopy: { flex: 1, minWidth: 0, gap: 5 },
    pushMeta: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    pushMetaText: { ...font(7, 600, { tracking: 0.07 }), color: c.textMuted },
    pushTitle: { ...font(11, 650) },
    pushBody: { ...font(10, 400, { leading: 1.45 }), color: c.textMuted },
    pushChevron: { position: "absolute", right: 10, top: 0, bottom: 0, justifyContent: "center" },
    hint: { marginTop: 19, marginHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 8 },
    hintLine: { flex: 1, height: 1, backgroundColor: alpha(c.textMuted, 0.18) },
    hintText: { ...font(8), color: c.textMuted, textAlign: "center" },
    lockSettings: {
      position: "absolute",
      alignSelf: "center",
      minHeight: 44,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 11,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 999,
      backgroundColor: alpha(c.surface, 0.45),
    },
    lockSettingsLabel: { ...font(8), color: c.textMuted },
    treeLine: { position: "absolute" },
    arClose: {
      position: "absolute",
      zIndex: 3,
      left: 18,
      width: 44,
      height: 44,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 22,
      backgroundColor: alpha(c.surface, 0.7),
    },
    arChip: {
      position: "absolute",
      zIndex: 2,
      alignSelf: "center",
      minHeight: 31,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 10,
      borderWidth: 1,
      borderColor: alpha(c.primary, 0.35),
      borderRadius: 999,
      backgroundColor: alpha(c.surface, 0.65),
    },
    arChipText: { ...font(8, 650, { tracking: 0.08 }), color: c.primary },
    quickShare: {
      position: "absolute",
      zIndex: 3,
      right: 17,
      minHeight: 44,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 12,
      borderRadius: 999,
      backgroundColor: c.primary,
    },
    quickShareLabel: { ...font(8, 650), color: c.background },
    arObject: { position: "absolute", zIndex: 2, alignItems: "center" },
    arDot: {
      width: 6,
      height: 6,
      marginBottom: 6,
      borderRadius: 5,
      backgroundColor: c.textPrimary,
      shadowColor: c.textPrimary,
      shadowOpacity: 1,
      shadowRadius: 5,
    },
    arDotPlanet: { width: 10, height: 10, backgroundColor: c.tertiary, shadowColor: c.tertiary },
    arName: { ...font(7, 700, { tracking: 0.1 }) },
    arMag: { ...font(6), marginTop: 2, color: c.textMuted },
    radiant: { position: "absolute", zIndex: 2, width: 120, alignItems: "center" },
    radiantCoreWrap: { width: 56, height: 56, alignItems: "center", justifyContent: "center" },
    pulse: { position: "absolute", width: 70, height: 70, borderWidth: 1, borderColor: c.secondary, borderRadius: 35 },
    radiantCore: {
      width: 56,
      height: 56,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 28,
      backgroundColor: c.secondary,
      shadowColor: c.secondary,
      shadowOpacity: 0.55,
      shadowRadius: 13,
    },
    radiantName: { ...font(9, 700, { tracking: 0.1 }), marginTop: 13, color: c.secondary },
    radiantHint: { ...font(7), marginTop: 4, color: c.textMuted },
    readout: {
      position: "absolute",
      zIndex: 2,
      left: 18,
      right: 18,
      flexDirection: "row",
      paddingVertical: 12,
      paddingHorizontal: 5,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 18,
      backgroundColor: alpha(c.surface, 0.66),
    },
    readoutCell: { flex: 1, alignItems: "center", gap: 4 },
    compass: { flex: 1.15, borderLeftWidth: 1, borderRightWidth: 1, borderColor: c.line },
    readoutLabel: { ...font(6, 400, { tracking: 0.09 }), color: c.textMuted },
    readoutValue: { ...font(14, 600) },
    arLocation: { position: "absolute", zIndex: 2, alignSelf: "center", flexDirection: "row", alignItems: "center", gap: 5 },
    shareHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    shareTitle: { ...font(22, 650), marginTop: 4 },
    shareClose: { width: 36, height: 36, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: c.line, borderRadius: 18 },
    photoPicker: {
      minHeight: 72,
      marginTop: 16,
      flexDirection: "row",
      alignItems: "center",
      gap: 11,
      padding: 11,
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: alpha(c.primary, 0.38),
      borderRadius: 15,
      backgroundColor: alpha(c.primary, 0.05),
    },
    photoPickerText: { flex: 1, gap: 4 },
    photoPickerTitle: { ...font(9, 700) },
    captionField: { marginTop: 12, gap: 6 },
    captionInput: {
      ...font(9),
      minHeight: 44,
      paddingLeft: 10,
      paddingRight: 44,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 13,
      color: c.textPrimary,
      backgroundColor: alpha(c.background, 0.18),
    },
    captionCount: { position: "absolute", right: 9, bottom: 15 },
    postButton: {
      minHeight: 45,
      marginTop: 12,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
      borderRadius: 999,
      backgroundColor: c.primary,
    },
    postLabel: { ...font(10, 650), color: c.background },
  });
