import { useOnboarding } from "@/state/onboarding";
import { useState } from "react";
import { useAuth } from "@/state/auth";
import { type Href, useRouter } from "expo-router";
import {
  Bell,
  ChevronRight,
  FileText,
  HardDriveDownload,
  LockKeyhole,
  LogOut,
  type LucideIcon,
  Moon,
  Ruler,
  Sparkles,
  Trash2,
  UserRound,
} from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { ShellScreen } from "@/shell/ShellScreen";
import { alpha, font, type Palette, type ThemeMode, useStyles, useTheme } from "@/theme";
import { AppText, Gradient, Icon, Tap } from "@/ui/primitives";

const THEMES: { label: string; value: ThemeMode }[] = [
  { label: "Dark", value: "dark" },
  { label: "Red Light", value: "red" },
  { label: "Auto", value: "auto" },
];

type Row = { icon: LucideIcon; title: string; subtitle?: string; href?: Href };

const PREFERENCE_ROWS: Row[] = [
  { icon: Bell, title: "Notifications", subtitle: "Events, replies, market, and weather", href: "/notification-settings" },
  { icon: HardDriveDownload, title: "Offline data", subtitle: "Downloaded Starmap areas · 184 MB", href: "/downloaded-areas" },
  { icon: Ruler, title: "Units", subtitle: "Miles · Fahrenheit · 12-hour time" },
];

const ACCOUNT_ROWS: Row[] = [
  { icon: UserRound, title: "Account", subtitle: "Profile, email, and connected services" },
  { icon: FileText, title: "Terms of Service", href: "/legal/terms" },
  { icon: LockKeyhole, title: "Privacy Policy", href: "/legal/privacy" },
  { icon: Sparkles, title: "Credits", subtitle: "Star data sources and licences", href: "/legal/credits" },
  { icon: Trash2, title: "Delete account", subtitle: "Permanently remove your account and data", href: "/delete-account" },
];

function SettingsGroup({ rows }: { rows: Row[] }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const router = useRouter();
  return (
    <Gradient colors={colors.surfaceGradient} angle={145} style={[s.group, s.rowsGroup]}>
      {rows.map((row, index) => (
        <Tap
          key={row.title}
          style={[s.row, index < rows.length - 1 && s.rowDivider]}
          onPress={row.href ? () => router.navigate(row.href as Href) : undefined}
        >
          <View style={s.rowIcon}>
            <Icon icon={row.icon} size={18} color={colors.primary} />
          </View>
          <View style={s.rowText}>
            <AppText style={s.rowTitle}>{row.title}</AppText>
            {row.subtitle && (
              <AppText style={s.rowSubtitle} numberOfLines={1}>
                {row.subtitle}
              </AppText>
            )}
          </View>
          <Icon icon={ChevronRight} size={18} color={colors.textMuted} />
        </Tap>
      ))}
    </Gradient>
  );
}

export function SettingsScreen() {
  const s = useStyles(createStyles);
  const { colors, mode, setMode } = useTheme();
  const { signOut } = useAuth();
  const { resetOnboarding } = useOnboarding();

  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] =
    useState<string | null>(null);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    setSignOutError(null);

    try {
      const { error } = await signOut();

      if (error) {
        setSignOutError(error);
      } else {
        await resetOnboarding();
      }
    } catch {
      setSignOutError("Unable to sign out. Try again.");
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <ShellScreen title="Settings" contentStyle={{ paddingTop: 16 }}>
      <Gradient colors={colors.surfaceGradient} angle={145} style={s.group}>
        <View style={s.groupLabel}>
          <Icon icon={Moon} size={14} color={colors.primary} />
          <AppText style={s.groupLabelText}>THEME</AppText>
        </View>
        <View style={s.themeControl}>
          {THEMES.map((theme) => {
            const active = mode === theme.value;
            return (
              <Tap
                key={theme.value}
                style={[s.themeOption, active && s.themeOptionActive]}
                accessibilityState={{ selected: active }}
                onPress={() => setMode(theme.value)}
              >
                <AppText style={[s.themeOptionLabel, active && { color: colors.background }]}>{theme.label}</AppText>
              </Tap>
            );
          })}
        </View>
      </Gradient>

      <SettingsGroup rows={PREFERENCE_ROWS} />
      <SettingsGroup rows={ACCOUNT_ROWS} />

      <Tap
        style={s.signOut}
        onPress={handleSignOut}
        disabled={isSigningOut}
        accessibilityState={{ disabled: isSigningOut }}
      >
        <Icon icon={LogOut} size={16} color={colors.secondary} />
        <AppText style={s.signOutLabel}>
          {isSigningOut ? "Signing out..." : "Sign out"}
        </AppText>
      </Tap>

      {signOutError && (
        <AppText style={s.signOutLabel} accessibilityRole="alert">
          {signOutError}
        </AppText>
      )}
      <AppText style={s.version}>AstroWorld 1.0 · Made for clear nights</AppText>
    </ShellScreen>
  );
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    group: { marginBottom: 13, padding: 14, borderWidth: 1, borderColor: c.line, borderRadius: 20 },
    rowsGroup: { padding: 0, overflow: "hidden" },
    groupLabel: { flexDirection: "row", alignItems: "center", gap: 6 },
    groupLabelText: { ...font(8, 650, { tracking: 0.12 }), color: c.textMuted },
    themeControl: {
      marginTop: 12,
      flexDirection: "row",
      gap: 4,
      padding: 4,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 999,
      backgroundColor: alpha(c.background, 0.18),
    },
    themeOption: { flex: 1, minHeight: 42, alignItems: "center", justifyContent: "center", borderRadius: 999 },
    themeOptionActive: { backgroundColor: c.primary },
    themeOptionLabel: { ...font(9, 600), color: c.textMuted },
    row: { minHeight: 68, flexDirection: "row", alignItems: "center", gap: 11, paddingVertical: 10, paddingHorizontal: 13 },
    rowDivider: { borderBottomWidth: 1, borderBottomColor: c.line },
    rowIcon: {
      width: 38,
      height: 38,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 12,
      backgroundColor: alpha(c.primary, 0.08),
    },
    rowText: { flex: 1, minWidth: 0, gap: 4 },
    rowTitle: { ...font(10, 600) },
    rowSubtitle: { ...font(8), color: c.textMuted },
    signOut: {
      width: "100%",
      minHeight: 46,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 999,
    },
    signOutLabel: { ...font(9), color: c.secondary },
    version: { ...font(7), marginTop: 13, color: c.textMuted, textAlign: "center" },
  });
