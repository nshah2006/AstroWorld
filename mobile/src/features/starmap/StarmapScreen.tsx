import Slider from "@react-native-community/slider";
import { CalendarDays, Camera, Check, Download, Eye, Layers, LocateFixed, MapPin, Plus, Search, Sparkles, X } from "lucide-react-native";
import { type ReactNode, useState } from "react";
import { StyleSheet, TextInput, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Defs, Ellipse, G, Path, Polyline, RadialGradient, Rect, Stop, Text as SvgText } from "react-native-svg";

import { ShellHeader } from "@/shell/ShellHeader";
import { getSkyChart, getSkyObjects, type SkyObject } from "@/data";
import { alpha, font, type Palette, useStyles, useTheme } from "@/theme";
import { AppText, Gradient, Icon, Tap } from "@/ui/primitives";
import { SectionLabel, Sheet } from "@/ui/shared";
import { Toggle } from "@/ui/Toggle";
import { PlannerSheet } from "./PlannerSheet";

const { width: MAP_WIDTH, height: MAP_HEIGHT, stars: STARS, constellationPaths: CONSTELLATION_PATHS } = getSkyChart();
const SKY_OBJECTS = getSkyObjects();

type LayerKey = "constellations" | "grid" | "planets" | "deepSky";

const LAYER_LABELS: [LayerKey, string][] = [
  ["constellations", "Constellation lines"],
  ["grid", "Coordinate grid"],
  ["planets", "Planets"],
  ["deepSky", "Deep sky"],
];

const MIN_SCALE = 0.75;
const MAX_SCALE = 2.8;
const OBJECT_HIT_SIZE = 44;
/** Each scrubber step from the "now" midpoint moves the sky 4.8 minutes (12 hours over 0–100). */
const MINUTES_PER_STEP = 4.8;

function clampScale(value: number) {
  "worklet";
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, value));
}

function MapButton({ label, active = false, onPress, children }: { label: string; active?: boolean; onPress: () => void; children: ReactNode }) {
  const s = useStyles(createStyles);
  return (
    <Tap style={[s.mapControl, active && s.mapControlActive]} accessibilityLabel={label} accessibilityState={{ selected: active }} onPress={onPress}>
      {children}
    </Tap>
  );
}

function ObjectSheet({ object, onClose }: { object: SkyObject | null; onClose: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const [added, setAdded] = useState(false);
  if (!object) return null;
  const metrics: [string, string][] = [
    ["Magnitude", object.magnitude],
    ["Altitude", object.altitude],
    ["Rises", object.rise],
    ["Sets", object.set],
  ];

  return (
    <Sheet visible onClose={onClose}>
      <View style={s.sheetHeading}>
        <View style={s.flex}>
          <SectionLabel>{object.type.toUpperCase()}</SectionLabel>
          <AppText style={s.sheetTitle}>{object.name}</AppText>
        </View>
        <Tap style={s.sheetClose} accessibilityLabel="Close" onPress={onClose}>
          <Icon icon={X} size={18} color={colors.textMuted} />
        </Tap>
      </View>
      <View style={s.metrics}>
        {metrics.map(([label, value], index) => (
          <View key={label} style={[s.metric, index < metrics.length - 1 && s.metricDivider]}>
            <AppText style={s.metricLabel}>{label}</AppText>
            <AppText style={s.metricValue}>{value}</AppText>
          </View>
        ))}
      </View>
      <View style={s.sheetActions}>
        <Tap style={[s.primaryButton, { flex: 1.25 }]} onPress={() => setAdded(true)}>
          <Icon icon={added ? Check : Plus} size={15} color={colors.background} />
          <AppText style={[s.buttonLabel, { color: colors.background }]} numberOfLines={1}>
            {added ? "Added to plan" : "Add to session plan"}
          </AppText>
        </Tap>
        <Tap style={[s.secondaryButton, { flex: 1 }]}>
          <Icon icon={Eye} size={15} color={colors.secondary} />
          <AppText style={[s.buttonLabel, { color: colors.secondary }]} numberOfLines={1}>
            View details
          </AppText>
        </Tap>
      </View>
    </Sheet>
  );
}

export function StarmapScreen() {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [time, setTime] = useState(50);
  const [selectedObject, setSelectedObject] = useState<SkyObject | null>(null);
  const [plannerOpen, setPlannerOpen] = useState(false);
  const [arMode, setArMode] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [layers, setLayers] = useState<Record<LayerKey, boolean>>({ constellations: true, grid: false, planets: true, deepSky: true });

  // Map the Figma 390×844 sky onto the screen, filling it (like SVG "xMidYMid slice").
  const unit = Math.max(width / MAP_WIDTH, height / MAP_HEIGHT);
  const offsetX = (width - MAP_WIDTH * unit) / 2;
  const offsetY = (height - MAP_HEIGHT * unit) / 2;

  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const scale = useSharedValue(1);
  const start = useSharedValue({ x: 0, y: 0, scale: 1 });

  const pan = Gesture.Pan()
    .averageTouches(true)
    .onStart(() => {
      start.value = { x: translateX.value, y: translateY.value, scale: scale.value };
    })
    .onUpdate((event) => {
      translateX.value = start.value.x + event.translationX;
      translateY.value = start.value.y + event.translationY;
    });
  const pinch = Gesture.Pinch()
    .onStart(() => {
      start.value = { x: translateX.value, y: translateY.value, scale: scale.value };
    })
    .onUpdate((event) => {
      scale.value = clampScale(start.value.scale * event.scale);
    });
  const gesture = Gesture.Simultaneous(pan, pinch);

  const worldStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }, { translateY: translateY.value }, { scale: scale.value }],
  }));

  const recenter = () => {
    translateX.set(withTiming(0));
    translateY.set(withTiming(0));
    scale.set(withTiming(1));
  };

  const timeLabel =
    time === 50 ? "Now" : time < 50 ? `${Math.round((50 - time) * MINUTES_PER_STEP)}m earlier` : `+${Math.round((time - 50) * MINUTES_PER_STEP)}m`;
  const today = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date());
  const visibleObjects = SKY_OBJECTS.filter((object) => (object.kind === "planet" ? layers.planets : layers.deepSky));

  // Floating chrome sits relative to the tab bar (Figma bottoms assume an 86px tab bar zone).
  const tabBarTop = Math.max(10, insets.bottom) + 76;
  const headerBottom = Math.max(24, insets.top) + 38 + 12 + 40;

  return (
    <View style={[s.fill, { backgroundColor: colors.background }]}>
      {arMode && <Gradient colors={[alpha(colors.tertiary, 0.07), alpha(colors.background, 0.78)]} style={StyleSheet.absoluteFill} />}

      <GestureDetector gesture={gesture}>
        <View style={[StyleSheet.absoluteFill, arMode && { opacity: 0.64 }]} accessibilityLabel="Interactive sky map. Drag to pan and pinch to zoom.">
          <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
            <Defs>
              <RadialGradient id="vignette">
                <Stop offset="0" stopColor={colors.surface} stopOpacity={0.35} />
                <Stop offset="1" stopColor={colors.background} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={offsetX + 210 * unit} cy={offsetY + 350 * unit} r={280 * unit} fill="url(#vignette)" />
          </Svg>
          <Animated.View style={[StyleSheet.absoluteFill, worldStyle]}>
            <Svg width={width} height={height} viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} preserveAspectRatio="xMidYMid slice">
              <Defs>
                <RadialGradient id="deepSkyGlow">
                  <Stop offset="0" stopColor={colors.secondary} stopOpacity={0.9} />
                  <Stop offset="1" stopColor={colors.secondary} stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="transparent" />
              {layers.grid && (
                <G fill="none" stroke={colors.textMuted} strokeWidth={0.55} strokeDasharray="4 5" strokeOpacity={0.18}>
                  <Circle cx={195} cy={350} r={120} />
                  <Circle cx={195} cy={350} r={230} />
                  <Path d="M-60 350 H450 M195 -80 V780" />
                  <Ellipse cx={195} cy={350} rx={270} ry={100} />
                </G>
              )}
              {layers.constellations && (
                <G fill="none" stroke={colors.tertiary} strokeWidth={0.65} strokeOpacity={0.24}>
                  {CONSTELLATION_PATHS.map((points) => (
                    <Polyline key={points} points={points} />
                  ))}
                </G>
              )}
              {STARS.map(([cx, cy, r, opacity], index) => (
                <Circle key={`${cx}-${cy}-${index}`} cx={cx} cy={cy} r={r} opacity={opacity} fill={colors.textPrimary} />
              ))}
              {visibleObjects.map((object) => (
                <G key={object.id} x={object.x} y={object.y}>
                  {object.kind === "planet" ? (
                    <>
                      <Circle r={11} fill={colors.tertiary} opacity={0.15} />
                      <Circle r={4.5} fill={colors.tertiary} stroke={alpha(colors.textPrimary, 0.6)} strokeWidth={0.7} />
                    </>
                  ) : (
                    <>
                      <Circle r={15} fill="url(#deepSkyGlow)" />
                      <Circle r={4} fill={colors.secondary} />
                      <Path d="M-7 0 H7 M0 -7 V7" fill="none" stroke={colors.secondary} strokeWidth={0.7} opacity={0.72} />
                    </>
                  )}
                  <SvgText y={23} textAnchor="middle" fill={colors.textMuted} fontFamily="Inter_600SemiBold" fontSize={6} letterSpacing={0.48}>
                    {object.shortName}
                  </SvgText>
                </G>
              ))}
            </Svg>
            {/* Native hit targets over each object: SVG shapes this small are too fiddly to tap. */}
            {visibleObjects.map((object) => (
              <Tap
                key={object.id}
                accessibilityLabel={`Open ${object.name}`}
                hitSlop={0}
                style={[
                  s.objectHit,
                  {
                    left: offsetX + object.x * unit - OBJECT_HIT_SIZE / 2,
                    top: offsetY + object.y * unit - OBJECT_HIT_SIZE / 2,
                  },
                ]}
                onPress={() => setSelectedObject(object)}
              />
            ))}
          </Animated.View>
        </View>
      </GestureDetector>

      <ShellHeader title="Starmap" overlay />

      <View style={[s.statusRow, { top: headerBottom + 6 }]} pointerEvents="none">
        <View style={s.chip}>
          <Icon icon={MapPin} size={12} />
          <AppText style={[s.chipLabel, { color: colors.textPrimary }]}>Irving, TX</AppText>
        </View>
        <View style={s.chip}>
          <Icon icon={Download} size={12} color={colors.primary} />
          <AppText style={s.chipLabel}>Available offline</AppText>
        </View>
      </View>

      {searchOpen && (
        <View style={[s.searchPanel, { top: headerBottom + 48 }]}>
          <Icon icon={Search} size={16} color={colors.textMuted} />
          <TextInput
            accessibilityLabel="Search sky objects"
            placeholder="Search the night sky"
            placeholderTextColor={colors.textMuted}
            autoFocus
            returnKeyType="search"
            style={s.searchInput}
          />
          <Tap style={s.searchClose} accessibilityLabel="Close search" onPress={() => setSearchOpen(false)}>
            <Icon icon={X} size={15} color={colors.textMuted} />
          </Tap>
        </View>
      )}

      {layersOpen && (
        <View style={[s.layersPanel, { bottom: tabBarTop + 161 }]}>
          <SectionLabel>MAP LAYERS</SectionLabel>
          {LAYER_LABELS.map(([key, label], index) => (
            <View key={key} style={[s.layerRow, index === 0 && { marginTop: 6 }]}>
              <AppText style={s.layerLabel}>{label}</AppText>
              <Toggle size="small" value={layers[key]} label={label} onChange={(next) => setLayers((current) => ({ ...current, [key]: next }))} />
            </View>
          ))}
        </View>
      )}

      <View style={[s.mapControls, { bottom: tabBarTop + 130 }]}>
        <MapButton label="Toggle augmented reality mode" active={arMode} onPress={() => setArMode((v) => !v)}>
          <Icon icon={Camera} size={19} color={arMode ? colors.background : colors.textMuted} />
        </MapButton>
        <MapButton label="Toggle map layers" active={layersOpen} onPress={() => setLayersOpen((v) => !v)}>
          <Icon icon={Layers} size={19} color={layersOpen ? colors.background : colors.textMuted} />
        </MapButton>
        <MapButton label="Search sky objects" active={searchOpen} onPress={() => setSearchOpen((v) => !v)}>
          <Icon icon={Search} size={19} color={searchOpen ? colors.background : colors.textMuted} />
        </MapButton>
        <MapButton label="Recenter on current location" onPress={recenter}>
          <Icon icon={LocateFixed} size={19} color={colors.textMuted} />
        </MapButton>
      </View>

      <Tap style={[s.plannerButton, { bottom: tabBarTop + 132 }]} onPress={() => setPlannerOpen(true)}>
        <Icon icon={Sparkles} size={16} color={colors.background} />
        <AppText style={s.plannerButtonLabel}>AI Planner</AppText>
      </Tap>

      <View style={[s.scrubber, { bottom: tabBarTop + 9 }]} accessibilityLabel="Sky map time">
        <View style={s.scrubberHeading}>
          <View>
            <SectionLabel>TONIGHT</SectionLabel>
            <AppText style={s.scrubberTime}>{timeLabel}</AppText>
          </View>
          <View style={s.datePicker} accessibilityLabel={`Observation date ${today}`}>
            <Icon icon={CalendarDays} size={14} color={colors.textMuted} />
            <AppText style={s.dateLabel}>{today}</AppText>
          </View>
        </View>
        <View style={s.track}>
          <AppText style={s.trackLabel}>6 PM</AppText>
          <Slider
            style={s.flex}
            minimumValue={0}
            maximumValue={100}
            step={1}
            value={time}
            onValueChange={setTime}
            minimumTrackTintColor={colors.primary}
            maximumTrackTintColor={alpha(colors.textMuted, 0.3)}
            thumbTintColor={colors.primary}
            accessibilityLabel="Time tonight"
          />
          <AppText style={s.trackLabel}>6 AM</AppText>
        </View>
      </View>

      <ObjectSheet key={selectedObject?.id ?? "none"} object={selectedObject} onClose={() => setSelectedObject(null)} />
      <PlannerSheet visible={plannerOpen} onClose={() => setPlannerOpen(false)} />
    </View>
  );
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    fill: { flex: 1 },
    flex: { flex: 1, minWidth: 0 },
    objectHit: { position: "absolute", width: OBJECT_HIT_SIZE, height: OBJECT_HIT_SIZE, borderRadius: OBJECT_HIT_SIZE / 2 },
    statusRow: { position: "absolute", zIndex: 3, left: 20, flexDirection: "row", alignItems: "center", gap: 7 },
    chip: {
      minHeight: 26,
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 9,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 999,
      backgroundColor: alpha(c.surface, 0.7),
    },
    chipLabel: { ...font(9, 600), color: c.textMuted },
    searchPanel: {
      position: "absolute",
      zIndex: 6,
      left: 20,
      right: 20,
      minHeight: 46,
      flexDirection: "row",
      alignItems: "center",
      gap: 9,
      paddingHorizontal: 12,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 15,
      backgroundColor: alpha(c.surface, 0.94),
      shadowColor: c.black,
      shadowOpacity: 0.35,
      shadowRadius: 15,
      shadowOffset: { width: 0, height: 12 },
    },
    searchInput: { ...font(12), flex: 1, minHeight: 44, color: c.textPrimary },
    searchClose: { width: 28, height: 28, alignItems: "center", justifyContent: "center" },
    layersPanel: {
      position: "absolute",
      zIndex: 6,
      right: 65,
      width: 184,
      padding: 14,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 17,
      backgroundColor: alpha(c.surface, 0.95),
      shadowColor: c.black,
      shadowOpacity: 0.4,
      shadowRadius: 17,
      shadowOffset: { width: 0, height: 14 },
    },
    layerRow: { minHeight: 36, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    layerLabel: { ...font(10) },
    mapControls: { position: "absolute", zIndex: 4, right: 15, gap: 8 },
    mapControl: {
      width: 44,
      height: 44,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 14,
      backgroundColor: alpha(c.surface, 0.84),
      shadowColor: c.black,
      shadowOpacity: 0.22,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 8 },
    },
    mapControlActive: { borderColor: c.primary, backgroundColor: c.primary },
    plannerButton: {
      position: "absolute",
      zIndex: 4,
      left: 16,
      minHeight: 44,
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
      paddingHorizontal: 15,
      borderWidth: 1,
      borderColor: alpha(c.secondary, 0.6),
      borderRadius: 999,
      backgroundColor: c.secondary,
      shadowColor: c.secondary,
      shadowOpacity: 0.2,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 9 },
    },
    plannerButtonLabel: { ...font(11, 650), color: c.background },
    scrubber: {
      position: "absolute",
      zIndex: 4,
      left: 14,
      right: 14,
      paddingTop: 13,
      paddingHorizontal: 15,
      paddingBottom: 12,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 18,
      backgroundColor: alpha(c.surface, 0.87),
      shadowColor: c.black,
      shadowOpacity: 0.34,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 10 },
    },
    scrubberHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    scrubberTime: { ...font(15, 650), marginTop: 3 },
    datePicker: {
      minHeight: 31,
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 8,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 10,
      backgroundColor: alpha(c.background, 0.2),
    },
    dateLabel: { ...font(9), color: c.textMuted },
    track: { marginTop: 4, flexDirection: "row", alignItems: "center", gap: 7 },
    trackLabel: { ...font(8, 500), color: c.textMuted },
    sheetHeading: { flexDirection: "row", alignItems: "center" },
    sheetTitle: { ...font(24, 650, { tracking: -0.035 }), marginTop: 5 },
    sheetClose: {
      width: 36,
      height: 36,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 18,
      backgroundColor: alpha(c.background, 0.18),
    },
    metrics: { marginTop: 20, flexDirection: "row", overflow: "hidden", borderWidth: 1, borderColor: c.line, borderRadius: 16 },
    metric: { flex: 1, minWidth: 0, paddingVertical: 12, paddingHorizontal: 8 },
    metricDivider: { borderRightWidth: 1, borderRightColor: c.line },
    metricLabel: { ...font(8), color: c.textMuted, textAlign: "center" },
    metricValue: { ...font(11, 650), marginTop: 5, color: c.primary, textAlign: "center" },
    sheetActions: { marginTop: 16, flexDirection: "row", gap: 9 },
    primaryButton: {
      minHeight: 44,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingHorizontal: 10,
      borderRadius: 999,
      backgroundColor: c.primary,
    },
    secondaryButton: {
      minHeight: 44,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingHorizontal: 10,
      borderWidth: 1,
      borderColor: c.secondary,
      borderRadius: 999,
    },
    buttonLabel: { ...font(12, 650) },
  });
