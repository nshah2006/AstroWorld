import { useRouter } from "expo-router";
import type { ReactNode } from "react";
import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useOnboarding } from "@/state/onboarding";
import { SubHeader } from "@/ui/shared";

/** A full-screen page over the app or over onboarding, so it cannot rely on the tab shell. */
export function PageFrame({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { canEnterApp } = useOnboarding();
  // Opened from a link, or signed out meanwhile, there is no page behind this one.
  const goBack = () => (router.canGoBack() ? router.back() : router.replace(canEnterApp ? "/" : "/onboarding"));

  return (
    <ScrollView
      contentContainerStyle={{ paddingTop: insets.top + 14, paddingHorizontal: 20, paddingBottom: insets.bottom + 32 }}
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
    >
      <SubHeader eyebrow={eyebrow} title={title} onBack={goBack} />
      {children}
    </ScrollView>
  );
}
