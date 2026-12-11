import { useEffect } from "react";
import { Pressable, StyleSheet } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { alpha, type Palette, useStyles } from "@/theme";

/**
 * Figma `.settings-toggle` / `.form-toggle` (40×23) and the compact `.layer-switch` (`size="small"`, 29×17).
 */
export function Toggle({
  value,
  onChange,
  label,
  size = "regular",
}: {
  value: boolean;
  onChange: (next: boolean) => void;
  label: string;
  size?: "regular" | "small";
}) {
  const s = useStyles(createStyles);
  const travel = size === "small" ? 12 : 17;
  const offset = useSharedValue(value ? travel : 0);

  useEffect(() => {
    offset.value = withTiming(value ? travel : 0, { duration: 160 });
  }, [offset, travel, value]);

  const knobStyle = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      hitSlop={12}
      onPress={() => onChange(!value)}
      style={[s.track, size === "small" && s.trackSmall, value && s.trackOn]}
    >
      <Animated.View style={[s.knob, size === "small" && s.knobSmall, value && s.knobOn, knobStyle]} />
    </Pressable>
  );
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    track: { width: 40, height: 23, padding: 3, borderRadius: 999, backgroundColor: alpha(c.textMuted, 0.22) },
    trackSmall: { width: 29, height: 17, padding: 2 },
    trackOn: { backgroundColor: alpha(c.primary, 0.25) },
    knob: { width: 17, height: 17, borderRadius: 9, backgroundColor: c.textMuted },
    knobSmall: { width: 13, height: 13 },
    knobOn: { backgroundColor: c.primary },
  });
