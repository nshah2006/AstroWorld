import {
  CalendarDays,
  Check,
  ChevronRight,
  CloudAlert,
  type LucideIcon,
  MoonStar,
  NotebookPen,
  Plus,
  RefreshCw,
  Search,
  Telescope,
  WifiOff,
  X,
} from "lucide-react-native";
import { useState } from "react";
import { ScrollView, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  type CelestialObject,
  getMoonIllumination,
  type ListStatus,
  matchesObject,
  type ObservationSession,
  parseObservedAt,
  type SavedSite,
  saveSession,
  SEEING_LEVELS,
  toDateInput,
  toTimeInput,
  useCelestialObjects,
  useGear,
  useRejectedCount,
  useSavedSites,
  useSessions,
} from "@/data";
import { ShellHeader } from "@/shell/ShellHeader";
import { ShellScreen, TAB_BAR_CLEARANCE } from "@/shell/ShellScreen";
import { useConnectivity } from "@/state/connectivity";
import { alpha, font, type Palette, useStyles, useTheme } from "@/theme";
import { ListStateBoundary } from "@/ui/ListStateBoundary";
import { AppText, Gradient, Icon, Tap } from "@/ui/primitives";
import { SectionLabel, SelectField, SuccessOrbit, TextField } from "@/ui/shared";
import { AddGear } from "./AddGear";

type LogView = "landing" | "form" | "success";
type Tone = "teal" | "violet" | "blue";

/** Accent per session card, cycling in order (Figma). */
const SESSION_TONES: Tone[] = ["teal", "violet", "blue"];
const SESSIONS_PER_PAGE = 20;
const MAX_OBJECT_CHIPS = 40;
const NOT_NOTED = "Not noted";
const OTHER_PLACE = "Somewhere else";
const CLOUD_LEVELS = [0, 25, 50, 75, 100];
const GEAR_DETAIL: Partial<Record<ListStatus, string>> = {
  loading: "Loading your gear…",
  offline: "Your gear hasn’t reached this device yet",
  error: "Couldn’t read your gear on this device",
};
const DATE_ERROR = "Use a date like 2026-01-24 and a 24-hour time like 20:45, not in the future.";

function toneColor(colors: Palette, tone: Tone) {
  return tone === "violet" ? colors.secondary : tone === "blue" ? colors.tertiary : colors.primary;
}

function toggleIn<T>(set: Set<T>, value: T) {
  const next = new Set(set);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
}

function SyncNote() {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const { syncState, queuedItems } = useConnectivity();
  const offline = syncState === "offline";
  const tone = offline ? colors.secondary : colors.primary;
  const label =
    syncState === "synced" ? "Synced" : queuedItems > 0 ? `${queuedItems} waiting to sync` : offline ? "Offline" : "Syncing";
  return (
    <View style={[s.syncNote, { borderColor: alpha(tone, 0.35), backgroundColor: alpha(tone, 0.07) }]}>
      <Icon icon={offline ? WifiOff : syncState === "synced" ? Check : RefreshCw} size={13} color={tone} />
      <AppText style={[s.syncNoteText, { color: tone }]}>{label}</AppText>
    </View>
  );
}

/** Quiet panel for something the person should know but doesn't have to act on. */
function Notice({ icon, title, children }: { icon: LucideIcon; title: string; children: string }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  return (
    <View style={s.notice} accessibilityRole="alert">
      <Icon icon={icon} size={15} color={colors.secondary} />
      <View style={s.noticeText}>
        <AppText style={s.noticeTitle}>{title}</AppText>
        <AppText style={s.noticeCopy}>{children}</AppText>
      </View>
    </View>
  );
}

function SessionCard({ session, tone: toneName }: { session: ObservationSession; tone: Tone }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const tone = toneColor(colors, toneName);
  const count = session.objects.length;
  return (
    <Gradient colors={colors.surfaceGradient} angle={145} style={s.sessionCard}>
      <View style={[s.dateBlock, { backgroundColor: alpha(tone, 0.06) }]}>
        <Icon icon={CalendarDays} size={16} color={tone} />
        <AppText style={[s.dateText, { color: tone }]}>{session.date}</AppText>
      </View>
      <View style={s.sessionContent}>
        <AppText style={s.sessionLocation} numberOfLines={1}>
          {session.location || "Location not noted"}
        </AppText>
        <AppText style={s.sessionCount}>
          {count} {count === 1 ? "object" : "objects"} observed
        </AppText>
        {count > 0 && (
          <View style={s.sessionObjects}>
            {session.objects.map((object, index) => (
              <AppText key={`${object}-${index}`} style={s.sessionObject}>
                {object}
              </AppText>
            ))}
          </View>
        )}
        {session.gear !== "" && (
          <View style={s.sessionDetail}>
            <Icon icon={Telescope} size={13} color={colors.primary} />
            <AppText style={s.sessionDetailText}>{session.gear}</AppText>
          </View>
        )}
        {session.conditions !== "" && (
          <View style={s.sessionDetail}>
            <Icon icon={MoonStar} size={13} color={colors.primary} />
            <AppText style={s.sessionDetailText}>{session.conditions}</AppText>
          </View>
        )}
        {session.notes !== "" && (
          <View style={s.sessionDetail}>
            <Icon icon={NotebookPen} size={13} color={colors.primary} />
            <AppText style={s.sessionDetailText}>{session.notes}</AppText>
          </View>
        )}
      </View>
    </Gradient>
  );
}

function LandingView({ onNewSession }: { onNewSession: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const sessions = useSessions();
  const rejected = useRejectedCount();
  const [shown, setShown] = useState(SESSIONS_PER_PAGE);
  return (
    <ShellScreen title="Observation Log">
      <View style={s.landingHeading}>
        <View style={s.flex}>
          <SectionLabel>FIELD NOTES</SectionLabel>
          <AppText style={s.intro}>A quiet record of your nights under the stars.</AppText>
        </View>
        <SyncNote />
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

      {rejected > 0 && (
        <View style={s.landingNotice}>
          <Notice icon={CloudAlert} title={`${rejected} ${rejected === 1 ? "record" : "records"} couldn’t be synced`}>
            The server didn’t accept them, so they may be missing from your log and from other devices. A copy stays on
            this device unless someone else signs in here.
          </Notice>
        </View>
      )}

      <View style={s.listHeading}>
        <SectionLabel>PAST SESSIONS</SectionLabel>
        {sessions.items.length > 0 && <AppText style={s.listCount}>{sessions.items.length} total</AppText>}
      </View>
      <ListStateBoundary
        count={sessions.items.length}
        status={sessions.status}
        onRetry={sessions.retry}
        emptyTitle="No sessions yet"
        emptyMessage="Your first night will appear here as soon as you save it, with or without a connection."
      >
        <View style={s.sessionList} accessibilityLabel="Past observation sessions">
          {sessions.items.slice(0, shown).map((session, index) => (
            <SessionCard key={session.id} session={session} tone={SESSION_TONES[index % SESSION_TONES.length]} />
          ))}
        </View>
        {sessions.items.length > shown && (
          <Tap style={s.loadMore} onPress={() => setShown((count) => count + SESSIONS_PER_PAGE)}>
            <AppText style={s.loadMoreLabel}>Load more</AppText>
          </Tap>
        )}
      </ListStateBoundary>
    </ShellScreen>
  );
}

function FormSection({ children }: { children: React.ReactNode }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  return (
    <Gradient colors={colors.surfaceGradient} angle={145} style={s.formSection}>
      {children}
    </Gradient>
  );
}

function SectionHeading({ label, detail, action }: { label: string; detail: string; action?: React.ReactNode }) {
  const s = useStyles(createStyles);
  return (
    <View style={s.sectionHeading}>
      <View style={s.flex}>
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
    <Tap style={s.pillAction} hitSlop={8} onPress={onPress}>
      {icon && <Icon icon={icon} size={13} color={colors.primary} />}
      <AppText style={s.pillActionLabel}>{label}</AppText>
    </Tap>
  );
}

function ObjectPicker({ selected, onToggle }: { selected: Map<string, string>; onToggle: (object: CelestialObject) => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const catalog = useCelestialObjects();
  const [query, setQuery] = useState("");
  const matches = catalog.items.filter((object) => !selected.has(object.id) && matchesObject(object, query));
  // Selected ones stay in front, so a search never hides what is about to be saved.
  const chips = [...catalog.items.filter((object) => selected.has(object.id)), ...matches.slice(0, MAX_OBJECT_CHIPS)];

  return (
    <FormSection>
      <SectionHeading label="OBJECTS OBSERVED" detail={`${selected.size} selected`} />
      {catalog.items.length === 0 ? (
        <View style={s.catalogMissing}>
          <ListStateBoundary
            count={0}
            skeletons={1}
            status={catalog.status}
            onRetry={catalog.retry}
            emptyTitle="Object catalog not here yet"
            emptyMessage="It hasn’t reached this device. Objects will appear here once it syncs."
          >
            {null}
          </ListStateBoundary>
          <AppText style={s.hint}>You can still save this session: write what you observed in the notes.</AppText>
        </View>
      ) : (
        <>
          <View style={s.objectSearch}>
            <Icon icon={Search} size={16} color={colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search by name or catalog number"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Search celestial objects"
              autoCorrect={false}
              keyboardAppearance="dark"
              returnKeyType="search"
              style={s.objectSearchInput}
            />
            {query.length > 0 && (
              <Tap style={s.clearSearch} hitSlop={9} accessibilityLabel="Clear search" onPress={() => setQuery("")}>
                <Icon icon={X} size={14} color={colors.textMuted} />
              </Tap>
            )}
          </View>
          <ScrollView style={s.chipScroller} nestedScrollEnabled keyboardShouldPersistTaps="handled">
            <View style={s.chips}>
              {chips.map((object) => {
                const isSelected = selected.has(object.id);
                return (
                  <Tap
                    key={object.id}
                    style={[s.chip, isSelected && s.chipSelected]}
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => onToggle(object)}
                  >
                    {isSelected && <Icon icon={Check} size={12} color={colors.primary} />}
                    <AppText style={[s.chipLabel, isSelected && { color: colors.primary }]}>{object.name}</AppText>
                  </Tap>
                );
              })}
            </View>
          </ScrollView>
          {matches.length === 0 && query !== "" && <AppText style={s.hint}>No match in the catalog on this device.</AppText>}
          {matches.length > MAX_OBJECT_CHIPS && (
            <AppText style={s.hint}>
              Showing the {MAX_OBJECT_CHIPS} brightest of {matches.length}. Search to narrow it down.
            </AppText>
          )}
        </>
      )}
    </FormSection>
  );
}

function GearPicker({ selected, onToggle }: { selected: Set<string>; onToggle: (id: string) => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const { items: gear, status } = useGear();
  const [adding, setAdding] = useState(false);

  return (
    <FormSection>
      <SectionHeading
        label="EQUIPMENT USED"
        detail={GEAR_DETAIL[status] ?? (gear.length === 0 ? "No gear saved yet" : `${selected.size} selected`)}
        action={
          <PillAction label={adding ? "Close" : "Add equipment"} icon={adding ? X : Plus} onPress={() => setAdding((open) => !open)} />
        }
      />
      {adding && (
        <AddGear
          onAdded={(id) => {
            onToggle(id);
            setAdding(false);
          }}
        />
      )}
      {gear.length > 0 && (
        <View style={s.gearPicker}>
          {gear.map((item) => {
            const isSelected = selected.has(item.id);
            return (
              <Tap
                key={item.id}
                style={[s.gearOption, isSelected && s.gearOptionSelected]}
                accessibilityState={{ selected: isSelected }}
                onPress={() => onToggle(item.id)}
              >
                <View style={s.gearIcon}>
                  <Icon icon={Telescope} size={16} color={colors.primary} />
                </View>
                <View style={s.flex}>
                  <AppText style={s.gearName} numberOfLines={1}>
                    {item.name}
                  </AppText>
                  <AppText style={s.gearType} numberOfLines={1}>
                    {item.type}
                  </AppText>
                </View>
                <View style={[s.gearCheck, isSelected && s.gearCheckSelected]}>
                  {isSelected && <Icon icon={Check} size={13} color={colors.background} />}
                </View>
              </Tap>
            );
          })}
        </View>
      )}
    </FormSection>
  );
}

const siteLabel = (site: SavedSite) => (site.location ? `${site.name}, ${site.location}` : site.name);

function SessionForm({ onCancel, onSaved }: { onCancel: () => void; onSaved: (objects: string[]) => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { syncState } = useConnectivity();
  const { items: sites } = useSavedSites();
  const [date, setDate] = useState(() => toDateInput(new Date()));
  const [time, setTime] = useState(() => toTimeInput(new Date()));
  const [site, setSite] = useState<SavedSite | null>(null);
  const [location, setLocation] = useState("");
  const [seeing, setSeeing] = useState(NOT_NOTED);
  const [clouds, setClouds] = useState(NOT_NOTED);
  /** Catalog id → name. */
  const [objects, setObjects] = useState(() => new Map<string, string>());
  const [gearIds, setGearIds] = useState(() => new Set<string>());
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const observedAt = parseObservedAt(date, time, new Date());
  // The post bar floats just above the tab bar (Figma `.post-button-wrap`, sticky at bottom 82px).
  const postBarBottom = Math.max(10, insets.bottom) + 76 + 6;

  const toggleObject = ({ id, name }: CelestialObject) =>
    setObjects((current) => {
      const next = new Map(current);
      if (!next.delete(id)) next.set(id, name);
      return next;
    });

  const save = async () => {
    if (!observedAt) return setError(DATE_ERROR);
    setSaving(true);
    setError("");
    try {
      await saveSession({
        observedAt,
        location,
        site,
        conditions: {
          moonIllumination: getMoonIllumination(observedAt),
          seeing: seeing === NOT_NOTED ? undefined : SEEING_LEVELS.indexOf(seeing) + 1,
          cloudCover: clouds === NOT_NOTED ? undefined : parseInt(clouds, 10) / 100,
        },
        notes,
        objectIds: [...objects.keys()],
        gearIds: [...gearIds],
      });
      onSaved([...objects.values()]);
    } catch {
      setError("Couldn’t save this session on your device. Everything you entered is still here; try again.");
      setSaving(false);
    }
  };

  return (
    <View style={s.fill}>
      <ShellHeader title="Observation Log" />
      <ScrollView
        contentContainerStyle={[s.formContent, { paddingBottom: postBarBottom + 130 }]}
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
          <SyncNote />
        </View>

        <View style={s.form}>
          <FormSection>
            <SectionHeading
              label="CONDITIONS"
              detail={observedAt ? `Moon ${Math.round(getMoonIllumination(observedAt) * 100)}% illuminated` : DATE_ERROR}
            />
            <View style={s.editGrid}>
              <View style={s.editRow}>
                <TextField label="Date" value={date} onChangeText={setDate} placeholder="2026-01-24" autoCorrect={false} />
                <TextField label="Time (24 h)" value={time} onChangeText={setTime} placeholder="20:45" autoCorrect={false} />
              </View>
              {sites.length > 0 && (
                <SelectField
                  label="Site"
                  value={site ? siteLabel(site) : OTHER_PLACE}
                  options={[OTHER_PLACE, ...sites.map(siteLabel)]}
                  onChange={(label) => {
                    const next = sites.find((candidate) => siteLabel(candidate) === label) ?? null;
                    setSite(next);
                    setLocation(next?.name ?? "");
                  }}
                />
              )}
              {!site && (
                <TextField label="Location · a general area is enough" value={location} onChangeText={setLocation} placeholder="Cedar Hill, TX" />
              )}
              <View style={s.editRow}>
                <SelectField label="Seeing" value={seeing} options={[NOT_NOTED, ...SEEING_LEVELS]} onChange={setSeeing} />
                <SelectField
                  label="Cloud cover"
                  value={clouds}
                  options={[NOT_NOTED, ...CLOUD_LEVELS.map((level) => `${level}%`)]}
                  onChange={setClouds}
                />
              </View>
            </View>
          </FormSection>

          <ObjectPicker selected={objects} onToggle={toggleObject} />
          <GearPicker selected={gearIds} onToggle={(id) => setGearIds((current) => toggleIn(current, id))} />

          <FormSection>
            <SectionLabel>NOTES · OPTIONAL</SectionLabel>
            <TextInput
              multiline
              numberOfLines={5}
              value={notes}
              onChangeText={setNotes}
              placeholder="Seeing details, impressions, sketches to revisit…"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Notes"
              keyboardAppearance="dark"
              style={s.notes}
            />
          </FormSection>

          {syncState === "offline" && (
            <Notice icon={WifiOff} title="You’re offline">
              Saving works as usual. The session stays on this device and syncs when you’re connected.
            </Notice>
          )}
        </View>
      </ScrollView>

      <View style={[s.postBar, { bottom: postBarBottom }]}>
        <Tap
          style={[s.postButton, saving && s.busy]}
          disabled={saving}
          accessibilityState={{ disabled: saving, busy: saving }}
          onPress={save}
        >
          <AppText style={s.postButtonLabel}>{saving ? "Saving…" : "Save session"}</AppText>
        </Tap>
        {error !== "" ? (
          <AppText style={[s.postBarNote, s.errorText]} accessibilityRole="alert">
            {error}
          </AppText>
        ) : (
          <AppText style={s.postBarNote}>Saved on this device first, then synced</AppText>
        )}
      </View>
    </View>
  );
}

function SuccessView({ objects, onDone }: { objects: string[]; onDone: () => void }) {
  const s = useStyles(createStyles);
  const names = objects.length > 3 ? `${objects.slice(0, 2).join(", ")} and ${objects.length - 2} more` : objects.join(", ");
  return (
    <ShellScreen title="Observation Log" scroll={false}>
      <View style={s.success}>
        <SuccessOrbit iconSize={29} />
        <SectionLabel>SESSION SAVED</SectionLabel>
        <AppText style={s.successTitle}>A good night, logged.</AppText>
        <AppText style={s.successCopy}>
          {names ? `Your observation of ${names} is in your field log.` : "Your session is in your field log."}
        </AppText>
        <View style={s.successSync}>
          <SyncNote />
        </View>
        <Tap style={s.doneButton} onPress={onDone}>
          <AppText style={s.doneLabel}>Back to log</AppText>
        </Tap>
      </View>
    </ShellScreen>
  );
}

export function LogScreen() {
  const [view, setView] = useState<LogView>("landing");
  const [savedObjects, setSavedObjects] = useState<string[]>([]);

  if (view === "form") {
    return (
      <SessionForm
        onCancel={() => setView("landing")}
        onSaved={(objects) => {
          setSavedObjects(objects);
          setView("success");
        }}
      />
    );
  }
  if (view === "success") return <SuccessView objects={savedObjects} onDone={() => setView("landing")} />;
  return <LandingView onNewSession={() => setView("form")} />;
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
    landingNotice: { marginTop: 14 },
    loadMore: {
      minHeight: 44,
      marginTop: 14,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: alpha(c.primary, 0.32),
      borderRadius: 999,
    },
    loadMoreLabel: { ...font(10, 650), color: c.primary },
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
    sessionDetail: { marginTop: 9, flexDirection: "row", alignItems: "flex-start", gap: 5 },
    sessionDetailText: { ...font(8, 400, { leading: 1.45 }), flex: 1, color: c.textMuted },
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
    catalogMissing: { marginTop: 12 },
    hint: { ...font(9, 400, { leading: 1.45 }), marginTop: 10, color: c.textMuted },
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
    chipScroller: { maxHeight: 160, marginTop: 10 },
    chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
    chip: {
      minHeight: 32,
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
    notice: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 9,
      padding: 12,
      borderWidth: 1,
      borderColor: alpha(c.secondary, 0.35),
      borderRadius: 15,
      backgroundColor: alpha(c.secondary, 0.07),
    },
    noticeText: { flex: 1, gap: 3 },
    noticeTitle: { ...font(9, 700), color: c.secondary },
    noticeCopy: { ...font(8, 400, { leading: 1.45 }), color: c.textMuted },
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
    busy: { opacity: 0.6 },
    errorText: { ...font(9, 500, { leading: 1.4 }), color: c.secondary },
    postButtonLabel: { ...font(12, 700), color: c.background },
    postBarNote: { ...font(7), marginTop: 7, color: c.textMuted, textAlign: "center" },
    success: { flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 30, paddingHorizontal: 30, paddingBottom: TAB_BAR_CLEARANCE },
    successTitle: { ...font(25, 650, { tracking: -0.04, leading: 1.15 }), marginTop: 10, textAlign: "center" },
    successCopy: { ...font(11, 400, { leading: 1.65 }), maxWidth: 275, marginTop: 12, color: c.textMuted, textAlign: "center" },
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
