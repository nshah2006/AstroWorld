import { memo } from "react";
import { StyleSheet, useWindowDimensions } from "react-native";
import type { SharedValue } from "react-native-reanimated";
import Svg, { Circle, Defs, G, Path, Polyline, RadialGradient, Stop, Text as SvgText } from "react-native-svg";

import type { SkyChart, SkyObject } from "@/data";
import { alpha, useTheme } from "@/theme";
import { Tap } from "@/ui/primitives";

const OBJECT_HIT_SIZE = 44;

type SkyDrawingProps = {
  chart: SkyChart;
  objects: readonly SkyObject[];
  showGrid: boolean;
  showConstellations: boolean;
  translateX: SharedValue<number>;
  translateY: SharedValue<number>;
  scale: SharedValue<number>;
  onSelect: (id: string) => void;
};

/** The sky itself. Memoized so dragging the time slider doesn't wait for hundreds of SVG nodes. */
export const SkyDrawing = memo(function SkyDrawing({
  chart,
  objects,
  showGrid,
  showConstellations,
  translateX,
  translateY,
  scale,
  onSelect,
}: SkyDrawingProps) {
  const { colors } = useTheme();
  const { width, height } = useWindowDimensions();
  const { horizon } = chart;

  // Map the chart onto the screen, filling it (like SVG "xMidYMid slice").
  const unit = Math.max(width / chart.width, height / chart.height);
  const offsetX = (width - chart.width * unit) / 2;
  const offsetY = (height - chart.height * unit) / 2;

  // Hit areas overlap where objects crowd together, so the closest object to the finger wins.
  // Each magnitude counts as a point of distance: M31 opens, not the faint companions drawn on top of it.
  const selectNearest = (pageX: number, pageY: number, fallback: SkyObject) => {
    const x = (pageX - translateX.get() - width / 2) / scale.get() + width / 2;
    const y = (pageY - translateY.get() - height / 2) / scale.get() + height / 2;
    const distance = (object: SkyObject) =>
      Math.hypot(offsetX + object.x * unit - x, offsetY + object.y * unit - y) * scale.get() + object.magnitude;
    onSelect(objects.reduce((best, object) => (distance(object) < distance(best) ? object : best), fallback).id);
  };

  const cardinals = [
    { label: "N", x: horizon.x, y: horizon.y - horizon.radius - 6 },
    { label: "E", x: horizon.x - horizon.radius - 9, y: horizon.y + 4 },
    { label: "S", x: horizon.x, y: horizon.y + horizon.radius + 14 },
    { label: "W", x: horizon.x + horizon.radius + 9, y: horizon.y + 4 },
  ];

  return (
    <>
      <Svg width={width} height={height} viewBox={`0 0 ${chart.width} ${chart.height}`} preserveAspectRatio="xMidYMid slice">
        <Defs>
          <RadialGradient id="deepSkyGlow">
            <Stop offset="0" stopColor={colors.secondary} stopOpacity={0.9} />
            <Stop offset="1" stopColor={colors.secondary} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={horizon.x} cy={horizon.y} r={horizon.radius} fill="none" stroke={colors.textMuted} strokeWidth={0.8} strokeOpacity={0.45} />
        {cardinals.map(({ label, x, y }) => (
          <SvgText key={label} x={x} y={y} textAnchor="middle" fill={colors.textMuted} fontFamily="Inter_600SemiBold" fontSize={10}>
            {label}
          </SvgText>
        ))}
        {showGrid && (
          <G fill="none" stroke={colors.textMuted} strokeWidth={0.55} strokeDasharray="4 5" strokeOpacity={0.3}>
            {/* Altitude 30 and 60 degrees, the meridian, and the east-west line. */}
            <Circle cx={horizon.x} cy={horizon.y} r={(horizon.radius * 2) / 3} />
            <Circle cx={horizon.x} cy={horizon.y} r={horizon.radius / 3} />
            <Path
              d={`M${horizon.x - horizon.radius} ${horizon.y} h${horizon.radius * 2} M${horizon.x} ${horizon.y - horizon.radius} v${horizon.radius * 2}`}
            />
          </G>
        )}
        {showConstellations && (
          <G fill="none" stroke={colors.tertiary} strokeWidth={0.65} strokeOpacity={0.5}>
            {chart.constellationPaths.map((points) => (
              <Polyline key={points} points={points} />
            ))}
          </G>
        )}
        {chart.stars.map((star) => (
          <G key={star.name} x={star.x} y={star.y}>
            <Circle r={star.radius} opacity={star.opacity} fill={colors.textPrimary} />
            {star.labelled && (
              <SvgText y={-5} textAnchor="middle" fill={colors.textMuted} fillOpacity={0.75} fontFamily="Inter_500Medium" fontSize={5.5}>
                {star.name}
              </SvgText>
            )}
          </G>
        ))}
        {objects.map((object) => (
          <G key={object.id} x={object.x} y={object.y}>
            {object.kind === "deepSky" ? (
              <>
                <Circle r={object.labelled ? 9 : 5} fill="url(#deepSkyGlow)" />
                <Circle r={object.labelled ? 2.4 : 1.3} fill={colors.secondary} />
              </>
            ) : object.kind === "moon" ? (
              <Circle r={7} fill={colors.textPrimary} />
            ) : (
              <>
                <Circle r={9} fill={colors.tertiary} opacity={0.15} />
                <Circle r={3.8} fill={colors.tertiary} stroke={alpha(colors.textPrimary, 0.6)} strokeWidth={0.7} />
              </>
            )}
            {object.labelled && (
              <SvgText y={15} textAnchor="middle" fill={colors.textMuted} fontFamily="Inter_600SemiBold" fontSize={6} letterSpacing={0.48}>
                {object.shortName}
              </SvgText>
            )}
          </G>
        ))}
      </Svg>
      {/* Native hit targets over each object: SVG shapes this small are too fiddly to tap. */}
      {objects.map((object) => (
        <Tap
          key={object.id}
          accessibilityLabel={`Open ${object.name}`}
          hitSlop={0}
          style={[
            styles.objectHit,
            { left: offsetX + object.x * unit - OBJECT_HIT_SIZE / 2, top: offsetY + object.y * unit - OBJECT_HIT_SIZE / 2 },
          ]}
          onPress={({ nativeEvent }) => selectNearest(nativeEvent.pageX, nativeEvent.pageY, object)}
        />
      ))}
    </>
  );
});

const styles = StyleSheet.create({
  objectHit: { position: "absolute", width: OBJECT_HIT_SIZE, height: OBJECT_HIT_SIZE, borderRadius: OBJECT_HIT_SIZE / 2 },
});
