import Slider from "@react-native-community/slider";
import { useFocusEffect } from "expo-router";
import { CalendarDays, Camera, Check, Download, Eye, Layers, LocateFixed, MapPin, Plus, Search, Sparkles, X } from "lucide-react-native";
import { type ReactNode, useCallback, useDeferredValue, useMemo, useState } from "react";
import { StyleSheet, TextInput, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";

import { ShellHeader } from "@/shell/ShellHeader";
import { getRiseSet, getSkyChart, getSkyObjects, type RiseSet, type SkyObject, usePlace } from "@/data";
import { alpha, font, type Palette, useStyles, useTheme } from "@/theme";
import { AppText, Gradient, Icon, Tap } from "@/ui/primitives";
import { SectionLabel, Sheet } from "@/ui/shared";
import { Toggle } from "@/ui/Toggle";
import { PlannerSheet } from "./PlannerSheet";
import { SkyDrawing } from "./SkyDrawing";

type LayerKey = "constellations" | "grid" | "planets" | "deepSky";

const LAYER_LABELS: [LayerKey, string][] = [
  ["constellations", "Constellation lines"],
  ["grid", "Coordinate grid"],
  ["planets", "Planets and Moon"],
  ["deepSky", "Deep sky"],
];

const MIN_SCALE = 0.75;
const MAX_SCALE = 2.8;
const DAY_MINUTES = 24 * 60;
const SCRUB_STEP_MINUTES = 5;
const MAX_SEARCH_RESULTS = 4;

const CLOCK = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
const DAY = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

const signed = (value: number, digits: number) => `${value < 0 ? "−" : ""}${Math.abs(value).toFixed(digits)}`;

/** Sun altitudes: −0.8° is sunset (upper limb, refracted altitude), −18° the end of astronomical twilight. */
function skyPhase(sunAltitude: number) {
  return sunAltitude > -0.8 ? "DAYLIGHT" : sunAltitude > -18 ? "TWILIGHT" : "NIGHT";
}

function riseSetLabels(times: RiseSet | null): [string, string] {
  if (!times) return ["Unknown", "Unknown"];
  if (times.pattern === "alwaysUp") return ["Always up", "Never sets"];
  if (times.pattern === "neverRises") return ["Never rises", "Always down"];
  return [times.rise ? CLOCK.format(times.rise) : "Not today", times.set ? CLOCK.format(times.set) : "Not today"];
}

/** Matches "m42", "M 42", "orion nebula", "jupiter". An exact id comes first. */
function searchSky(objects: readonly SkyObject[], query: string) {
  const normalize = (text: string) => text.toLowerCase().replace(/\s/g, "");
  const wanted = normalize(query);
  if (!wanted) return [];
  const isExact = (object: SkyObject) => normalize(object.id) === wanted;
  return objects
    .filter((object) => normalize(object.id).startsWith(wanted) || normalize(object.name).includes(wanted))
    .sort((a, b) => Number(isExact(b)) - Number(isExact(a)))
    .slice(0, MAX_SEARCH_RESULTS);
}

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

function ObjectSheet({ object, riseSet, onClose }: { object: SkyObject | null; riseSet: RiseSet | null; onClose: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const [added, setAdded] = useState(false);
  if (!object) return null;
  const showId = object.kind === "deepSky" && object.name !== object.id;
  const [rises, sets] = riseSetLabels(riseSet);
  const metrics: [string, string][] = [
    ["Magnitude", signed(object.magnitude, 1)],
    ["Altitude", `${signed(object.altitude, 0)}°`],
    ["Rises", rises],
    ["Sets", sets],
  ];

  return (
    <Sheet visible onClose={onClose}>
      <View style={s.sheetHeading}>
        <View style={s.flex}>
          <SectionLabel>{`${showId ? `${object.id} · ` : ""}${object.type.toUpperCase()}`}</SectionLabel>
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
  const { place, status, refresh, request } = usePlace();
  const [now, setNow] = useState(() => Date.now());
  const [offsetMinutes, setOffsetMinutes] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [plannerOpen, setPlannerOpen] = useState(false);
  const [arMode, setArMode] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [layers, setLayers] = useState<Record<LayerKey, boolean>>({ constellations: true, grid: false, planets: true, deepSky: true });

  useFocusEffect(
    useCallback(() => {
      const tick = () => setNow(Date.now());
      tick();
      const timer = setInterval(tick, 60_000);
      return () => clearInterval(timer);
    }, []),
  );

  // The clock label follows the finger; the sky catches up when the thread is free.
  const skyTime = now + useDeferredValue(offsetMinutes) * 60_000;
  const objects = useMemo(() => getSkyObjects(place, new Date(skyTime)), [place, skyTime]);
  const chart = useMemo(() => getSkyChart(place, new Date(skyTime)), [place, skyTime]);
  const visibleObjects = useMemo(
    () => objects.filter((object) => object.altitude > 0 && (object.kind === "deepSky" ? layers.deepSky : layers.planets)),
    [objects, layers.deepSky, layers.planets],
  );
  const selectedObject = objects.find((object) => object.id === selectedId) ?? null;
  const selectedRiseSet = useMemo(() => (selectedId ? getRiseSet(selectedId, place, new Date(skyTime)) : null), [selectedId, place, skyTime]);
  const results = searchSky(objects, query);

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
    refresh();
  };

  const closeSearch = () => {
    setSearchOpen(false);
    setQuery("");
  };

  const openResult = (object: SkyObject | undefined) => {
    if (!object) return;
    closeSearch();
    setSelectedId(object.id);
  };

  const scrubbed = new Date(now + offsetMinutes * 60_000);
  const offsetLabel = offsetMinutes === 0 ? "Now" : `+${Math.floor(offsetMinutes / 60)}h ${offsetMinutes % 60}m`;
  const dateLabel = DAY.format(scrubbed);
  const placeLabel = { device: "My location", saved: "Last known location", default: "Not your location: Greenwich, UK" }[place.source];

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
            <Circle cx={width / 2} cy={height * 0.41} r={width * 0.72} fill="url(#vignette)" />
          </Svg>
          <Animated.View style={[StyleSheet.absoluteFill, worldStyle]}>
            <SkyDrawing
              chart={chart}
              objects={visibleObjects}
              showGrid={layers.grid}
              showConstellations={layers.constellations}
              translateX={translateX}
              translateY={translateY}
              scale={scale}
              onSelect={setSelectedId}
            />
          </Animated.View>
        </View>
      </GestureDetector>

      <ShellHeader title="Starmap" overlay />

      <View style={[s.statusRow, { top: headerBottom + 6 }]} pointerEvents="box-none">
        <View style={s.chip}>
          <Icon icon={MapPin} size={12} />
          <AppText style={[s.chipLabel, { color: colors.textPrimary }]}>{placeLabel}</AppText>
        </View>
        {place.source !== "device" ? (
          <Tap style={s.chip} hitSlop={9} disabled={status === "locating"} onPress={request}>
            <Icon icon={LocateFixed} size={12} color={colors.primary} />
            <AppText style={[s.chipLabel, { color: colors.primary }]}>
              {status === "locating" ? "Locating" : status === "failed" ? "No fix, try again" : "Use my location"}
            </AppText>
          </Tap>
        ) : (
          <View style={s.chip}>
            <Icon icon={Download} size={12} color={colors.primary} />
            <AppText style={s.chipLabel}>Available offline</AppText>
          </View>
        )}
      </View>

      {searchOpen && (
        <View style={[s.searchPanel, { top: headerBottom + 48 }]}>
          <View style={s.searchRow}>
            <Icon icon={Search} size={16} color={colors.textMuted} />
            <TextInput
              accessibilityLabel="Search sky objects"
              placeholder="Search the night sky"
              placeholderTextColor={colors.textMuted}
              autoFocus
              autoCorrect={false}
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={() => openResult(results[0])}
              returnKeyType="search"
              style={s.searchInput}
            />
            <Tap style={s.searchClose} hitSlop={8} accessibilityLabel="Close search" onPress={closeSearch}>
              <Icon icon={X} size={15} color={colors.textMuted} />
            </Tap>
          </View>
          {results.map((object) => (
            <Tap key={object.id} hitSlop={0} style={s.searchResult} accessibilityLabel={`Open ${object.name}`} onPress={() => openResult(object)}>
              <AppText style={s.searchResultName} numberOfLines={1}>
                {object.name === object.id ? object.id : `${object.name}${object.kind === "deepSky" ? ` (${object.id})` : ""}`}
              </AppText>
              <AppText style={s.chipLabel}>{object.altitude > 0 ? `${object.altitude.toFixed(0)}° up` : "Below horizon"}</AppText>
            </Tap>
          ))}
          {query.trim() !== "" && results.length === 0 && (
            <View style={s.searchResult}>
              <AppText style={s.chipLabel}>No planet or Messier object matches</AppText>
            </View>
          )}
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
        <MapButton label="Search sky objects" active={searchOpen} onPress={() => (searchOpen ? closeSearch() : setSearchOpen(true))}>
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
            <SectionLabel>{skyPhase(chart.sunAltitude)}</SectionLabel>
            <AppText style={s.scrubberTime}>{`${CLOCK.format(scrubbed)} · ${offsetLabel}`}</AppText>
          </View>
          <View style={s.datePicker} accessibilityLabel={`Observation date ${dateLabel}`}>
            <Icon icon={CalendarDays} size={14} color={colors.textMuted} />
            <AppText style={s.dateLabel}>{dateLabel}</AppText>
          </View>
        </View>
        <View style={s.track}>
          <AppText style={s.trackLabel}>Now</AppText>
          <Slider
            style={s.flex}
            minimumValue={0}
            maximumValue={DAY_MINUTES}
            step={SCRUB_STEP_MINUTES}
            value={offsetMinutes}
            onValueChange={setOffsetMinutes}
            minimumTrackTintColor={colors.primary}
            maximumTrackTintColor={alpha(colors.textMuted, 0.3)}
            thumbTintColor={colors.primary}
            accessibilityLabel="Time over the next 24 hours"
          />
          <AppText style={s.trackLabel}>+24h</AppText>
        </View>
      </View>

      <ObjectSheet key={selectedId ?? "none"} object={selectedObject} riseSet={selectedRiseSet} onClose={() => setSelectedId(null)} />
      <PlannerSheet visible={plannerOpen} onClose={() => setPlannerOpen(false)} />
    </View>
  );
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    fill: { flex: 1 },
    flex: { flex: 1, minWidth: 0 },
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
    searchRow: { minHeight: 46, flexDirection: "row", alignItems: "center", gap: 9 },
    searchResult: {
      minHeight: 44,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 9,
      borderTopWidth: 1,
      borderTopColor: c.line,
    },
    searchResultName: { ...font(12), flexShrink: 1 },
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
