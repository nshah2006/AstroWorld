import { useRouter } from "expo-router";
import { Check } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { font, type Palette, useStyles, useTheme } from "@/theme";
import { AppText, Icon, Tap } from "@/ui/primitives";

/** Unticked by default, with both documents one tap away. */
export function TermsCheckbox({
  checked,
  onChange,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const router = useRouter();
  return (
    <View>
      <Tap
        style={s.row}
        hitSlop={0}
        disabled={disabled}
        accessibilityRole="checkbox"
        accessibilityState={{ checked, disabled }}
        onPress={() => onChange(!checked)}
      >
        <View style={[s.box, checked && s.boxChecked]}>
          {checked && <Icon icon={Check} size={15} color={colors.background} />}
        </View>
        <AppText style={s.label}>I have read and agree to the Terms of Service and Privacy Policy.</AppText>
      </Tap>
      <View style={s.links}>
        <Tap style={s.link} hitSlop={0} accessibilityRole="link" onPress={() => router.push("/legal/terms")}>
          <AppText style={s.linkLabel}>Read the terms</AppText>
        </Tap>
        <Tap style={s.link} hitSlop={0} accessibilityRole="link" onPress={() => router.push("/legal/privacy")}>
          <AppText style={s.linkLabel}>Read the privacy policy</AppText>
        </Tap>
      </View>
    </View>
  );
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    row: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 12 },
    box: {
      width: 24,
      height: 24,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1.5,
      borderColor: c.textMuted,
      borderRadius: 7,
    },
    boxChecked: { borderColor: c.primary, backgroundColor: c.primary },
    label: { ...font(12, 400, { leading: 1.45 }), flex: 1 },
    links: { flexDirection: "row", flexWrap: "wrap", columnGap: 20, paddingLeft: 36 },
    link: { minHeight: 44, justifyContent: "center" },
    linkLabel: { ...font(12, 600), color: c.primary },
  });
