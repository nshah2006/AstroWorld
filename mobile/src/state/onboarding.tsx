import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from "react";

import { LAST_PLACE_KEY } from "@/sky/usePlace";

const ONBOARDING_KEY = "astroworld-onboarding";
const PROMPT_KEY = "astroworld-first-session-prompt";

type OnboardingContextValue = {
  /** null while the stored flag is still loading. */
  complete: boolean | null;
  finishOnboarding: () => void;
  resetOnboarding: () => Promise<void>;
  showFirstSessionPrompt: boolean;
  dismissFirstSessionPrompt: () => void;
};

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

function persist(key: string, value: string) {
  AsyncStorage.setItem(key, value).catch((error) => console.warn(`Could not save ${key}`, error));
}

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [complete, setComplete] = useState<boolean | null>(null);
  const [showFirstSessionPrompt, setShowFirstSessionPrompt] = useState(false);

  useEffect(() => {
    AsyncStorage.multiGet([ONBOARDING_KEY, PROMPT_KEY])
      .then(([[, onboarding], [, prompt]]) => {
        const done = onboarding === "complete";
        setComplete(done);
        setShowFirstSessionPrompt(done && prompt !== "dismissed");
      })
      .catch((error) => {
        // Storage failure must not trap the user in onboarding; show it once more instead.
        console.warn("Onboarding state unavailable", error);
        setComplete(false);
      });
  }, []);

  const value = useMemo<OnboardingContextValue>(
    () => ({
      complete,
      finishOnboarding: () => {
        persist(ONBOARDING_KEY, "complete");
        setShowFirstSessionPrompt(true);
        setComplete(true);
      },
      resetOnboarding: async () => {
        setComplete(false);
        setShowFirstSessionPrompt(false);

        await AsyncStorage.multiRemove([
          ONBOARDING_KEY,
          PROMPT_KEY,
          LAST_PLACE_KEY,
        ]);
      },
      showFirstSessionPrompt,
      dismissFirstSessionPrompt: () => {
        persist(PROMPT_KEY, "dismissed");
        setShowFirstSessionPrompt(false);
      },
    }),
    [complete, showFirstSessionPrompt],
  );

  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>;
}

export function useOnboarding() {
  const context = useContext(OnboardingContext);
  if (!context) throw new Error("useOnboarding must be used within OnboardingProvider");
  return context;
}
