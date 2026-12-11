import { type Href, useRouter } from "expo-router";
import { Bell, ChevronRight, type LucideIcon, MapPin, Settings, Sparkles, X } from "lucide-react-native";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { alpha, font, type Palette, useStyles, useTheme } from "@/theme";
import { AppText, Gradient, Icon, Tap } from "@/ui/primitives";
import { ProfileAvatar } from "./ProfileAvatar";

const LINKS: { icon: LucideIcon; title: string; detail: string; href: Href; accent?: boolean }[] = [
  { icon: MapPin, title: "My Sites", detail: "Saved observing locations", href: "/sites" },
  { icon: Settings, title: "Settings", detail: "Theme, offline data, units, and account", href: "/settings" },
  { icon: Bell, title: "Notifications", detail: "Events, replies, market, and weather", href: "/notification-settings" },
  { icon: Sparkles, title: "Preview Perseids alert", detail: "Open the re-engagement flow", href: "/event", accent: true },
];

export function ProfileSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.backdrop} onPress={onClose} accessibilityLabel="Close profile">
        <Pressable onPress={(event) => event.stopPropagation()}>
          <Gradient
            colors={colors.surfaceGradient}
            angle={145}
            style={[s.sheet, { paddingBottom: Math.max(28, insets.bottom) }]}
          >
            <View style={s.handle} />
            <View style={s.sheetHeader}>
              <View>
                <AppText style={s.sectionLabel}>YOUR PROFILE</AppText>
                <AppText style={s.name}>Mira Vega</AppText>
              </View>
              <Tap style={s.closeButton} accessibilityLabel="Close profile" onPress={onClose}>
                <Icon icon={X} size={19} />
              </Tap>
            </View>
            <View style={s.summary}>
              <ProfileAvatar size={48} />
              <View>
                <AppText style={s.role}>Amateur astronomer</AppText>
                <AppText style={s.location}>Boulder, Colorado</AppText>
              </View>
              <View style={s.chevron}>
                <Icon icon={ChevronRight} size={20} color={colors.textMuted} />
              </View>
            </View>
            {LINKS.map((link) => (
              <Tap
                key={link.title}
                style={s.link}
                onPress={() => {
                  onClose();
                  router.navigate(link.href);
                }}
              >
                <Icon icon={link.icon} size={17} color={link.accent ? colors.secondary : colors.primary} />
                <View style={s.linkText}>
                  <AppText style={s.linkTitle}>{link.title}</AppText>
                  <AppText style={s.linkDetail}>{link.detail}</AppText>
                </View>
                <Icon icon={ChevronRight} size={18} color={link.accent ? colors.secondary : colors.primary} />
              </Tap>
            ))}
          </Gradient>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0, 0, 0, 0.66)" },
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
    sheetHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    sectionLabel: { ...font(10, 600, { tracking: 0.17, leading: 1.2 }), color: c.textMuted },
    name: { ...font(24, 650, { tracking: -0.03 }), marginTop: 5 },
    closeButton: {
      width: 38,
      height: 38,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 19,
      backgroundColor: alpha(c.surface, 0.82),
    },
    summary: {
      flexDirection: "row",
      alignItems: "center",
      gap: 13,
      marginTop: 22,
      padding: 15,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 20,
      backgroundColor: alpha(c.background, 0.22),
    },
    role: { ...font(13, 600) },
    location: { ...font(11), marginTop: 3, color: c.textMuted },
    chevron: { marginLeft: "auto" },
    link: {
      minHeight: 58,
      marginTop: 10,
      flexDirection: "row",
      alignItems: "center",
      gap: 11,
      paddingHorizontal: 15,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 18,
      backgroundColor: alpha(c.background, 0.22),
    },
    linkText: { flex: 1, gap: 3 },
    linkTitle: { ...font(12, 600) },
    linkDetail: { ...font(9), color: c.textMuted },
  });
