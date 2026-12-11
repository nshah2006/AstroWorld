import { StyleSheet } from "react-native";

import { alpha, font, type Palette, useStyles, useTheme } from "@/theme";
import { AppText, Gradient, Tap } from "@/ui/primitives";

/** Figma `.profile-avatar` (38px) and `.profile-avatar.large` (48px). */
export function ProfileAvatar({ size = 38, onPress }: { size?: number; onPress?: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const body = (
    <Gradient
      colors={[colors.primary, colors.tertiary]}
      angle={140}
      style={[s.avatar, { width: size, height: size }]}
    >
      <AppText style={[s.label, size > 40 && s.labelLarge]}>MV</AppText>
    </Gradient>
  );
  if (!onPress) return body;
  return (
    <Tap accessibilityLabel="Open profile" onPress={onPress}>
      {body}
    </Tap>
  );
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    avatar: {
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 999,
      borderWidth: 1,
      borderColor: alpha(c.primary, 0.65),
    },
    label: { ...font(11, 700, { tracking: 0.03 }), color: c.background },
    labelLarge: { fontSize: 13 },
  });
