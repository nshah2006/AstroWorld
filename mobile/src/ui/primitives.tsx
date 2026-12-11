import { LinearGradient } from "expo-linear-gradient";
import type { LucideIcon } from "lucide-react-native";
import type { ReactNode } from "react";
import {
  Pressable,
  type PressableProps,
  type StyleProp,
  Text,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";

import { font, useTheme } from "@/theme";

/** Text with the app defaults (Inter, primary text color). */
export function AppText({ style, ...props }: TextProps) {
  const { colors } = useTheme();
  return <Text {...props} style={[font(14), { color: colors.textPrimary }, style]} />;
}

/** Lucide icon tinted from the palette; defaults to Figma's 1.8 stroke when not given. */
export function Icon({
  icon: IconComponent,
  size = 18,
  color,
  strokeWidth = 2,
  fill,
}: {
  icon: LucideIcon;
  size?: number;
  color?: string;
  strokeWidth?: number;
  fill?: string;
}) {
  const { colors } = useTheme();
  return <IconComponent size={size} color={color ?? colors.textPrimary} strokeWidth={strokeWidth} fill={fill ?? "none"} />;
}

/** CSS `linear-gradient(<deg>deg, ...)` → expo-linear-gradient start/end points. */
export function cssAngle(deg: number) {
  const rad = (deg * Math.PI) / 180;
  const dx = Math.sin(rad) / 2;
  const dy = -Math.cos(rad) / 2;
  return { start: { x: 0.5 - dx, y: 0.5 - dy }, end: { x: 0.5 + dx, y: 0.5 + dy } };
}

export function Gradient({
  colors,
  angle = 180,
  locations,
  style,
  children,
}: {
  colors: readonly [string, string, ...string[]];
  angle?: number;
  locations?: readonly [number, number, ...number[]];
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}) {
  return (
    <LinearGradient colors={colors} locations={locations} {...cssAngle(angle)} style={style}>
      {children}
    </LinearGradient>
  );
}

/** Button with a subtle press state; enforces a 44pt hit area without changing the visual size. */
export function Tap({
  style,
  children,
  hitSlop = 6,
  ...props
}: Omit<PressableProps, "style"> & { style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={hitSlop}
      style={({ pressed }) => [style, pressed && !props.disabled && { opacity: 0.72 }]}
      {...props}
    >
      {children}
    </Pressable>
  );
}

export type TextStyleProp = StyleProp<TextStyle>;
