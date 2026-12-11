import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View, type ViewStyle } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { ShellHeader } from "./ShellHeader";

/** Clearance for the floating tab bar (Figma content uses 118px bottom padding). */
export const TAB_BAR_CLEARANCE = 118;

/**
 * Screen frame for routes inside the Figma AppShell: header, utility row, and a scrolling body.
 * Omit `title` for Home (wordmark header). Pass `scroll={false}` for screens that manage their own layout.
 */
export function ShellScreen({
  title,
  children,
  scroll = true,
  contentStyle,
}: {
  title?: string;
  children: ReactNode;
  scroll?: boolean;
  contentStyle?: ViewStyle;
}) {
  return (
    <View style={styles.root}>
      <ShellHeader title={title} />
      {/* Figma `.route-stage` enter: 180ms fade. */}
      <Animated.View entering={FadeIn.duration(180)} style={styles.stage}>
        {scroll ? (
          <ScrollView
            style={styles.stage}
            contentContainerStyle={[styles.content, contentStyle]}
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        ) : (
          children
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  stage: { flex: 1 },
  content: { paddingTop: 18, paddingHorizontal: 20, paddingBottom: TAB_BAR_CLEARANCE },
});
