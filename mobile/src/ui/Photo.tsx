import { Image, type ImageStyle } from "expo-image";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";

import { redPalette } from "@/theme/palette";
import { useTheme } from "@/theme";

/**
 * Remote photo that respects Red Light mode. Figma uses a CSS filter (grayscale + sepia + hue-rotate)
 * that RN can't apply, so in Red Light the photo is dimmed under a red multiply wash instead:
 * no blue or green light reaches the eye.
 */
export function Photo({
  uri,
  label,
  style,
  imageStyle,
}: {
  /** null renders an empty frame. */
  uri: string | null;
  label: string;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
}) {
  const { resolvedTheme } = useTheme();
  const red = resolvedTheme === "red";
  return (
    <View style={[styles.frame, style]}>
      <Image
        source={uri}
        accessibilityLabel={label}
        contentFit="cover"
        transition={150}
        style={[StyleSheet.absoluteFill, red && styles.redImage, imageStyle]}
      />
      {red && <View style={[StyleSheet.absoluteFill, styles.redWash]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { overflow: "hidden", backgroundColor: "transparent" },
  redImage: { opacity: 0.35 },
  redWash: { backgroundColor: redPalette.tertiary, opacity: 0.55, mixBlendMode: "multiply" },
});
