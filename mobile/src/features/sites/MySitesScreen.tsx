import { Check, MapPin, MapPinned, Navigation, Plus, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { ShellScreen } from "@/shell/ShellScreen";
import { addSite, getSuggestedSite, milesBetween, removeSite, usePlace, useSavedSites } from "@/data";
import { alpha, font, mix, type Palette, useStyles, useTheme } from "@/theme";
import { ListStateBoundary } from "@/ui/ListStateBoundary";
import { AppText, Gradient, Icon, Tap } from "@/ui/primitives";

const SUGGESTED_SITE = getSuggestedSite();

/** Figma `.site-map`: stylised map thumbnail (three tints, roads, a river, centred pin). */
function MapThumbnail({ index }: { index: number }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const backgrounds: [string, string][] = [
    [colors.surfaceStrong, mix(colors.tertiary, colors.surface, 0.2)],
    [mix(colors.primary, colors.surface, 0.16), colors.surfaceStrong],
    [mix(colors.secondary, colors.surface, 0.13), colors.surfaceStrong],
  ];
  const diagonal = [24, -18, 33][index];

  return (
    <Gradient colors={backgrounds[index]} angle={145} style={s.map}>
      <View style={[s.mapDiagonal, { transform: [{ rotate: `${90 - diagonal}deg` }] }]} />
      <View style={[s.road, { left: -15, top: 55, width: 160, transform: [{ rotate: "-17deg" }] }]} />
      <View style={[s.road, { left: 210, top: 35, width: 130, transform: [{ rotate: "28deg" }] }]} />
      <View style={s.river} />
      <View style={s.pin}>
        <Icon icon={MapPin} size={12} color={colors.background} />
      </View>
    </Gradient>
  );
}

export function MySitesScreen() {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const { items: sites, status, retry } = useSavedSites();
  const { place } = usePlace();
  const [showSuggestion, setShowSuggestion] = useState(false);
  /** The site whose removal is waiting for a second tap. */
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const isAdded = sites.some((site) => site.name === SUGGESTED_SITE.name && site.location === SUGGESTED_SITE.location);

  const run = async (write: Promise<void>, failure: string) => {
    setError("");
    try {
      await write;
    } catch {
      setError(failure);
    }
  };

  return (
    <ShellScreen title="My Sites" contentStyle={{ paddingTop: 20 }}>
      <View style={s.intro}>
        <View style={s.introText}>
          <AppText style={s.sectionLabel}>DARK SKY LOCATIONS</AppText>
          <AppText style={s.description}>Saved observing spots, ready when the skies clear.</AppText>
        </View>
        <Tap style={s.addButton} onPress={() => setShowSuggestion((current) => !current)}>
          <Icon icon={Plus} size={16} color={colors.background} />
          <AppText style={s.addButtonLabel}>Add site</AppText>
        </Tap>
      </View>

      {showSuggestion && (
        <View style={s.suggestion}>
          <View style={s.suggestionIcon}>
            <Icon icon={MapPinned} size={19} color={colors.primary} />
          </View>
          <View style={s.flex}>
            <AppText style={s.siteName} numberOfLines={1}>
              {SUGGESTED_SITE.name}
            </AppText>
            <AppText style={s.siteLocationText}>{SUGGESTED_SITE.location} · Bortle {SUGGESTED_SITE.bortle}</AppText>
          </View>
          <Tap
            style={[s.saveButton, isAdded && s.saveButtonDone]}
            disabled={isAdded}
            accessibilityLabel={isAdded ? "Saved" : "Save site"}
            onPress={() => run(addSite(SUGGESTED_SITE), "Couldn’t save this site on your device. Try again.")}
          >
            {isAdded ? (
              <Icon icon={Check} size={16} color={colors.background} />
            ) : (
              <AppText style={s.saveLabel}>Save</AppText>
            )}
          </Tap>
        </View>
      )}

      {error !== "" && (
        <AppText style={s.error} accessibilityRole="alert">
          {error}
        </AppText>
      )}

      <ListStateBoundary
        count={sites.length}
        status={status}
        onRetry={retry}
        emptyTitle="No saved sites"
        emptyMessage="Add a dark-sky location and it stays on this device, ready offline."
      >
        <View style={s.list} accessibilityLabel="Saved observing sites">
          {sites.map((site, index) => (
            <Gradient key={site.id} colors={colors.surfaceGradient} angle={145} style={s.card}>
              <MapThumbnail index={index % 3} />
              <View style={s.cardBody}>
                <View style={s.cardHeading}>
                  <View style={s.flex}>
                    <AppText style={s.siteName} numberOfLines={1}>
                      {site.name}
                    </AppText>
                    <View style={s.siteLocation}>
                      <Icon icon={MapPin} size={10} color={colors.textMuted} />
                      <AppText style={s.siteLocationText}>
                        {site.location}
                        {place.source !== "default" && ` · ${Math.round(milesBetween(place, site))} mi`}
                      </AppText>
                    </View>
                  </View>
                  <Tap
                    style={s.removeButton}
                    accessibilityLabel={`Remove ${site.name}`}
                    onPress={() => setRemovingId((current) => (current === site.id ? null : site.id))}
                  >
                    <Icon icon={Trash2} size={16} color={colors.textMuted} />
                  </Tap>
                </View>
                <View style={s.meta}>
                  {site.bortle !== null && <AppText style={s.bortle}>BORTLE {site.bortle}</AppText>}
                  <AppText style={s.metaText}>{site.lastVisited ? `Last visited ${site.lastVisited}` : "Not visited yet"}</AppText>
                </View>
                {removingId === site.id && (
                  <View style={s.confirm}>
                    <AppText style={s.confirmText}>Remove this site? Sessions logged here stay in your log.</AppText>
                    <Tap style={s.confirmButton} onPress={() => setRemovingId(null)}>
                      <AppText style={s.confirmLabel}>Keep</AppText>
                    </Tap>
                    <Tap
                      style={s.confirmButton}
                      onPress={() => run(removeSite(site.id), "Couldn’t remove this site. Try again.")}
                    >
                      <AppText style={[s.confirmLabel, { color: colors.secondary }]}>Remove</AppText>
                    </Tap>
                  </View>
                )}
              </View>
            </Gradient>
          ))}
        </View>
      </ListStateBoundary>

      <View style={s.offlineNote}>
        <Icon icon={Navigation} size={14} color={colors.primary} />
        <AppText style={s.offlineNoteText}>Saved sites are kept on this device and work offline.</AppText>
      </View>
    </ShellScreen>
  );
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    flex: { flex: 1, minWidth: 0 },
    sectionLabel: { ...font(10, 600, { tracking: 0.17, leading: 1.2 }), color: c.textMuted },
    intro: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
    introText: { flex: 1 },
    description: { ...font(12, 400, { leading: 1.5 }), maxWidth: 205, marginTop: 7, color: c.textMuted },
    addButton: {
      minHeight: 44,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 13,
      borderRadius: 999,
      backgroundColor: c.primary,
    },
    addButtonLabel: { ...font(10, 650), color: c.background },
    suggestion: {
      minHeight: 64,
      marginTop: 15,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 10,
      borderWidth: 1,
      borderColor: alpha(c.primary, 0.4),
      borderRadius: 17,
      backgroundColor: mix(c.primary, c.surface, 0.07),
    },
    suggestionIcon: {
      width: 38,
      height: 38,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 13,
      backgroundColor: alpha(c.primary, 0.1),
    },
    saveButton: {
      minWidth: 48,
      minHeight: 32,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 10,
      borderRadius: 999,
      backgroundColor: c.primary,
    },
    saveButtonDone: { opacity: 0.7 },
    saveLabel: { ...font(9, 650), color: c.background },
    error: { ...font(10, 500, { leading: 1.45 }), marginTop: 14, color: c.secondary },
    removeButton: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
    confirm: { marginTop: 10, flexDirection: "row", alignItems: "center", gap: 4 },
    confirmText: { ...font(9, 400, { leading: 1.45 }), flex: 1, color: c.textMuted },
    confirmButton: { minWidth: 56, minHeight: 44, alignItems: "center", justifyContent: "center" },
    confirmLabel: { ...font(10, 650), color: c.primary },
    list: { gap: 12, marginTop: 20 },
    card: { overflow: "hidden", borderWidth: 1, borderColor: c.line, borderRadius: 20 },
    map: { height: 105, overflow: "hidden" },
    mapDiagonal: {
      position: "absolute",
      left: "-50%",
      right: "-50%",
      top: "50%",
      height: 3,
      backgroundColor: alpha(c.textMuted, 0.18),
    },
    road: { position: "absolute", height: 1, backgroundColor: alpha(c.textMuted, 0.22) },
    river: {
      position: "absolute",
      width: 190,
      height: 18,
      right: -35,
      bottom: 10,
      borderTopWidth: 2,
      borderColor: alpha(c.tertiary, 0.45),
      borderRadius: 95,
      transform: [{ rotate: "-8deg" }],
    },
    pin: {
      position: "absolute",
      left: "52%",
      top: "49%",
      width: 28,
      height: 28,
      marginLeft: -14,
      marginTop: -14,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 3,
      borderColor: alpha(c.background, 0.55),
      borderRadius: 14,
      backgroundColor: c.primary,
      shadowColor: c.black,
      shadowOpacity: 0.28,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 4 },
    },
    cardBody: { padding: 14 },
    cardHeading: { flexDirection: "row", alignItems: "center" },
    siteName: { ...font(13, 650) },
    siteLocation: { marginTop: 4, flexDirection: "row", alignItems: "center", gap: 4 },
    siteLocationText: { ...font(9), color: c.textMuted },
    meta: { marginTop: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
    bortle: {
      ...font(8, 650, { tracking: 0.06 }),
      paddingVertical: 5,
      paddingHorizontal: 8,
      borderWidth: 1,
      borderColor: alpha(c.primary, 0.32),
      borderRadius: 999,
      color: c.primary,
    },
    metaText: { ...font(8), color: c.textMuted },
    offlineNote: { minHeight: 44, marginTop: 13, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 },
    offlineNoteText: { ...font(9), color: c.textMuted },
  });
