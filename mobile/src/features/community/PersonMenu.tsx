import { Check, ChevronRight, Flag, UserX, X } from "lucide-react-native";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { useBlock, useReport } from "@/data";
import { useConnectivity } from "@/state/connectivity";
import { alpha, font, type Palette, useStyles, useTheme } from "@/theme";
import { AppText, Icon, Tap } from "@/ui/primitives";
import { SectionLabel, Sheet } from "@/ui/shared";

/** Who the menu is about, and the post it was opened from, if any. */
export type MenuTarget = { authorId: string; name: string; postId?: string };

const REASONS = [
  "Spam or advertising",
  "Harassment or hate",
  "Violent or sexual content",
  "Someone else’s photo or work",
  "False or misleading",
  "Something else",
];

/** One line that says why something didn't happen. */
export function ActionNote({ children }: { children: string }) {
  const s = useStyles(createStyles);
  return (
    <AppText style={s.note} accessibilityRole="alert" accessibilityLiveRegion="polite">
      {children}
    </AppText>
  );
}

/** Stands in for a blocked person's content, with the way back. */
export function BlockedNotice({ name, block }: { name: string; block: ReturnType<typeof useBlock> }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const { isOnline } = useConnectivity();
  const disabled = !isOnline || block.pending;
  return (
    <View style={s.notice}>
      <Icon icon={UserX} size={22} color={colors.secondary} />
      <AppText style={s.noticeTitle}>{block.pending ? `Blocking ${name}…` : `You blocked ${name}`}</AppText>
      <AppText style={s.noticeCopy}>
        You won’t see their posts or replies. They aren’t told, and they may still see yours. There is no list of blocked people yet, so if
        this was a mistake, undo it before you leave.
      </AppText>
      <Tap style={[s.undo, disabled && s.disabled]} disabled={disabled} accessibilityState={{ disabled }} onPress={block.toggle}>
        <AppText style={s.undoLabel}>Undo block</AppText>
      </Tap>
      {!isOnline && <ActionNote>You’re offline. Reconnect to undo this.</ActionNote>}
      {block.failed && <ActionNote>Couldn’t undo the block. Try again.</ActionNote>}
    </View>
  );
}

/** Report a post or a person, or block the person. Mount it only while it is open. */
export function PersonMenu({ target, onClose }: { target: MenuTarget; onClose: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const { isOnline } = useConnectivity();
  const block = useBlock(target.authorId);
  const report = useReport();
  const [reporting, setReporting] = useState<"post" | "profile" | null>(null);
  const [reason, setReason] = useState("");
  const cannotSend = !isOnline || !reason || report.pending;

  const title = !reporting ? target.name : reporting === "post" ? "Report this post" : `Report ${target.name}`;
  const rows = [
    ...(target.postId ? [{ label: "Report this post", icon: Flag, onPress: () => setReporting("post") }] : []),
    { label: `Report ${target.name}`, icon: Flag, onPress: () => setReporting("profile") },
    { label: `Block ${target.name}`, icon: UserX, onPress: block.toggle },
  ];

  return (
    <Sheet visible onClose={onClose}>
      <View style={s.heading}>
        <View style={s.headingText}>
          <SectionLabel>COMMUNITY</SectionLabel>
          <AppText style={s.title} numberOfLines={2}>
            {title}
          </AppText>
        </View>
        <Tap style={s.close} accessibilityLabel="Close" onPress={onClose}>
          <Icon icon={X} size={18} color={colors.textMuted} />
        </Tap>
      </View>

      {block.blocked ? (
        <BlockedNotice name={target.name} block={block} />
      ) : report.sent ? (
        <View style={s.notice} accessibilityLiveRegion="polite">
          <Icon icon={Check} size={22} color={colors.primary} />
          <AppText style={s.noticeTitle}>Report recorded</AppText>
          <AppText style={s.noticeCopy}>Thanks for looking out for other observers. You can also block someone to stop seeing them.</AppText>
        </View>
      ) : reporting ? (
        <ScrollView style={s.list}>
          {REASONS.map((option) => (
            <Tap
              key={option}
              style={s.row}
              accessibilityRole="radio"
              accessibilityState={{ checked: option === reason }}
              onPress={() => setReason(option)}
            >
              <AppText style={[s.rowLabel, option === reason && { color: colors.primary }]}>{option}</AppText>
              {option === reason && <Icon icon={Check} size={16} color={colors.primary} />}
            </Tap>
          ))}
          <Tap
            style={[s.submit, cannotSend && s.disabled]}
            disabled={cannotSend}
            accessibilityState={{ disabled: cannotSend, busy: report.pending }}
            onPress={() => report.send(reporting, reporting === "post" ? target.postId! : target.authorId, reason)}
          >
            <AppText style={s.submitLabel}>{report.pending ? "Sending…" : "Send report"}</AppText>
          </Tap>
          {!isOnline && <ActionNote>You’re offline. Reconnect to send this report.</ActionNote>}
          {report.failed && <ActionNote>Couldn’t send the report. Your choice is still here, try again.</ActionNote>}
        </ScrollView>
      ) : (
        <View style={s.list}>
          {rows.map(({ label, icon, onPress }) => (
            <Tap key={label} style={[s.row, !isOnline && s.disabled]} disabled={!isOnline} accessibilityState={{ disabled: !isOnline }} onPress={onPress}>
              <Icon icon={icon} size={17} color={colors.textMuted} />
              <AppText style={s.rowLabel}>{label}</AppText>
              {icon === Flag && <Icon icon={ChevronRight} size={15} color={colors.textMuted} />}
            </Tap>
          ))}
          {!isOnline && <ActionNote>You’re offline. Reconnect to report or block.</ActionNote>}
          {block.failed && <ActionNote>{`Couldn’t block ${target.name}. Try again.`}</ActionNote>}
        </View>
      )}
    </Sheet>
  );
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    note: { ...font(9, 500, { leading: 1.45 }), marginTop: 10, color: c.secondary },
    notice: {
      marginTop: 16,
      alignItems: "center",
      padding: 22,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 20,
      backgroundColor: alpha(c.surface, 0.62),
    },
    noticeTitle: { ...font(12, 650), marginTop: 10, textAlign: "center" },
    noticeCopy: { ...font(9, 400, { leading: 1.55 }), maxWidth: 290, marginTop: 6, color: c.textMuted, textAlign: "center" },
    undo: {
      minHeight: 44,
      marginTop: 14,
      justifyContent: "center",
      paddingHorizontal: 18,
      borderWidth: 1,
      borderColor: c.secondary,
      borderRadius: 999,
    },
    undoLabel: { ...font(10, 650), color: c.secondary },
    disabled: { opacity: 0.5 },
    heading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
    headingText: { flex: 1 },
    title: { ...font(20, 650, { tracking: -0.035 }), marginTop: 4 },
    close: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: c.line, borderRadius: 22 },
    list: { marginTop: 12 },
    row: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 10, borderBottomWidth: 1, borderBottomColor: c.line },
    rowLabel: { ...font(12), flex: 1 },
    submit: { minHeight: 44, marginTop: 14, alignItems: "center", justifyContent: "center", borderRadius: 999, backgroundColor: c.primary },
    submitLabel: { ...font(10, 650), color: c.background },
  });
