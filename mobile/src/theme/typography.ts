import type { TextStyle } from "react-native";

const families = {
  400: "Inter_400Regular",
  500: "Inter_500Medium",
  600: "Inter_600SemiBold",
  // Figma uses weight 650; Inter ships 600/700, so 650 maps to 600.
  650: "Inter_600SemiBold",
  700: "Inter_700Bold",
} as const;

/**
 * Translate a Figma CSS text declaration to RN.
 * `tracking` is CSS letter-spacing in em; `leading` is a unitless line-height multiplier.
 */
export function font(
  size: number,
  weight: keyof typeof families = 400,
  options: { tracking?: number; leading?: number } = {},
): TextStyle {
  return {
    fontFamily: families[weight],
    fontSize: size,
    ...(options.tracking !== undefined && { letterSpacing: options.tracking * size }),
    ...(options.leading !== undefined && { lineHeight: Math.round(options.leading * size) }),
  };
}
