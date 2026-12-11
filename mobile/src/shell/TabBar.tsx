import type { BottomTabBarProps } from "expo-router/js-tabs";
import { Compass, Home, type LucideIcon, NotebookPen, ShoppingBag, Telescope } from "lucide-react-native";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { alpha, font, type Palette, useStyles, useTheme } from "@/theme";
import { AppText, Icon, Tap } from "@/ui/primitives";
import { useTabBarVisibility } from "./tabBarVisibility";

const TABS: { route: string; label: string; icon: LucideIcon; primary?: boolean }[] = [
  { route: "index", label: "Home", icon: Home },
  { route: "starmap", label: "Starmap", icon: Compass },
  { route: "log", label: "Log", icon: NotebookPen, primary: true },
  { route: "community", label: "Community", icon: Telescope },
  { route: "market", label: "Market", icon: ShoppingBag },
];

/** Figma `.tab-bar`: a floating pill with a raised primary Log action. */
export function TabBar({ state, navigation }: BottomTabBarProps) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { hidden } = useTabBarVisibility();
  const activeRoute = state.routes[state.index]?.name;

  if (hidden) return null;

  return (
    <View style={[s.bar, { bottom: Math.max(10, insets.bottom) }]} accessibilityRole="tablist">
      {TABS.map((tab) => {
        const active = activeRoute === tab.route;
        const tint = tab.primary ? (active ? colors.background : colors.secondary) : active ? colors.primary : colors.textMuted;
        const labelColor = tab.primary ? colors.secondary : active ? colors.primary : colors.textMuted;
        return (
          <Tap
            key={tab.route}
            style={[s.item, tab.primary && s.primaryItem]}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={tab.label}
            onPress={() => navigation.navigate(tab.route)}
          >
            <View style={[tab.primary && s.primaryIcon, tab.primary && active && s.primaryIconActive]}>
              <Icon icon={tab.icon} size={21} strokeWidth={1.8} color={tint} />
            </View>
            <AppText style={[s.label, { color: labelColor }]}>{tab.label}</AppText>
          </Tap>
        );
      })}
    </View>
  );
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    bar: {
      position: "absolute",
      left: 12,
      right: 12,
      height: 76,
      flexDirection: "row",
      alignItems: "flex-end",
      paddingTop: 8,
      paddingHorizontal: 5,
      paddingBottom: 7,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 24,
      backgroundColor: alpha(c.surface, 0.92),
      shadowColor: c.black,
      shadowOpacity: 0.48,
      shadowRadius: 22,
      shadowOffset: { width: 0, height: 18 },
    },
    item: { flex: 1, height: 55, alignItems: "center", justifyContent: "center", gap: 5, borderRadius: 16 },
    primaryItem: { transform: [{ translateY: -11 }] },
    primaryIcon: {
      width: 43,
      height: 43,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: alpha(c.secondary, 0.48),
      borderRadius: 22,
      backgroundColor: c.surfaceStrong,
      shadowColor: c.black,
      shadowOpacity: 0.3,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 6 },
    },
    primaryIconActive: { backgroundColor: c.secondary },
    label: { ...font(9, 500) },
  });
