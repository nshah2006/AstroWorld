import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { OnboardingFlow } from "@/features/onboarding/OnboardingFlow";
import { AuthProvider, useAuth } from "@/state/auth";
import { ConnectivityProvider } from "@/state/connectivity";
import { OnboardingProvider, useOnboarding } from "@/state/onboarding";
import { PlanningProvider } from "@/state/planning";
import { ThemeProvider, useTheme } from "@/theme";

SplashScreen.preventAutoHideAsync().catch(() => {
  // Already hidden (e.g. fast refresh); nothing to do.
});

function AppGate() {
  const { colors, resolvedTheme } = useTheme();
  const { complete, finishOnboarding } = useOnboarding();
  const { loading: authLoading } = useAuth();
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  // A font failure falls back to the system font rather than blocking the app.
  const ready = (fontsLoaded || fontError !== null) && complete !== null && !authLoading;

  useEffect(() => {
    if (fontError) console.warn("Inter failed to load; using system font", fontError);
  }, [fontError]);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* iOS can only draw the status bar black or white; Red Light mode allows no white, so hide it. */}
      <StatusBar style="light" hidden={resolvedTheme === "red"} />
      {!ready ? null : complete ? (
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="event" options={{ animation: "fade_from_bottom" }} />
        </Stack>
      ) : (
        <OnboardingFlow onComplete={finishOnboarding} />
      )}
    </View>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <AuthProvider>
          <ConnectivityProvider>
            <PlanningProvider>
              <OnboardingProvider>
                <AppGate />
              </OnboardingProvider>
            </PlanningProvider>
          </ConnectivityProvider>
        </AuthProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
