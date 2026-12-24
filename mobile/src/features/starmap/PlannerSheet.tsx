import { useRouter } from "expo-router";
import {
  Check,
  ChevronRight,
  Cloud,
  Download,
  Gauge,
  Lightbulb,
  type LucideIcon,
  MapPinned,
  MoonStar,
  Plus,
  Telescope,
  X,
} from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import Animated, { FadeInDown, FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { type ConditionKind, getRelocationSites, getSuggestedTargets, getTonightConditions, type TargetThumbnail } from "@/data";
import { usePlanning } from "@/state/planning";
import { alpha, font, mix, type Palette, useStyles, useTheme } from "@/theme";
import { AppText, Gradient, Icon, Tap } from "@/ui/primitives";
import { SectionLabel } from "@/ui/shared";

const TOAST_MS = 2800;

const CONDITION_ICONS: Partial<Record<ConditionKind, LucideIcon>> = { clouds: Cloud, moon: MoonStar, seeing: Gauge, sky: Lightbulb };
const CONDITIONS = getTonightConditions().map((condition) => ({ ...condition, icon: CONDITION_ICONS[condition.kind] ?? Cloud }));
const SITES = getRelocationSites();
const SUGGESTED_TARGETS = getSuggestedTargets();

/** Figma `.target-thumbnail` variants: tiny stylised previews of each target type. */
function TargetThumb({ kind }: { kind: TargetThumbnail }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  return (
    <View style={s.thumb}>
      <View style={[s.thumbStar, { left: "22%", top: "28%" }]} />
      <View style={[s.thumbStar, { left: "72%", top: "66%" }]} />
      {kind === "cluster" ? (
        [
          [20, 30],
          [70, 22],
          [60, 72],
          [28, 67],
        ].map(([x, y]) => <View key={`${x}-${y}`} style={[s.clusterStar, { left: `${x}%`, top: `${y}%` }]} />)
      ) : kind === "remnant" ? (
        <View style={s.remnant} />
      ) : kind === "galaxy" ? (
        <View style={s.galaxy} />
      ) : (
        <View
          style={[
            s.thumbCore,
            kind === "planet" && { margin: 10, backgroundColor: colors.tertiary, shadowColor: colors.tertiary },
          ]}
        />
      )}
      {kind === "planet" && <View style={s.ring} />}
    </View>
  );
}

export function PlannerSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { addSite } = usePlanning();
  const [accepted, setAccepted] = useState(false);
  const [siteError, setSiteError] = useState(false);
  const [alternative, setAlternative] = useState(false);
  const [selectedTargets, setSelectedTargets] = useState(() => new Set(["m42", "jupiter-plan"]));
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const site = alternative ? SITES.alternative : SITES.primary;
  const date = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" }).format(new Date());

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  const acceptSite = async () => {
    setSiteError(false);
    try {
      await addSite(site);
      setAccepted(true);
    } catch {
      setSiteError(true);
    }
  };

  const toggleTarget = (id: string) =>
    setSelectedTargets((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const savePlan = () => {
    setToastVisible(true);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastVisible(false), TOAST_MS);
  };

  const openSites = () => {
    onClose();
    router.navigate("/sites");
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={[s.backdrop, { paddingTop: insets.top + 10 }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close planner" />
        <Gradient colors={colors.surfaceGradient} angle={145} style={s.sheet}>
          <View style={s.handle} />
          <View style={s.header}>
            <View style={s.flex}>
              <SectionLabel>AI PLANNER</SectionLabel>
              <AppText style={s.title}>Tonight&apos;s Plan</AppText>
              <AppText style={s.date}>{date} · Irving, TX</AppText>
            </View>
            <Tap style={s.close} accessibilityLabel="Close planner" onPress={onClose}>
              <Icon icon={X} size={18} color={colors.textMuted} />
            </Tap>
          </View>

          <ScrollView style={s.flex} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
            <View style={s.conditionGrid} accessibilityLabel="Tonight's conditions">
              {CONDITIONS.map((condition, index) => (
                <View key={condition.label} style={[s.condition, index < CONDITIONS.length - 1 && s.conditionDivider]}>
                  <Icon icon={condition.icon} size={15} color={colors.primary} />
                  <AppText style={s.conditionLabel}>{condition.label.toUpperCase()}</AppText>
                  <AppText style={s.conditionValue} numberOfLines={1}>
                    {condition.value}
                  </AppText>
                </View>
              ))}
            </View>

            <View style={[s.recommendation, accepted && s.recommendationAccepted]}>
              <Gradient colors={[alpha(colors.primary, 0.1), alpha(colors.secondary, 0.08)]} angle={140} style={StyleSheet.absoluteFill} />
              <View style={s.recommendationHeading}>
                <View style={s.recommendationIcon}>
                  <Icon icon={accepted ? Check : MapPinned} size={18} color={colors.background} />
                </View>
                <View style={s.flex}>
                  <SectionLabel>{accepted ? "LOCATION SAVED" : "RELOCATION SUGGESTION"}</SectionLabel>
                  <AppText style={s.recommendationSite}>{accepted ? "Ready for tonight" : site.name}</AppText>
                </View>
              </View>

              {accepted ? (
                <View style={s.acceptedMessage}>
                  <AppText style={s.body}>
                    {site.name} is now in My Sites and has been set as the location for this plan.
                  </AppText>
                  <Tap style={s.inlineLink} onPress={openSites}>
                    <AppText style={s.inlineLinkLabel}>Open My Sites</AppText>
                    <Icon icon={ChevronRight} size={15} color={colors.primary} />
                  </Tap>
                </View>
              ) : (
                <>
                  <View style={s.route}>
                    <View style={[s.routeCell, { flex: 0.8 }]}>
                      <AppText style={s.routeValue}>{site.distance}</AppText>
                      <AppText style={s.routeLabel}>{site.drive} drive</AppText>
                    </View>
                    <View style={[s.routeCell, s.bortle, { flex: 1.15 }]}>
                      <AppText style={[s.routeLabel, s.strike]}>BORTLE 7</AppText>
                      <Icon icon={ChevronRight} size={14} color={colors.primary} />
                      <AppText style={s.bortleValue}>BORTLE {site.bortle}</AppText>
                    </View>
                    <View style={[s.routeCell, { flex: 0.8 }]}>
                      <AppText style={s.routeValue}>91%</AppText>
                      <AppText style={s.routeLabel}>forecast clear</AppText>
                    </View>
                  </View>
                  <AppText style={[s.body, { marginTop: 12 }]}>
                    The western horizon stays clear after 8 PM, with much darker skies that reveal faint nebula detail and
                    improve contrast on all five suggested targets.
                  </AppText>
                  {siteError && (
                    <AppText style={[s.body, { marginTop: 12, color: colors.secondary }]} accessibilityRole="alert">
                      Couldn&apos;t save this site on your device. Try again.
                    </AppText>
                  )}
                  <View style={s.actions}>
                    <Tap style={[s.primaryButton, { flex: 0.85 }]} onPress={acceptSite}>
                      <AppText style={[s.buttonLabel, { color: colors.background }]}>Accept</AppText>
                    </Tap>
                    <Tap
                      style={[s.secondaryButton, { flex: 1.35 }]}
                      onPress={() => {
                        setAlternative((current) => !current);
                        setAccepted(false);
                        setSiteError(false);
                      }}
                    >
                      <AppText style={[s.buttonLabel, { color: colors.secondary }]}>See alternatives</AppText>
                    </Tap>
                  </View>
                </>
              )}
            </View>

            <View style={s.targets}>
              <View style={s.targetsHeading}>
                <View>
                  <SectionLabel>SUGGESTED TARGETS</SectionLabel>
                  <AppText style={s.targetsSubtitle}>Ranked for tonight&apos;s visibility</AppText>
                </View>
                <AppText style={s.plannedCount}>{selectedTargets.size} planned</AppText>
              </View>
              <View style={s.targetList}>
                {SUGGESTED_TARGETS.map((target, index) => {
                  const selected = selectedTargets.has(target.id);
                  return (
                    <View key={target.id} style={[s.targetRow, index < SUGGESTED_TARGETS.length - 1 && s.divider]}>
                      <TargetThumb kind={target.thumbnail} />
                      <AppText style={s.rank}>{index + 1}</AppText>
                      <View style={s.flex}>
                        <AppText style={s.targetName} numberOfLines={1}>
                          {target.name}
                        </AppText>
                        <AppText style={s.targetMeta} numberOfLines={1}>
                          {target.type} · {target.window}
                        </AppText>
                      </View>
                      <AppText style={s.visibility}>{target.visibility}%</AppText>
                      <Tap
                        style={[s.targetAdd, selected && s.targetAddSelected]}
                        hitSlop={8}
                        accessibilityLabel={selected ? `Remove ${target.name} from plan` : `Add ${target.name} to plan`}
                        onPress={() => toggleTarget(target.id)}
                      >
                        <Icon icon={selected ? Check : Plus} size={15} color={selected ? colors.background : colors.textMuted} />
                      </Tap>
                    </View>
                  );
                })}
              </View>
            </View>

            <Tap style={s.sitesShortcut} onPress={openSites}>
              <Icon icon={MapPinned} size={17} color={colors.primary} />
              <AppText style={s.sitesShortcutLabel}>Browse My Sites</AppText>
              <Icon icon={ChevronRight} size={16} color={colors.textMuted} />
            </Tap>
          </ScrollView>

          <View style={[s.footer, { paddingBottom: Math.max(16, insets.bottom) }]}>
            <Tap style={s.saveButton} onPress={savePlan}>
              <Icon icon={Telescope} size={17} color={colors.background} />
              <AppText style={s.saveLabel}>Save plan · {selectedTargets.size} targets</AppText>
            </Tap>
          </View>

          {toastVisible && (
            <Animated.View entering={FadeInDown.duration(200)} exiting={FadeOut} style={[s.toast, { bottom: 84 + insets.bottom }]} accessibilityRole="alert">
              <Icon icon={Download} size={15} color={colors.primary} />
              <AppText style={s.toastLabel}>Plan saved, available offline</AppText>
            </Animated.View>
          )}
        </Gradient>
      </View>
    </Modal>
  );
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    flex: { flex: 1, minWidth: 0 },
    divider: { borderBottomWidth: 1, borderBottomColor: c.line },
    backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0, 0, 0, 0.56)" },
    sheet: {
      flex: 1,
      paddingTop: 10,
      overflow: "hidden",
      borderWidth: 1,
      borderBottomWidth: 0,
      borderColor: c.line,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
    },
    handle: { width: 38, height: 4, alignSelf: "center", marginBottom: 8, borderRadius: 999, backgroundColor: alpha(c.textMuted, 0.4) },
    header: { flexDirection: "row", alignItems: "center", paddingTop: 8, paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: c.line },
    title: { ...font(26, 650, { tracking: -0.04, leading: 1.1 }), marginTop: 4 },
    date: { ...font(10), marginTop: 5, color: c.textMuted },
    close: {
      width: 36,
      height: 36,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 18,
      backgroundColor: alpha(c.background, 0.18),
    },
    scroll: { paddingTop: 14, paddingHorizontal: 20, paddingBottom: 22 },
    conditionGrid: { flexDirection: "row", overflow: "hidden", borderWidth: 1, borderColor: c.line, borderRadius: 17, backgroundColor: alpha(c.background, 0.2) },
    condition: { flex: 1, minWidth: 0, alignItems: "center", paddingTop: 11, paddingHorizontal: 4, paddingBottom: 10 },
    conditionDivider: { borderRightWidth: 1, borderRightColor: c.line },
    conditionLabel: { ...font(7), marginTop: 6, color: c.textMuted },
    conditionValue: { ...font(9, 600), marginTop: 3, maxWidth: "100%" },
    recommendation: {
      marginTop: 13,
      padding: 16,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: alpha(c.primary, 0.35),
      borderRadius: 20,
      backgroundColor: c.surface,
    },
    recommendationAccepted: { borderColor: alpha(c.primary, 0.6) },
    recommendationHeading: { flexDirection: "row", alignItems: "center", gap: 10 },
    recommendationIcon: { width: 38, height: 38, alignItems: "center", justifyContent: "center", borderRadius: 13, backgroundColor: c.primary },
    recommendationSite: { ...font(15, 650, { tracking: -0.02 }), marginTop: 4 },
    acceptedMessage: { marginTop: 14 },
    body: { ...font(11, 400, { leading: 1.55 }), color: c.textMuted },
    inlineLink: { minHeight: 44, marginTop: 4, flexDirection: "row", alignItems: "center", gap: 5, alignSelf: "flex-start" },
    inlineLinkLabel: { ...font(10, 600), color: c.primary },
    route: { marginTop: 15, flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 11, borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.line },
    routeCell: { minWidth: 0, alignItems: "center", gap: 2 },
    routeValue: { ...font(11, 650) },
    routeLabel: { ...font(7), color: c.textMuted },
    bortle: { flexDirection: "row", justifyContent: "center", gap: 4 },
    strike: { textDecorationLine: "line-through" },
    bortleValue: { ...font(8, 650), color: c.primary },
    actions: { marginTop: 14, flexDirection: "row", gap: 8 },
    primaryButton: { minHeight: 44, alignItems: "center", justifyContent: "center", paddingHorizontal: 12, borderRadius: 999, backgroundColor: c.primary },
    secondaryButton: { minHeight: 44, alignItems: "center", justifyContent: "center", paddingHorizontal: 12, borderWidth: 1, borderColor: c.secondary, borderRadius: 999 },
    buttonLabel: { ...font(12, 650) },
    targets: { marginTop: 24 },
    targetsHeading: { marginBottom: 10, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
    targetsSubtitle: { ...font(9), marginTop: 4, color: c.textMuted },
    plannedCount: { ...font(9, 600), color: c.primary },
    targetList: { overflow: "hidden", borderWidth: 1, borderColor: c.line, borderRadius: 20, backgroundColor: alpha(c.background, 0.18) },
    targetRow: { minHeight: 67, flexDirection: "row", alignItems: "center", gap: 9, paddingVertical: 9, paddingHorizontal: 10 },
    thumb: { width: 43, height: 43, overflow: "hidden", borderWidth: 1, borderColor: c.line, borderRadius: 13, backgroundColor: c.background },
    thumbStar: { position: "absolute", width: 1.4, height: 1.4, borderRadius: 1, backgroundColor: c.textPrimary },
    thumbCore: {
      flex: 1,
      margin: 12,
      borderRadius: 999,
      backgroundColor: c.secondary,
      shadowColor: c.secondary,
      shadowOpacity: 0.75,
      shadowRadius: 6,
    },
    ring: {
      position: "absolute",
      left: 6,
      right: 6,
      top: 19,
      height: 4,
      borderWidth: 1,
      borderColor: c.primary,
      borderRadius: 999,
      transform: [{ rotate: "-15deg" }],
    },
    clusterStar: { position: "absolute", width: 2.4, height: 2.4, borderRadius: 2, backgroundColor: c.primary },
    galaxy: {
      position: "absolute",
      top: 14,
      bottom: 14,
      left: 6,
      right: 6,
      borderRadius: 999,
      backgroundColor: c.tertiary,
      transform: [{ rotate: "-25deg" }],
    },
    remnant: {
      position: "absolute",
      top: 10,
      bottom: 10,
      left: 10,
      right: 10,
      borderWidth: 2,
      borderStyle: "dotted",
      borderColor: c.secondary,
      borderRadius: 999,
    },
    rank: { ...font(9, 600), width: 13, color: c.textMuted, textAlign: "center" },
    targetName: { ...font(11, 600) },
    targetMeta: { ...font(7.5), marginTop: 4, color: c.textMuted },
    visibility: { ...font(9, 650), color: c.primary },
    targetAdd: {
      width: 30,
      height: 30,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 15,
      backgroundColor: alpha(c.surface, 0.7),
    },
    targetAddSelected: { borderColor: c.primary, backgroundColor: c.primary },
    sitesShortcut: {
      minHeight: 44,
      marginTop: 13,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingHorizontal: 14,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 15,
      backgroundColor: alpha(c.background, 0.16),
    },
    sitesShortcutLabel: { ...font(10), flex: 1, color: c.textMuted },
    footer: { paddingTop: 12, paddingHorizontal: 20, borderTopWidth: 1, borderTopColor: c.line, backgroundColor: alpha(c.surface, 0.96) },
    saveButton: { minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 999, backgroundColor: c.primary },
    saveLabel: { ...font(12, 650), color: c.background },
    toast: {
      position: "absolute",
      alignSelf: "center",
      minHeight: 40,
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
      paddingHorizontal: 15,
      borderWidth: 1,
      borderColor: alpha(c.primary, 0.45),
      borderRadius: 999,
      backgroundColor: mix(c.surfaceStrong, c.background, 0.96),
      shadowColor: c.black,
      shadowOpacity: 0.42,
      shadowRadius: 15,
      shadowOffset: { width: 0, height: 12 },
    },
    toastLabel: { ...font(10, 600) },
  });
