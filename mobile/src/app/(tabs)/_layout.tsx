import { Tabs } from "expo-router/js-tabs";

import { TabBar } from "@/shell/TabBar";
import { TabBarVisibilityProvider } from "@/shell/tabBarVisibility";
import { SkyBackground } from "@/ui/SkyBackground";

// Routes outside the five tabs still live in the shell (Figma AppShell), so the tab bar stays visible.
const SHELL_ONLY_ROUTES = ["messages", "sites", "notification-settings", "settings", "downloaded-areas"];

export default function TabLayout() {
  return (
    <TabBarVisibilityProvider>
      <Tabs
        tabBar={(props) => <TabBar {...props} />}
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: "transparent" },
          animation: "fade",
        }}
        screenLayout={({ children }) => (
          <>
            <SkyBackground />
            {children}
          </>
        )}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="starmap" />
        <Tabs.Screen name="log" />
        <Tabs.Screen name="community" />
        <Tabs.Screen name="market" />
        {SHELL_ONLY_ROUTES.map((name) => (
          <Tabs.Screen key={name} name={name} options={{ href: null }} />
        ))}
      </Tabs>
    </TabBarVisibilityProvider>
  );
}
