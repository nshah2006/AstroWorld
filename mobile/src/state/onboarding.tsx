import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from "react";

import {
  acceptanceToCopy,
  mayEnterApp,
  metadataAcceptance,
  type TermsStatus,
  termsStatus,
} from "@/features/legal/termsGate";
import { supabase } from "@/lib/supabase";
import { LAST_PLACE_KEY } from "@/sky/usePlace";
import { useAuth } from "@/state/auth";
import { saveProfileTerms, useProfileTerms } from "@/state/localAccount";

const ONBOARDING_KEY = "astroworld-onboarding";
const PROMPT_KEY = "astroworld-first-session-prompt";

type OnboardingContextValue = {
  /** null while the stored flag is still loading. */
  complete: boolean | null;
  /** Whether the signed-in person has accepted the terms. */
  terms: TermsStatus;
  acceptTerms: () => Promise<{ error: string | null }>;
  /** Signed in, terms accepted, and set up. The only way past onboarding. */
  canEnterApp: boolean;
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

  const { user } = useAuth();
  const userId = user?.id ?? null;
  const { profile, loading: profileLoading } = useProfileTerms(userId);
  const metadataAt = metadataAcceptance(user?.user_metadata);
  const status = termsStatus(metadataAt, profile, profileLoading);

  // Remembered while the app runs, so clearing the local profile (account deletion) does not ask the person again.
  const [acceptedBy, setAcceptedBy] = useState<string | null>(null);
  if (userId && status === "accepted" && acceptedBy !== userId) setAcceptedBy(userId);
  const terms = userId && acceptedBy === userId ? "accepted" : status;
  const canEnterApp = mayEnterApp(userId !== null, complete === true, terms);

  // Sign-up can only record acceptance with the account; this moves it to the profile once that has synced.
  const toCopy = acceptanceToCopy(metadataAt, profile);
  useEffect(() => {
    if (userId && toCopy) {
      saveProfileTerms(userId, toCopy).catch(() => console.warn("Could not save terms acceptance to the profile"));
    }
  }, [userId, toCopy]);

  const value = useMemo<OnboardingContextValue>(
    () => ({
      complete,
      terms,
      acceptTerms: async () => {
        if (!userId) return { error: "Sign in first." };
        const acceptedAt = new Date().toISOString();
        const saveToAccount = () => supabase.auth.updateUser({ data: { terms_accepted_at: acceptedAt } });
        try {
          await saveProfileTerms(userId, acceptedAt);
        } catch {
          // No local database: the account is then the only record, so it has to succeed.
          const { error } = await saveToAccount();
          return { error: error ? "Your answer could not be saved. Check your connection and try again." : null };
        }
        // Lets a new device know before the profile syncs there. Not waited on, so accepting works offline.
        saveToAccount().catch(() => undefined);
        return { error: null };
      },
      canEnterApp,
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
    [complete, terms, userId, canEnterApp, showFirstSessionPrompt],
  );

  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>;
}

export function useOnboarding() {
  const context = useContext(OnboardingContext);
  if (!context) throw new Error("useOnboarding must be used within OnboardingProvider");
  return context;
}
