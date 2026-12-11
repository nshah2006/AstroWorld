import { AlertTriangle, Inbox, RefreshCw } from "lucide-react-native";
import { type ReactNode, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { alpha, font, type Palette, useStyles, useTheme } from "@/theme";
import { AppText, Icon, Tap } from "./primitives";

type ListStateBoundaryProps = {
  children: ReactNode;
  count: number;
  emptyTitle?: string;
  emptyMessage?: string;
  skeletons?: number;
  /** Forces a state for design review, like Figma's `?listState=` query param. */
  forcedState?: "loading" | "error";
};

const LOAD_DELAY_MS = 360;

export function ListStateBoundary({
  children,
  count,
  emptyTitle = "Nothing here yet",
  emptyMessage = "New items will appear here when they’re available.",
  skeletons = 3,
  forcedState,
}: ListStateBoundaryProps) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const [loading, setLoading] = useState(forcedState !== "error");
  const [error, setError] = useState(forcedState === "error");

  useEffect(() => {
    if (forcedState === "loading" || !loading) return;
    const timeout = setTimeout(() => setLoading(false), LOAD_DELAY_MS);
    return () => clearTimeout(timeout);
  }, [forcedState, loading]);

  if (loading) {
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

  if (error) {
    return (
      <View style={s.feedback} accessibilityRole="alert">
        <Icon icon={AlertTriangle} size={23} color={colors.secondary} />
        <AppText style={s.feedbackTitle}>Couldn’t refresh this list</AppText>
        <AppText style={s.feedbackCopy}>
          Your saved items are still available. Check your connection and try again.
        </AppText>
        <Tap
          style={s.retry}
          onPress={() => {
            setError(false);
            setLoading(true);
          }}
        >
          <Icon icon={RefreshCw} size={14} color={colors.background} />
          <AppText style={s.retryLabel}>Try again</AppText>
        </Tap>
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
