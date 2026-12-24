import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { queryClient } from "@/lib/queryClient";
import { AuthProvider, useAuth } from "@/state/auth";
import { ConnectivityProvider } from "@/state/connectivity";
import { OnboardingProvider, useOnboarding } from "@/state/onboarding";
import { PlanningProvider } from "@/state/planning";
import { SyncProvider } from "@/sync/SyncProvider";
import { ThemeProvider, useTheme } from "@/theme";

SplashScreen.preventAutoHideAsync().catch(() => {
  // Already hidden (e.g. fast refresh); nothing to do.
});

function AppGate() {
  const { colors, resolvedTheme } = useTheme();
  const { complete, terms, canEnterApp } = useOnboarding();
  const { loading: authLoading } = useAuth();

  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  // A font failure falls back to the system font rather than blocking the app.
  const ready = (fontsLoaded || fontError !== null) && complete !== null && !authLoading;

  useEffect(() => {
    if (fontError) console.warn("Inter failed to load; using system font", fontError);
  }, [fontError]);

  useEffect(() => {
    // Reading the local profile takes milliseconds; hiding sooner would flash onboarding at someone who has accepted.
    if (ready && terms !== "loading") SplashScreen.hideAsync().catch(() => undefined);
  }, [ready, terms]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* iOS can only draw the status bar black or white; Red Light mode allows no white, so hide it. */}
      <StatusBar style="light" hidden={resolvedTheme === "red"} />
      {ready && (
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Protected guard={canEnterApp}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="event"
              options={{ animation: "fade_from_bottom" }}
            />
            <Stack.Screen name="delete-account" />
          </Stack.Protected>

          <Stack.Protected guard={!canEnterApp}>
            <Stack.Screen name="onboarding" />
          </Stack.Protected>

          {/* Readable before sign-in too. Last, because a failed guard falls back to the first screen available. */}
          <Stack.Screen name="legal/terms" />
          <Stack.Screen name="legal/privacy" />
          <Stack.Screen name="legal/credits" />
        </Stack>
      )}
    </View>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthProvider>
            <SyncProvider>
              <ConnectivityProvider>
                <PlanningProvider>
                  <OnboardingProvider>
                    <AppGate />
                  </OnboardingProvider>
                </PlanningProvider>
              </ConnectivityProvider>
            </SyncProvider>
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
