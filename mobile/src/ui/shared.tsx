import { Check, ChevronDown, ChevronLeft, CloudOff } from "lucide-react-native";
import { type ReactNode, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  type TextInputProps,
  View,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useConnectivity } from "@/state/connectivity";
import { alpha, font, type Palette, useStyles, useTheme } from "@/theme";
import { AppText, Gradient, Icon, Tap } from "./primitives";

/** Figma `.section-label`. */
export function SectionLabel({ children, color }: { children: ReactNode; color?: string }) {
  const s = useStyles(createStyles);
  return <AppText style={[s.sectionLabel, color ? { color } : null]}>{children}</AppText>;
}

/** Figma initials avatar (`.message-avatar`, `.seller-avatar`, `.post-avatar`). */
export function InitialsAvatar({
  initials,
  size = 40,
  tone = "primary",
  fontSize,
}: {
  initials: string;
  size?: number;
  tone?: "primary" | "secondary";
  fontSize?: number;
}) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const start = tone === "secondary" ? colors.secondary : colors.primary;
  return (
    <Gradient
      colors={[start, colors.tertiary]}
      angle={145}
      style={[s.avatar, { width: size, height: size, borderRadius: size / 2 }]}
    >
      <AppText style={[s.avatarLabel, fontSize ? { fontSize } : null]}>{initials}</AppText>
    </Gradient>
  );
}

/** Figma `.community-subheader`: round back button + eyebrow + title. */
export function SubHeader({ eyebrow, title, onBack }: { eyebrow: string; title: string; onBack: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  return (
    <View style={s.subHeader}>
      <Tap style={s.roundButton} accessibilityLabel="Back" onPress={onBack}>
        <Icon icon={ChevronLeft} size={19} color={colors.textMuted} />
      </Tap>
      <View style={s.subHeaderText}>
        <SectionLabel>{eyebrow}</SectionLabel>
        <AppText style={s.subHeaderTitle}>{title}</AppText>
      </View>
    </View>
  );
}

/** Figma `<QueuedSyncLabel>`: "Will sync" while offline, "Synced" once back online. */
export function QueuedSyncLabel() {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const { isOnline } = useConnectivity();
  const tone = isOnline ? colors.primary : colors.secondary;
  return (
    <View style={[s.syncLabel, { borderColor: alpha(tone, isOnline ? 0.32 : 0.38), backgroundColor: alpha(tone, 0.07) }]}>
      <Icon icon={isOnline ? Check : CloudOff} size={11} color={tone} />
      <AppText style={[s.syncLabelText, { color: tone }]}>{isOnline ? "Synced" : "Will sync"}</AppText>
    </View>
  );
}

/** Figma `.success-orbit`: filled check badge with a tilted orbit ring. */
export function SuccessOrbit({ iconSize = 28 }: { iconSize?: number }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  return (
    <View style={s.successOrbit}>
      <View style={s.successRing} />
      <Icon icon={Check} size={iconSize} color={colors.background} />
    </View>
  );
}

/** Bottom sheet with Figma's handle, gradient surface, and dimmed backdrop. */
export function Sheet({
  visible,
  onClose,
  children,
  maxHeight = "88%",
  style,
}: {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  maxHeight?: ViewStyle["maxHeight"];
  style?: ViewStyle;
}) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.backdrop} onPress={onClose} accessibilityLabel="Close">
        <Pressable onPress={(event) => event.stopPropagation()} style={{ maxHeight }}>
          <Gradient
            colors={colors.surfaceGradient}
            angle={145}
            style={[s.sheet, { paddingBottom: Math.max(24, insets.bottom) }, style]}
          >
            <View style={s.handle} />
            {children}
          </Gradient>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** Native stand-in for an HTML `<select>`: a field that opens an option sheet. */
export function SelectField({
  label,
  value,
  options,
  placeholder = "Select",
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={s.field}>
      <AppText style={s.fieldLabel}>{label}</AppText>
      <Tap style={[s.input, s.selectInput]} accessibilityLabel={`${label}: ${value || placeholder}`} onPress={() => setOpen(true)}>
        <AppText style={[s.inputText, !value && { color: colors.textMuted }]} numberOfLines={1}>
          {value || placeholder}
        </AppText>
        <Icon icon={ChevronDown} size={14} color={colors.textMuted} />
      </Tap>
      <Sheet visible={open} onClose={() => setOpen(false)}>
        <SectionLabel>{label.toUpperCase()}</SectionLabel>
        <ScrollView style={s.optionList}>
          {options.map((option) => (
            <Tap
              key={option}
              style={s.option}
              accessibilityState={{ selected: option === value }}
              onPress={() => {
                onChange(option);
                setOpen(false);
              }}
            >
              <AppText style={[s.optionText, option === value && { color: colors.primary }]}>{option}</AppText>
              {option === value && <Icon icon={Check} size={16} color={colors.primary} />}
            </Tap>
          ))}
        </ScrollView>
      </Sheet>
    </View>
  );
}

/** Labelled text input matching Figma form fields. */
export function TextField({ label, style, ...props }: TextInputProps & { label?: string }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const input = (
    <TextInput
      placeholderTextColor={colors.textMuted}
      keyboardAppearance="dark"
      {...props}
      style={[s.input, s.inputText, props.multiline && s.textArea, style]}
    />
  );
  if (!label) return input;
  return (
    <View style={s.field}>
      <AppText style={s.fieldLabel}>{label}</AppText>
      {input}
    </View>
  );
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    sectionLabel: { ...font(10, 600, { tracking: 0.17, leading: 1.2 }), color: c.textMuted },
    avatar: { alignItems: "center", justifyContent: "center" },
    avatarLabel: { ...font(10, 700), color: c.background },
    subHeader: { marginBottom: 13, flexDirection: "row", alignItems: "center", gap: 10 },
    subHeaderText: { gap: 3 },
    subHeaderTitle: { ...font(15, 650) },
    roundButton: {
      width: 38,
      height: 38,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 19,
      backgroundColor: alpha(c.surface, 0.75),
    },
    syncLabel: {
      alignSelf: "flex-start",
      minHeight: 22,
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 7,
      borderWidth: 1,
      borderRadius: 999,
    },
    syncLabelText: { ...font(7, 650) },
    backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0, 0, 0, 0.64)" },
    sheet: {
      paddingTop: 10,
      paddingHorizontal: 20,
      borderWidth: 1,
      borderBottomWidth: 0,
      borderColor: c.line,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
    },
    handle: {
      width: 38,
      height: 4,
      alignSelf: "center",
      marginBottom: 20,
      borderRadius: 999,
      backgroundColor: alpha(c.textMuted, 0.4),
    },
    field: { flex: 1, gap: 6 },
    fieldLabel: { ...font(8), color: c.textMuted },
    input: {
      minWidth: 0,
      minHeight: 44,
      paddingHorizontal: 10,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 12,
      backgroundColor: alpha(c.background, 0.2),
    },
    inputText: { ...font(9), color: c.textPrimary },
    textArea: { minHeight: 100, paddingTop: 10, textAlignVertical: "top" },
    selectInput: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6 },
    optionList: { marginTop: 10, maxHeight: 360 },
    option: {
      minHeight: 48,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      borderBottomWidth: 1,
      borderBottomColor: c.line,
    },
    optionText: { ...font(12) },
    successOrbit: {
      width: 76,
      height: 76,
      marginBottom: 24,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: alpha(c.primary, 0.45),
      borderRadius: 38,
      backgroundColor: c.primary,
      shadowColor: c.primary,
      shadowOpacity: 0.18,
      shadowRadius: 18,
    },
    successRing: {
      position: "absolute",
      top: -8,
      left: -8,
      right: -8,
      bottom: -8,
      borderWidth: 1,
      borderColor: alpha(c.secondary, 0.28),
      borderRadius: 999,
      transform: [{ rotate: "-22deg" }, { scaleY: 0.45 }],
    },
  });
