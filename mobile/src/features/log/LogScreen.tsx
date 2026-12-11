import * as ImagePicker from "expo-image-picker";
import {
  CalendarDays,
  Camera,
  Check,
  ChevronRight,
  Clock,
  Cloud,
  type LucideIcon,
  MapPin,
  MoonStar,
  NotebookPen,
  Plus,
  Search,
  Telescope,
  WifiOff,
  X,
} from "lucide-react-native";
import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ShellHeader } from "@/shell/ShellHeader";
import { ShellScreen, TAB_BAR_CLEARANCE } from "@/shell/ShellScreen";
import { useConnectivity } from "@/state/connectivity";
import { alpha, font, mix, type Palette, useStyles, useTheme } from "@/theme";
import { ListStateBoundary } from "@/ui/ListStateBoundary";
import { AppText, Gradient, Icon, Tap } from "@/ui/primitives";
import { QueuedSyncLabel, SectionLabel, SuccessOrbit, TextField } from "@/ui/shared";
import { Toggle } from "@/ui/Toggle";

type LogView = "landing" | "form" | "success";
type Tone = "teal" | "violet" | "blue";

const SESSIONS: { id: number; date: string; location: string; objects: string[]; gear: string; color: Tone }[] = [
  {
    id: 1,
    date: "JAN 18, 2026",
    location: "Cedar Hill Overlook",
    objects: ["Orion Nebula", "Jupiter", "Sirius"],
    gear: "8″ Dobsonian · 25mm Plössl",
    color: "teal",
  },
  {
    id: 2,
    date: "JAN 07, 2026",
    location: "Ray Roberts Lake",
    objects: ["Pleiades", "Andromeda Galaxy"],
    gear: "70mm Refractor · 10×50 Binoculars",
    color: "violet",
  },
  {
    id: 3,
    date: "DEC 22, 2025",
    location: "Trinity River Audubon",
    objects: ["Saturn", "Double Cluster"],
    gear: "Celestron NexStar 6SE",
    color: "blue",
  },
];

const CELESTIAL_OBJECTS = [
  "Orion Nebula",
  "Jupiter",
  "The Pleiades",
  "Andromeda Galaxy",
  "Mars",
  "Crab Nebula",
  "Double Cluster",
  "Sirius",
  "Saturn",
  "Whirlpool Galaxy",
  "Ring Nebula",
  "Beehive Cluster",
];

const SAVED_GEAR = [
  { id: "dob", name: "Orion SkyQuest 8″", type: "Dobsonian telescope" },
  { id: "refractor", name: "AstroView 70mm", type: "Refractor" },
  { id: "binos", name: "Nikon Aculon 10×50", type: "Binoculars" },
  { id: "eyepiece", name: "25mm Plössl", type: "Eyepiece" },
];

const CONDITIONS: { icon: LucideIcon; label: string; value: string }[] = [
  { icon: CalendarDays, label: "Date", value: "Jan 24" },
  { icon: Clock, label: "Time", value: "8:45 PM" },
  { icon: MapPin, label: "Location", value: "Irving" },
  { icon: MoonStar, label: "Moon", value: "31%" },
  { icon: Telescope, label: "Seeing", value: "Good" },
  { icon: Cloud, label: "Clouds", value: "14%" },
];

function toneColor(colors: Palette, tone: Tone) {
  return tone === "violet" ? colors.secondary : tone === "blue" ? colors.tertiary : colors.primary;
}

function toggleIn<T>(set: Set<T>, value: T) {
  const next = new Set(set);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
}

function SyncNote({ online }: { online: boolean }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const tone = online ? colors.primary : colors.secondary;
  return (
    <View style={[s.syncNote, { borderColor: alpha(tone, online ? 0.32 : 0.38), backgroundColor: alpha(tone, online ? 0.07 : 0.08) }]}>
      <Icon icon={online ? Check : WifiOff} size={13} color={tone} />
      <AppText style={[s.syncNoteText, { color: tone }]}>{online ? "Offline-ready" : "Will sync when connected"}</AppText>
    </View>
  );
}

function SessionCard({ session }: { session: (typeof SESSIONS)[number] }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const tone = toneColor(colors, session.color);
  return (
    <Gradient colors={colors.surfaceGradient} angle={145} style={s.sessionCard}>
      <View style={[s.dateBlock, { backgroundColor: alpha(tone, 0.06) }]}>
        <Icon icon={CalendarDays} size={16} color={tone} />
        <AppText style={[s.dateText, { color: tone }]}>{session.date}</AppText>
      </View>
      <View style={s.sessionContent}>
        <View style={s.sessionHeading}>
          <View style={s.flex}>
            <AppText style={s.sessionLocation} numberOfLines={1}>
              {session.location}
            </AppText>
            <AppText style={s.sessionCount}>{session.objects.length} objects observed</AppText>
          </View>
          <Icon icon={ChevronRight} size={18} color={colors.textMuted} />
        </View>
        <View style={s.sessionObjects}>
          {session.objects.map((object) => (
            <AppText key={object} style={s.sessionObject}>
              {object}
            </AppText>
          ))}
        </View>
        <View style={s.sessionGear}>
          <Icon icon={Telescope} size={13} color={colors.primary} />
          <AppText style={s.sessionGearText} numberOfLines={1}>
            {session.gear}
          </AppText>
        </View>
      </View>
    </Gradient>
  );
}

function LandingView({ online, onNewSession }: { online: boolean; onNewSession: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  return (
    <ShellScreen title="Observation Log">
      <View style={s.landingHeading}>
        <View style={s.flex}>
          <SectionLabel>FIELD NOTES</SectionLabel>
          <AppText style={s.intro}>A quiet record of your nights under the stars.</AppText>
        </View>
        <SyncNote online={online} />
      </View>

      <Tap style={s.newSession} onPress={onNewSession}>
        <View style={s.newSessionIcon}>
          <Icon icon={Plus} size={20} color={colors.background} />
        </View>
        <View style={s.newSessionText}>
          <AppText style={s.newSessionTitle}>New session</AppText>
          <AppText style={s.newSessionCopy}>Log tonight&apos;s observations</AppText>
        </View>
        <Icon icon={ChevronRight} size={19} color={colors.background} />
      </Tap>

      <View style={s.listHeading}>
        <SectionLabel>PAST SESSIONS</SectionLabel>
        <AppText style={s.listCount}>12 total</AppText>
      </View>
      <ListStateBoundary count={SESSIONS.length}>
        <View style={s.sessionList} accessibilityLabel="Past observation sessions">
          {SESSIONS.map((session) => (
            <SessionCard key={session.id} session={session} />
          ))}
        </View>
      </ListStateBoundary>
    </ShellScreen>
  );
}

function FormSection({ children, conditions = false }: { children: React.ReactNode; conditions?: boolean }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  return (
    <Gradient colors={colors.surfaceGradient} angle={145} style={s.formSection}>
      {conditions && (
        <Gradient
          colors={[alpha(colors.primary, 0.08), alpha(colors.primary, 0)]}
          locations={[0, 0.48]}
          angle={145}
          style={StyleSheet.absoluteFill}
        />
      )}
      {children}
    </Gradient>
  );
}

function SectionHeading({ label, detail, action }: { label: string; detail: string; action?: React.ReactNode }) {
  const s = useStyles(createStyles);
  return (
    <View style={s.sectionHeading}>
      <View>
        <SectionLabel>{label}</SectionLabel>
        <AppText style={s.sectionDetail}>{detail}</AppText>
      </View>
      {action}
    </View>
  );
}

function PillAction({ label, icon, onPress }: { label: string; icon?: LucideIcon; onPress: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  return (
    <Tap style={s.pillAction} onPress={onPress}>
      {icon && <Icon icon={icon} size={13} color={colors.primary} />}
      <AppText style={s.pillActionLabel}>{label}</AppText>
    </Tap>
  );
}

function SessionForm({ online, onCancel, onSuccess }: { online: boolean; onCancel: () => void; onSuccess: (shared: boolean) => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { queueItem } = useConnectivity();
  const [conditionsEditing, setConditionsEditing] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedObjects, setSelectedObjects] = useState(() => new Set(["Orion Nebula", "Jupiter"]));
  const [selectedGear, setSelectedGear] = useState(() => new Set(["dob"]));
  const [gearPickerOpen, setGearPickerOpen] = useState(false);
  const [share, setShare] = useState(true);
  const [photoName, setPhotoName] = useState("");
  const filteredObjects = useMemo(
    () => CELESTIAL_OBJECTS.filter((object) => object.toLowerCase().includes(query.toLowerCase())),
    [query],
  );
  // The post bar floats just above the tab bar (Figma `.post-button-wrap`, sticky at bottom 82px).
  const postBarBottom = Math.max(10, insets.bottom) + 76 + 6;

  const pickPhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"] });
      if (!result.canceled) setPhotoName(result.assets[0].fileName ?? "Observation photo");
    } catch (error) {
      console.warn("Photo picker failed", error);
    }
  };

  return (
    <View style={s.fill}>
      <ShellHeader title="Observation Log" />
      <ScrollView
        contentContainerStyle={[s.formContent, { paddingBottom: postBarBottom + 110 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={s.formTop}>
          <Tap style={s.closeButton} accessibilityLabel="Cancel new session" onPress={onCancel}>
            <Icon icon={X} size={17} color={colors.textMuted} />
          </Tap>
          <View style={s.flex}>
            <SectionLabel>NEW SESSION</SectionLabel>
            <AppText style={s.formTitle}>Log your night</AppText>
          </View>
          <SyncNote online={online} />
        </View>

        <View style={s.form}>
          <FormSection conditions>
            <SectionHeading
              label="CONDITIONS"
              detail="Auto-populated for Irving, TX"
              action={<PillAction label={conditionsEditing ? "Done" : "Edit"} onPress={() => setConditionsEditing((v) => !v)} />}
            />
            {conditionsEditing ? (
              <View style={s.editGrid}>
                <View style={s.editRow}>
                  <TextField label="Date" defaultValue="2026-01-24" />
                  <TextField label="Time" defaultValue="8:45 PM" />
                </View>
                <TextField label="Location" defaultValue="Irving, TX" />
              </View>
            ) : (
              <View style={s.conditions}>
                {CONDITIONS.map((condition) => (
                  <View key={condition.label} style={s.condition}>
                    <Icon icon={condition.icon} size={15} color={colors.primary} />
                    <View style={s.flex}>
                      <AppText style={s.conditionLabel} numberOfLines={1}>
                        {condition.label}
                      </AppText>
                      <AppText style={s.conditionValue} numberOfLines={1}>
                        {condition.value}
                      </AppText>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </FormSection>

          <FormSection>
            <SectionHeading label="OBJECTS OBSERVED" detail={`${selectedObjects.size} selected`} />
            <View style={s.objectSearch}>
              <Icon icon={Search} size={16} color={colors.textMuted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Search celestial database"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="Search celestial database"
                returnKeyType="search"
                style={s.objectSearchInput}
              />
              {query.length > 0 && (
                <Tap style={s.clearSearch} accessibilityLabel="Clear search" onPress={() => setQuery("")}>
                  <Icon icon={X} size={14} color={colors.textMuted} />
                </Tap>
              )}
            </View>
            <ScrollView style={s.chipScroller} nestedScrollEnabled>
              <View style={s.chips}>
                {filteredObjects.map((object) => {
                  const selected = selectedObjects.has(object);
                  return (
                    <Tap
                      key={object}
                      style={[s.chip, selected && s.chipSelected]}
                      accessibilityState={{ selected }}
                      onPress={() => setSelectedObjects((current) => toggleIn(current, object))}
                    >
                      {selected && <Icon icon={Check} size={12} color={colors.primary} />}
                      <AppText style={[s.chipLabel, selected && { color: colors.primary }]}>{object}</AppText>
                    </Tap>
                  );
                })}
              </View>
            </ScrollView>
          </FormSection>

          <FormSection>
            <SectionHeading
              label="EQUIPMENT USED"
              detail={`${selectedGear.size} items selected`}
              action={<PillAction label="Add equipment" icon={Plus} onPress={() => setGearPickerOpen((v) => !v)} />}
            />
            {gearPickerOpen ? (
              <View style={s.gearPicker}>
                {SAVED_GEAR.map((gear) => {
                  const selected = selectedGear.has(gear.id);
                  return (
                    <Tap
                      key={gear.id}
                      style={[s.gearOption, selected && s.gearOptionSelected]}
                      accessibilityState={{ selected }}
                      onPress={() => setSelectedGear((current) => toggleIn(current, gear.id))}
                    >
                      <View style={s.gearIcon}>
                        <Icon icon={Telescope} size={16} color={colors.primary} />
                      </View>
                      <View style={s.flex}>
                        <AppText style={s.gearName} numberOfLines={1}>{gear.name}</AppText>
                        <AppText style={s.gearType} numberOfLines={1}>{gear.type}</AppText>
                      </View>
                      <View style={[s.gearCheck, selected && s.gearCheckSelected]}>
                        {selected && <Icon icon={Check} size={13} color={colors.background} />}
                      </View>
                    </Tap>
                  );
                })}
              </View>
            ) : (
              <View style={s.selectedGear}>
                {SAVED_GEAR.filter((gear) => selectedGear.has(gear.id)).map((gear) => (
                  <View key={gear.id} style={s.selectedGearChip}>
                    <Icon icon={Telescope} size={12} color={colors.primary} />
                    <AppText style={s.chipLabel}>{gear.name}</AppText>
                  </View>
                ))}
              </View>
            )}
          </FormSection>

          <FormSection>
            <SectionLabel>NOTES · OPTIONAL</SectionLabel>
            <TextInput
              multiline
              numberOfLines={5}
              placeholder="Seeing details, impressions, sketches to revisit…"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Notes"
              style={s.notes}
            />
          </FormSection>

          <FormSection>
            <SectionLabel>PHOTOS</SectionLabel>
            <Tap style={[s.photoUpload, photoName ? s.photoUploadDone : null]} accessibilityLabel="Add an observation photo" onPress={pickPhoto}>
              <Icon icon={photoName ? Check : Camera} size={photoName ? 21 : 22} color={photoName ? colors.primary : colors.textMuted} />
              <AppText style={s.photoTitle} numberOfLines={1}>
                {photoName || "Add an observation photo"}
              </AppText>
              <AppText style={s.photoCopy}>{photoName ? "Stored locally until sync" : "Choose from library or take a photo"}</AppText>
            </Tap>
          </FormSection>

          <Gradient colors={colors.surfaceGradient} angle={145} style={s.shareRow}>
            <View style={s.shareLeft}>
              <View style={s.shareIcon}>
                <Icon icon={NotebookPen} size={17} color={colors.secondary} />
              </View>
              <View style={s.shareText}>
                <AppText style={s.shareTitle}>Share to community</AppText>
                <AppText style={s.shareCopy}>Post to the regional feed</AppText>
              </View>
            </View>
            <Toggle value={share} onChange={setShare} label="Share to community" />
          </Gradient>

          {!online && (
            <View style={s.offlineNote} accessibilityRole="alert">
              <Icon icon={WifiOff} size={15} color={colors.secondary} />
              <View style={s.offlineNoteText}>
                <AppText style={s.offlineNoteTitle}>You&apos;re offline</AppText>
                <AppText style={s.offlineNoteCopy}>This session is saved on this device. Will sync when connected.</AppText>
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      <View style={[s.postBar, { bottom: postBarBottom }]}>
        <Tap
          style={s.postButton}
          onPress={() => {
            if (!online) queueItem();
            onSuccess(share);
          }}
        >
          <AppText style={s.postButtonLabel}>Post session</AppText>
          <Icon icon={ChevronRight} size={17} color={colors.background} />
        </Tap>
        <AppText style={s.postBarNote}>{online ? "Saved locally first, then synced securely" : "Will sync when connected"}</AppText>
      </View>
    </View>
  );
}

function SuccessView({ shared, online, onDone }: { shared: boolean; online: boolean; onDone: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  return (
    <ShellScreen title="Observation Log" scroll={false}>
      <View style={s.success}>
        <SuccessOrbit iconSize={29} />
        <SectionLabel>SESSION SAVED</SectionLabel>
        <AppText style={s.successTitle}>A good night, logged.</AppText>
        <AppText style={s.successCopy}>
          Your observation of Orion Nebula and Jupiter has been added to your field log.
        </AppText>
        {shared && (
          <View style={s.sharedConfirmation}>
            <Icon icon={NotebookPen} size={16} color={colors.secondary} />
            <View style={s.sharedText}>
              <AppText style={s.sharedTitle}>{online ? "Shared to your regional feed" : "Ready to share"}</AppText>
              <AppText style={s.sharedCopy}>
                {online ? "Astronomers near Irving can now see it." : "Will sync when connected."}
              </AppText>
            </View>
          </View>
        )}
        {!online && (
          <View style={s.successSync}>
            <SyncNote online={false} />
            <QueuedSyncLabel />
          </View>
        )}
        <Tap style={s.doneButton} onPress={onDone}>
          <AppText style={s.doneLabel}>Back to log</AppText>
        </Tap>
      </View>
    </ShellScreen>
  );
}

export function LogScreen() {
  const { isOnline } = useConnectivity();
  const [view, setView] = useState<LogView>("landing");
  const [shared, setShared] = useState(true);

  if (view === "form") {
    return (
      <SessionForm
        online={isOnline}
        onCancel={() => setView("landing")}
        onSuccess={(shouldShare) => {
          setShared(shouldShare);
          setView("success");
        }}
      />
    );
  }
  if (view === "success") {
    return <SuccessView shared={shared} online={isOnline} onDone={() => setView("landing")} />;
  }
  return <LandingView online={isOnline} onNewSession={() => setView("form")} />;
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    fill: { flex: 1 },
    flex: { flex: 1, minWidth: 0 },
    syncNote: {
      minHeight: 26,
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 9,
      borderWidth: 1,
      borderRadius: 999,
    },
    syncNoteText: { ...font(8, 600) },
    landingHeading: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 },
    intro: { ...font(12, 400, { leading: 1.5 }), maxWidth: 220, marginTop: 7, color: c.textMuted },
    newSession: {
      minHeight: 78,
      marginTop: 18,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingHorizontal: 17,
      borderRadius: 20,
      backgroundColor: c.primary,
      shadowColor: c.primary,
      shadowOpacity: 0.15,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 14 },
    },
    newSessionIcon: {
      width: 40,
      height: 40,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: alpha(c.background, 0.16),
      borderRadius: 14,
      backgroundColor: alpha(c.background, 0.1),
    },
    newSessionText: { flex: 1, gap: 3 },
    newSessionTitle: { ...font(14, 700), color: c.background },
    newSessionCopy: { ...font(9, 500), color: c.background, opacity: 0.72 },
    listHeading: { marginTop: 28, marginBottom: 11, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    listCount: { ...font(9), color: c.textMuted },
    sessionList: { gap: 11 },
    sessionCard: { flexDirection: "row", overflow: "hidden", borderWidth: 1, borderColor: c.line, borderRadius: 20 },
    dateBlock: {
      width: 62,
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      paddingVertical: 10,
      paddingHorizontal: 7,
      borderRightWidth: 1,
      borderRightColor: c.line,
    },
    dateText: { ...font(7, 650, { tracking: 0.05, leading: 1.35 }), maxWidth: 45, textAlign: "center" },
    sessionContent: { flex: 1, minWidth: 0, paddingTop: 13, paddingHorizontal: 13, paddingBottom: 12 },
    sessionHeading: { flexDirection: "row", alignItems: "center", gap: 5 },
    sessionLocation: { ...font(12, 650) },
    sessionCount: { ...font(8), marginTop: 3, color: c.textMuted },
    sessionObjects: { marginTop: 10, flexDirection: "row", flexWrap: "wrap", gap: 5 },
    sessionObject: {
      ...font(7),
      paddingVertical: 4,
      paddingHorizontal: 7,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 999,
      color: c.textMuted,
      backgroundColor: alpha(c.background, 0.14),
    },
    sessionGear: { marginTop: 10, flexDirection: "row", alignItems: "center", gap: 5 },
    sessionGearText: { ...font(8), flex: 1, color: c.textMuted },
    formContent: { paddingTop: 8, paddingHorizontal: 20 },
    formTop: { marginBottom: 14, flexDirection: "row", alignItems: "center", gap: 9 },
    closeButton: {
      width: 34,
      height: 34,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 17,
      backgroundColor: alpha(c.surface, 0.75),
    },
    formTitle: { ...font(18, 650, { tracking: -0.03 }), marginTop: 3 },
    form: { gap: 12 },
    formSection: { padding: 15, overflow: "hidden", borderWidth: 1, borderColor: c.line, borderRadius: 20 },
    sectionHeading: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 10 },
    sectionDetail: { ...font(8), marginTop: 4, color: c.textMuted },
    pillAction: {
      minHeight: 28,
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 9,
      borderWidth: 1,
      borderColor: alpha(c.primary, 0.32),
      borderRadius: 999,
      backgroundColor: alpha(c.primary, 0.06),
    },
    pillActionLabel: { ...font(8, 600), color: c.primary },
    editGrid: { marginTop: 13, gap: 8 },
    editRow: { flexDirection: "row", gap: 8 },
    conditions: {
      marginTop: 13,
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 1,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 15,
      backgroundColor: c.line,
    },
    condition: {
      width: "33%",
      flexGrow: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingVertical: 9,
      paddingHorizontal: 7,
      backgroundColor: mix(c.surface, c.background, 0.94),
    },
    conditionLabel: { ...font(7), color: c.textMuted },
    conditionValue: { ...font(9, 600) },
    objectSearch: {
      minHeight: 44,
      marginTop: 12,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingHorizontal: 11,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 13,
      backgroundColor: alpha(c.background, 0.22),
    },
    objectSearchInput: { ...font(10), flex: 1, minHeight: 44, color: c.textPrimary },
    clearSearch: { width: 26, height: 26, alignItems: "center", justifyContent: "center" },
    chipScroller: { maxHeight: 120, marginTop: 10 },
    chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    chip: {
      minHeight: 29,
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 9,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 999,
      backgroundColor: alpha(c.background, 0.15),
    },
    chipSelected: { borderColor: alpha(c.primary, 0.42), backgroundColor: alpha(c.primary, 0.08) },
    chipLabel: { ...font(8), color: c.textMuted },
    gearPicker: { marginTop: 12, gap: 7 },
    gearOption: {
      minHeight: 51,
      flexDirection: "row",
      alignItems: "center",
      gap: 9,
      paddingVertical: 7,
      paddingHorizontal: 9,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 14,
      backgroundColor: alpha(c.background, 0.18),
    },
    gearOptionSelected: { borderColor: alpha(c.primary, 0.35) },
    gearIcon: {
      width: 32,
      height: 32,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 10,
      backgroundColor: alpha(c.primary, 0.08),
    },
    gearName: { ...font(9, 600) },
    gearType: { ...font(7), marginTop: 3, color: c.textMuted },
    gearCheck: {
      width: 22,
      height: 22,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 11,
    },
    gearCheckSelected: { borderColor: c.primary, backgroundColor: c.primary },
    selectedGear: { marginTop: 11, flexDirection: "row", flexWrap: "wrap", gap: 6 },
    selectedGearChip: {
      minHeight: 29,
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 9,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 999,
      backgroundColor: alpha(c.background, 0.15),
    },
    notes: {
      ...font(10, 400, { leading: 1.5 }),
      minHeight: 98,
      marginTop: 10,
      padding: 11,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 13,
      color: c.textPrimary,
      backgroundColor: alpha(c.background, 0.22),
      textAlignVertical: "top",
    },
    photoUpload: {
      minHeight: 112,
      marginTop: 11,
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: alpha(c.textMuted, 0.28),
      borderRadius: 15,
      backgroundColor: alpha(c.background, 0.15),
    },
    photoUploadDone: { borderColor: alpha(c.primary, 0.45) },
    photoTitle: { ...font(10, 600), maxWidth: 260 },
    photoCopy: { ...font(8), color: c.textMuted },
    shareRow: {
      minHeight: 68,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
      paddingVertical: 11,
      paddingHorizontal: 15,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 20,
    },
    shareLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
    shareIcon: {
      width: 36,
      height: 36,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 12,
      backgroundColor: alpha(c.secondary, 0.08),
    },
    shareText: { gap: 3 },
    shareTitle: { ...font(10, 600) },
    shareCopy: { ...font(8), color: c.textMuted },
    offlineNote: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 9,
      padding: 12,
      borderWidth: 1,
      borderColor: alpha(c.secondary, 0.35),
      borderRadius: 15,
      backgroundColor: alpha(c.secondary, 0.07),
    },
    offlineNoteText: { flex: 1, gap: 3 },
    offlineNoteTitle: { ...font(9, 700), color: c.secondary },
    offlineNoteCopy: { ...font(8, 400, { leading: 1.45 }), color: c.textMuted },
    postBar: {
      position: "absolute",
      left: 20,
      right: 20,
      zIndex: 3,
      padding: 10,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 20,
      backgroundColor: alpha(c.surface, 0.94),
      shadowColor: c.black,
      shadowOpacity: 0.42,
      shadowRadius: 17,
      shadowOffset: { width: 0, height: 12 },
    },
    postButton: {
      minHeight: 47,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
      borderRadius: 999,
      backgroundColor: c.primary,
    },
    postButtonLabel: { ...font(12, 700), color: c.background },
    postBarNote: { ...font(7), marginTop: 7, color: c.textMuted, textAlign: "center" },
    success: { flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 30, paddingHorizontal: 30, paddingBottom: TAB_BAR_CLEARANCE },
    successTitle: { ...font(25, 650, { tracking: -0.04, leading: 1.15 }), marginTop: 10, textAlign: "center" },
    successCopy: { ...font(11, 400, { leading: 1.65 }), maxWidth: 275, marginTop: 12, color: c.textMuted, textAlign: "center" },
    sharedConfirmation: {
      width: "100%",
      marginTop: 20,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 12,
      borderWidth: 1,
      borderColor: alpha(c.secondary, 0.3),
      borderRadius: 16,
      backgroundColor: alpha(c.secondary, 0.07),
    },
    sharedText: { flex: 1, gap: 3 },
    sharedTitle: { ...font(10, 600) },
    sharedCopy: { ...font(8), color: c.textMuted },
    successSync: { marginTop: 12, alignItems: "center", gap: 8 },
    doneButton: {
      minWidth: 150,
      minHeight: 44,
      marginTop: 22,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 19,
      borderRadius: 999,
      backgroundColor: c.primary,
    },
    doneLabel: { ...font(12, 650), color: c.background },
  });
