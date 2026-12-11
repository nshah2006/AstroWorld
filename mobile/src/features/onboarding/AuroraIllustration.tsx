import { useWindowDimensions } from "react-native";
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from "react-native-svg";

import { useTheme } from "@/theme";

export type SlideVariant = "sky" | "plan" | "community";

const STAR_XS = [34, 61, 92, 128, 167, 211, 248, 286, 312];

/** Port of Figma's inline SVG onboarding art (viewBox 340×330). */
export function AuroraIllustration({ variant }: { variant: SlideVariant }) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const artWidth = width - 44;
  const artHeight = Math.min(330, (artWidth * 330) / 340);

  return (
    <Svg width={artWidth} height={artHeight} viewBox="0 0 340 330" accessibilityLabel={`${variant} astronomy illustration`}>
      <Defs>
        <LinearGradient id="aurora" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={colors.primary} stopOpacity={0.85} />
          <Stop offset="0.55" stopColor={colors.tertiary} stopOpacity={0.55} />
          <Stop offset="1" stopColor={colors.secondary} stopOpacity={0.82} />
        </LinearGradient>
        <RadialGradient id="glow">
          <Stop offset="0" stopColor={colors.secondary} stopOpacity={0.42} />
          <Stop offset="1" stopColor={colors.secondary} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={340} height={330} rx={28} fill={colors.surface} fillOpacity={0.42} />
      <Circle cx={175} cy={158} r={128} fill="url(#glow)" />
      {/* SVG blur filters are unsupported in RN; a wider, fainter stroke approximates the soft aurora band. */}
      <Path
        d="M-20 235 C65 160 95 250 165 155 C230 67 265 170 370 79"
        fill="none"
        stroke="url(#aurora)"
        strokeWidth={60}
        strokeLinecap="round"
        opacity={0.14}
      />
      {STAR_XS.map((x, index) => (
        <Circle
          key={x}
          cx={x}
          cy={42 + ((index * 47) % 170)}
          r={index % 3 === 0 ? 1.7 : 1}
          fill={colors.textPrimary}
          opacity={0.45 + (index % 4) * 0.13}
        />
      ))}

      {variant === "sky" && (
        <G>
          <Circle cx={170} cy={165} r={91} fill="none" stroke={colors.primary} strokeOpacity={0.36} />
          <Circle cx={170} cy={165} r={57} fill="none" stroke={colors.tertiary} strokeOpacity={0.3} strokeDasharray="4 7" />
          <Path d="M93 204 L137 129 L185 182 L239 100" fill="none" stroke={colors.textMuted} strokeOpacity={0.38} />
          <Circle cx={137} cy={129} r={5} fill={colors.primary} />
          <Circle cx={185} cy={182} r={3.5} fill={colors.secondary} />
          <Circle cx={239} cy={100} r={4} fill={colors.tertiary} />
          <Circle cx={170} cy={165} r={16} fill={colors.background} />
          <Path d="M170 147 V183 M152 165 H188" stroke={colors.primary} strokeWidth={1.5} />
        </G>
      )}

      {variant === "plan" && (
        <G>
          <Rect x={94} y={78} width={152} height={178} rx={22} fill={colors.background} fillOpacity={0.72} stroke={colors.line} />
          <Circle cx={126} cy={116} r={14} fill={colors.secondary} fillOpacity={0.2} />
          <Path d="M126 106 V126 M116 116 H136" stroke={colors.secondary} />
          <Path d="M154 108 H219 M154 121 H202" stroke={colors.textMuted} strokeOpacity={0.5} />
          {[0, 1, 2].map((item) => (
            <G key={item} y={item * 43}>
              <Circle cx={125} cy={160} r={7} fill={colors.primary} fillOpacity={0.7} />
              <Path d="M145 155 H215 M145 165 H194" stroke={colors.textMuted} strokeOpacity={0.42} />
            </G>
          ))}
          <Path d="M224 70 L229 81 L240 86 L229 91 L224 102 L219 91 L208 86 L219 81 Z" fill={colors.secondary} />
        </G>
      )}

      {variant === "community" && (
        <G>
          {(
            [
              [170, 113, colors.primary],
              [112, 202, colors.tertiary],
              [228, 202, colors.secondary],
            ] as const
          ).map(([cx, cy, color]) => (
            <G key={`${cx}-${cy}`}>
              <Circle cx={cx} cy={cy} r={35} fill={colors.background} fillOpacity={0.7} stroke={color} strokeOpacity={0.48} />
              <Circle cx={cx} cy={cy - 6} r={9} fill={color} />
              <Path
                d={`M${cx - 17} ${cy + 17} C${cx - 12} ${cy + 4}, ${cx + 12} ${cy + 4}, ${cx + 17} ${cy + 17}`}
                fill={color}
                opacity={0.7}
              />
            </G>
          ))}
          <Path
            d="M144 139 L126 171 M196 139 L214 171 M147 202 H193"
            stroke={colors.textMuted}
            strokeOpacity={0.35}
            strokeDasharray="3 5"
          />
        </G>
      )}
    </Svg>
  );
}
