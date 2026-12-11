import { useRouter } from "expo-router";
import { CloudOff, MessageCircle, Radio } from "lucide-react-native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useConnectivity } from "@/state/connectivity";
import { alpha, font, type Palette, type ThemeMode, useStyles, useTheme } from "@/theme";
import { AppText, Gradient, Icon, Tap } from "@/ui/primitives";
import { ProfileAvatar } from "./ProfileAvatar";
import { ProfileSheet } from "./ProfileSheet";

const THEME_OPTIONS: { label: string; value: ThemeMode }[] = [
  { label: "Dark", value: "dark" },
  { label: "Red Light", value: "red" },
  { label: "Auto", value: "auto" },
];

export function ThemeToggle() {
  const s = useStyles(createStyles);
  const { mode, setMode } = useTheme();
  return (
    <View style={s.themeToggle} accessibilityLabel="Color theme">
      {THEME_OPTIONS.map((option) => {
        const active = mode === option.value;
        return (
          <Tap
            key={option.value}
            style={[s.themeOption, active && s.themeOptionActive]}
            accessibilityState={{ selected: active }}
            accessibilityHint={option.value === "auto" ? "Uses Red Light from 8 PM to 5 AM" : undefined}
            onPress={() => setMode(option.value)}
          >
            <AppText style={[s.themeOptionLabel, active && s.themeOptionLabelActive]}>{option.label}</AppText>
          </Tap>
        );
      })}
    </View>
  );
}

/** Figma `.app-header` + `.utility-row` + `.offline-banner`. `overlay` is the Starmap variant. */
export function ShellHeader({ title, overlay = false }: { title?: string; overlay?: boolean }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isOnline, queuedItems } = useConnectivity();
  const [profileOpen, setProfileOpen] = useState(false);
  const isHome = !title;

  const content = (
    <>
      <View style={[s.header, { paddingTop: Math.max(24, insets.top) }]}>
        <View>
          <AppText style={[s.kicker, isHome && s.wordmark]}>ASTROWORLD</AppText>
          {!isHome && <AppText style={s.screenTitle}>{title}</AppText>}
        </View>
        <View style={s.headerActions}>
          <Tap style={s.iconButton} accessibilityLabel="Messages" onPress={() => router.navigate("/messages")}>
            <Icon icon={MessageCircle} size={20} strokeWidth={1.8} />
            <View style={s.notificationDot} />
          </Tap>
          <ProfileAvatar onPress={() => setProfileOpen(true)} />
        </View>
      </View>

      <View style={s.utilityRow}>
        <ThemeToggle />
        {!isOnline && (
          <View style={s.offlineChip} accessibilityRole="text" accessibilityLabel="Offline">
            <Icon icon={Radio} size={12} color={colors.secondary} />
            <AppText style={s.offlineChipLabel}>Offline</AppText>
          </View>
        )}
      </View>

      {!isOnline && (
        <View style={s.offlineBanner}>
          <Icon icon={CloudOff} size={14} color={colors.secondary} />
          <View style={s.offlineBannerText}>
            <AppText style={s.offlineBannerTitle}>Offline mode</AppText>
            <AppText style={s.offlineBannerCopy}>Cached skies and saved content are available.</AppText>
          </View>
          {queuedItems > 0 && <AppText style={s.offlineBannerCount}>{queuedItems} will sync</AppText>}
        </View>
      )}
      <ProfileSheet visible={profileOpen} onClose={() => setProfileOpen(false)} />
    </>
  );

  if (!overlay) return <View style={s.container}>{content}</View>;
  return (
    <Gradient
      colors={[alpha(colors.background, 0.84), alpha(colors.background, 0)]}
      style={s.overlay}
      angle={180}
    >
      {content}
    </Gradient>
  );
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    container: { zIndex: 2 },
    overlay: { position: "absolute", zIndex: 8, top: 0, left: 0, right: 0, paddingBottom: 8 },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 20,
      paddingBottom: 12,
    },
    kicker: { ...font(10, 600, { tracking: 0.17, leading: 1.2 }), color: c.primary },
    wordmark: { ...font(18, 700, { tracking: 0.11, leading: 1 }), color: c.textPrimary },
    screenTitle: { ...font(24, 650, { tracking: -0.035, leading: 1.12 }), marginTop: 4, maxWidth: 220 },
    headerActions: { flexDirection: "row", alignItems: "center", gap: 9 },
    iconButton: {
      width: 38,
      height: 38,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 19,
      backgroundColor: alpha(c.surface, 0.82),
    },
    notificationDot: {
      position: "absolute",
      top: 7,
      right: 7,
      width: 5,
      height: 5,
      borderWidth: 1,
      borderColor: c.background,
      borderRadius: 3,
      backgroundColor: c.secondary,
    },
    utilityRow: {
      minHeight: 40,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
      paddingHorizontal: 20,
    },
    themeToggle: {
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
      padding: 3,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 999,
      backgroundColor: alpha(c.surface, 0.55),
    },
    themeOption: { minHeight: 28, justifyContent: "center", paddingHorizontal: 10, borderRadius: 999 },
    themeOptionActive: { backgroundColor: c.primary },
    themeOptionLabel: { ...font(10, 600), color: c.textMuted },
    themeOptionLabelActive: { color: c.background },
    offlineChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingVertical: 6,
      paddingHorizontal: 9,
      borderWidth: 1,
      borderColor: alpha(c.secondary, 0.45),
      borderRadius: 999,
      backgroundColor: alpha(c.secondary, 0.08),
    },
    offlineChipLabel: { ...font(10, 600), color: c.secondary },
    offlineBanner: {
      minHeight: 42,
      marginTop: 4,
      marginHorizontal: 20,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingVertical: 7,
      paddingHorizontal: 10,
      borderWidth: 1,
      borderColor: alpha(c.secondary, 0.35),
      borderRadius: 14,
      backgroundColor: alpha(c.surface, 0.96),
      shadowColor: c.black,
      shadowOpacity: 0.24,
      shadowRadius: 11,
      shadowOffset: { width: 0, height: 9 },
    },
    offlineBannerText: { flex: 1, gap: 2 },
    offlineBannerTitle: { ...font(9, 650), color: c.secondary },
    offlineBannerCopy: { ...font(8), color: c.textMuted },
    offlineBannerCount: {
      ...font(7, 650),
      paddingVertical: 4,
      paddingHorizontal: 6,
      borderRadius: 999,
      overflow: "hidden",
      color: c.background,
      backgroundColor: c.secondary,
    },
  });
