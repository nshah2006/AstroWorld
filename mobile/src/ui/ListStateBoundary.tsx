import { AlertTriangle, Inbox, RefreshCw, WifiOff } from "lucide-react-native";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import type { ListStatus } from "@/data";
import { alpha, font, type Palette, useStyles, useTheme } from "@/theme";
import { AppText, Icon, Tap } from "./primitives";

type ListStateBoundaryProps = {
  children: ReactNode;
  count: number;
  emptyTitle?: string;
  emptyMessage?: string;
  skeletons?: number;
  /** Omit for lists that are always available on the device. */
  status?: ListStatus;
  onRetry?: () => void;
};

export function ListStateBoundary({
  children,
  count,
  emptyTitle = "Nothing here yet",
  emptyMessage = "New items will appear here when they’re available.",
  skeletons = 3,
  status = "ready",
  onRetry,
}: ListStateBoundaryProps) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();

  if (status === "loading") {
    return (
      <View style={s.skeletons} accessibilityLabel="Loading">
        {Array.from({ length: skeletons }).map((_, index) => (
          <View style={s.skeleton} key={index}>
            <View style={[s.bar, s.thumb]} />
            <View style={s.lines}>
              <View style={[s.bar, s.line]} />
              <View style={[s.bar, s.line, { width: "70%" }]} />
              <View style={[s.bar, s.line, { width: "45%" }]} />
            </View>
          </View>
        ))}
      </View>
    );
  }

  if (status === "offline") {
    return (
      <View style={s.feedback} accessibilityRole="alert">
        <Icon icon={WifiOff} size={23} color={colors.secondary} />
        <AppText style={s.feedbackTitle}>You’re offline</AppText>
        <AppText style={s.feedbackCopy}>This needs a connection. It will load when you’re back online.</AppText>
      </View>
    );
  }

  if (status === "error") {
    return (
      <View style={s.feedback} accessibilityRole="alert">
        <Icon icon={AlertTriangle} size={23} color={colors.secondary} />
        <AppText style={s.feedbackTitle}>Couldn’t refresh this list</AppText>
        <AppText style={s.feedbackCopy}>
          Check your connection and try again.
        </AppText>
        {onRetry && (
          <Tap style={s.retry} onPress={onRetry}>
            <Icon icon={RefreshCw} size={14} color={colors.background} />
            <AppText style={s.retryLabel}>Try again</AppText>
          </Tap>
        )}
      </View>
    );
  }

  if (!count) {
    return (
      <View style={s.feedback}>
        <Icon icon={Inbox} size={23} color={colors.primary} />
        <AppText style={s.feedbackTitle}>{emptyTitle}</AppText>
        <AppText style={s.feedbackCopy}>{emptyMessage}</AppText>
      </View>
    );
  }

  return <>{children}</>;
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    skeletons: { gap: 12 },
    skeleton: {
      minHeight: 96,
      flexDirection: "row",
      gap: 12,
      padding: 12,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 18,
      backgroundColor: alpha(c.surface, 0.7),
    },
    bar: { borderRadius: 10, backgroundColor: alpha(c.textMuted, 0.1) },
    thumb: { width: 72 },
    lines: { flex: 1, justifyContent: "center", gap: 9 },
    line: { height: 9 },
    feedback: {
      minHeight: 190,
      alignItems: "center",
      justifyContent: "center",
      padding: 24,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 20,
      backgroundColor: alpha(c.surface, 0.62),
    },
    feedbackTitle: { ...font(11, 650), marginTop: 10, color: c.textPrimary },
    feedbackCopy: { ...font(8, 400, { leading: 1.55 }), maxWidth: 245, marginTop: 6, color: c.textMuted, textAlign: "center" },
    retry: {
      marginTop: 13,
      minHeight: 44,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 14,
      borderWidth: 1,
      borderColor: c.primary,
      borderRadius: 999,
      backgroundColor: c.primary,
    },
    retryLabel: { ...font(9, 650), color: c.background },
  });
