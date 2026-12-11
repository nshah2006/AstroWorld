import { StyleSheet, useWindowDimensions, View } from "react-native";
import Svg, { Circle, Defs, RadialGradient, Rect, Stop } from "react-native-svg";

import { useTheme } from "@/theme";

// Deterministic star field standing in for Figma's tiled `.sky-glow` radial dots.
const STAR_TILES = [
  { x: 0.12, y: 0.13, w: 83, h: 101, r: 0.7 },
  { x: 0.74, y: 0.28, w: 121, h: 137, r: 0.6 },
  { x: 0.28, y: 0.58, w: 147, h: 127, r: 0.6 },
  { x: 0.88, y: 0.66, w: 169, h: 151, r: 0.7 },
];

type Glow = { tone: "primary" | "secondary" | "tertiary"; x: number; y: number; radius: number; opacity: number };

/** Figma `.app-frame` glows. */
const SHELL_GLOWS: Glow[] = [
  { tone: "tertiary", x: 0.82, y: 0.17, radius: 0.24, opacity: 0.15 },
  { tone: "secondary", x: 0.14, y: 0.44, radius: 0.26, opacity: 0.11 },
];

/** Figma `.onboarding-value` / `.onboarding-step` glows. */
export const ONBOARDING_GLOWS: Glow[] = [
  { tone: "secondary", x: 0.85, y: 0.18, radius: 0.27, opacity: 0.12 },
  { tone: "primary", x: 0.1, y: 0.61, radius: 0.28, opacity: 0.09 },
];

/** Background radial glows plus the `.sky-glow` star field. */
export function SkyBackground({ glows = SHELL_GLOWS }: { glows?: Glow[] }) {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();

  const stars = STAR_TILES.flatMap((tile, tileIndex) => {
    const points: { cx: number; cy: number; r: number; key: string }[] = [];
    for (let x = 0; x < width; x += tile.w) {
      for (let y = 0; y < height; y += tile.h) {
        points.push({ cx: x + tile.x * tile.w, cy: y + tile.y * tile.h, r: tile.r, key: `${tileIndex}-${x}-${y}` });
      }
    }
    return points;
  });

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]}>
      <Svg width={width} height={height}>
        <Defs>
          {glows.map((glow, index) => (
            <RadialGradient
              key={index}
              id={`glow${index}`}
              cx={glow.x}
              cy={glow.y}
              r={glow.radius}
              fx={glow.x}
              fy={glow.y}
              gradientUnits="objectBoundingBox"
            >
              <Stop offset="0" stopColor={colors[glow.tone]} stopOpacity={glow.opacity} />
              <Stop offset="1" stopColor={colors[glow.tone]} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        {glows.map((_, index) => (
          <Rect key={index} width={width} height={height} fill={`url(#glow${index})`} />
        ))}
        {stars.map((star) => (
          <Circle key={star.key} cx={star.cx} cy={star.cy} r={star.r} fill={colors.textPrimary} opacity={0.42} />
        ))}
      </Svg>
    </View>
  );
}
