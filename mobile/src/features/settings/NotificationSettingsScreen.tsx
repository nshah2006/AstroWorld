import { CloudSun, MessageCircle, MoonStar, ShoppingBag } from "lucide-react-native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { ShellScreen } from "@/shell/ShellScreen";
import { alpha, font, type Palette, useStyles, useTheme } from "@/theme";
import { AppText, Gradient, Icon } from "@/ui/primitives";
import { Toggle } from "@/ui/Toggle";

const OPTIONS = [
  {
    id: "events",
    title: "Celestial events",
    description: "Meteor showers, eclipses, conjunctions, and visible passes.",
    icon: MoonStar,
    defaultValue: true,
  },
  {
    id: "replies",
    title: "Community replies",
    description: "Replies to your observations and discussion threads.",
    icon: MessageCircle,
    defaultValue: true,
  },
  {
    id: "market",
    title: "Marketplace messages",
    description: "New messages, offers, and updates on saved listings.",
    icon: ShoppingBag,
    defaultValue: true,
  },
  {
    id: "weather",
    title: "Weather alerts",
    description: "Clear-sky windows and meaningful forecast changes.",
    icon: CloudSun,
    defaultValue: false,
  },
];

export function NotificationSettingsScreen() {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const [values, setValues] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(OPTIONS.map((option) => [option.id, option.defaultValue])),
  );

  return (
    <ShellScreen title="Notifications">
      <AppText style={s.sectionLabel}>STAY IN THE LOOP</AppText>
      <AppText style={s.intro}>
        Choose the alerts that help you observe and connect. We keep notifications quiet and useful.
      </AppText>
      <Gradient colors={colors.surfaceGradient} angle={145} style={s.options}>
        {OPTIONS.map((option, index) => (
          <View key={option.id} style={[s.option, index < OPTIONS.length - 1 && s.optionDivider]}>
            <View style={s.optionIcon}>
              <Icon icon={option.icon} size={18} color={colors.primary} />
            </View>
            <View style={s.optionText}>
              <AppText style={s.optionTitle}>{option.title}</AppText>
              <AppText style={s.optionDescription}>{option.description}</AppText>
            </View>
            <Toggle
              value={values[option.id]}
              label={`Toggle ${option.title}`}
              onChange={(next) => setValues((current) => ({ ...current, [option.id]: next }))}
            />
          </View>
        ))}
      </Gradient>
      <AppText style={s.quietNote}>
        AstroWorld automatically pauses nonessential notifications during your active observing sessions.
      </AppText>
    </ShellScreen>
  );
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    sectionLabel: { ...font(10, 600, { tracking: 0.17, leading: 1.2 }), color: c.textMuted },
    intro: { ...font(11, 400, { leading: 1.6 }), maxWidth: 310, marginTop: 8, color: c.textMuted },
    options: { marginTop: 20, overflow: "hidden", borderWidth: 1, borderColor: c.line, borderRadius: 20 },
    option: { minHeight: 82, flexDirection: "row", alignItems: "center", gap: 11, padding: 13 },
    optionDivider: { borderBottomWidth: 1, borderBottomColor: c.line },
    optionIcon: {
      width: 39,
      height: 39,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 13,
      backgroundColor: alpha(c.primary, 0.08),
    },
    optionText: { flex: 1, minWidth: 0 },
    optionTitle: { ...font(10, 600) },
    optionDescription: { ...font(8, 400, { leading: 1.45 }), marginTop: 4, color: c.textMuted },
    quietNote: {
      ...font(8, 400, { leading: 1.5 }),
      marginTop: 12,
      padding: 12,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 15,
      color: c.textMuted,
      backgroundColor: alpha(c.surface, 0.6),
      textAlign: "center",
    },
  });
