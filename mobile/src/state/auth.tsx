import { FunctionsHttpError, type Session, type User } from "@supabase/supabase-js";
import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from "react";

import { deletionFailure } from "@/features/settings/deletionFailure";
import { googleSignInConfigured, signInWithGoogle, signOutOfGoogle } from "@/lib/googleAuth";
import { queryClient } from "@/lib/queryClient";
import { readStoredSession, supabase } from "@/lib/supabase";
import { wipeLocalData } from "@/state/localAccount";

type AuthResult = { error: string | null };
/** `needsConfirmation`: account created but email must be confirmed before a session exists. */
type SignUpResult = AuthResult & { needsConfirmation: boolean };

type AuthContextValue = {
  /** null = signed out. */
  session: Session | null;
  user: User | null;
  /** True until the persisted session has been read from storage. */
  loading: boolean;
  /** `termsAcceptedAt` is when they ticked the box. Kept with the account, since there may be no session until later. */
  signUpWithPassword: (email: string, password: string, termsAcceptedAt: string) => Promise<SignUpResult>;
  signInWithPassword: (email: string, password: string) => Promise<AuthResult>;
  /** Hidden in UI when false (client IDs not set). */
  googleAvailable: boolean;
  signInWithGoogle: () => Promise<AuthResult & { cancelled?: boolean }>;
  signOut: () => Promise<AuthResult>;
  /** Deletes the account on the server, then everything local, then signs out. With an error, still signed in. */
  deleteAccount: () => Promise<AuthResult>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const restore = () =>
      readStoredSession()
        .then(setSession)
        .catch((error) => console.warn("Could not restore auth session", error))
        .finally(() => setLoading(false));

    // Who is signed in comes from storage, so the app opens offline without waiting on a token refresh.
    restore();

    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      // A null INITIAL_SESSION can just mean the refresh failed offline; storage is cleared only on a real sign-out.
      if (event === "INITIAL_SESSION" && !next) restore();
      else setSession(next);
      // The next person to sign in on this device must not see the last one's cached data.
      if (event === "SIGNED_OUT") queryClient.clear();
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      signUpWithPassword: async (email, password, termsAcceptedAt) => {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { terms_accepted_at: termsAcceptedAt } },
        });
        return { error: error?.message ?? null, needsConfirmation: !error && !data.session };
      },
      signInWithPassword: async (email, password) => {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        return { error: error?.message ?? null };
      },
      googleAvailable: googleSignInConfigured,
      signInWithGoogle,
      signOut: async () => {
        await signOutOfGoogle();
        const { error } = await supabase.auth.signOut();
        return { error: error?.message ?? null };
      },
      deleteAccount: async () => {
        const { error } = await supabase.functions.invoke("delete-account", { method: "POST" });
        if (error) {
          // A lost answer can hide a deletion that went through, so ask the auth server before saying it failed.
          const { error: lookup } = await supabase.auth.getUser();
          const failure = deletionFailure(
            error instanceof FunctionsHttpError ? (error.context as Response).status : null,
            lookup ? (lookup.code ?? "unknown") : "found",
          );
          if (failure) return { error: failure };
        }
        try {
          // Before signing out: a normal sign-out keeps unsynced work for its owner, who no longer exists.
          await wipeLocalData();
        } catch {
          return { error: "Your account is deleted, but its data on this phone could not be cleared. Try again to clear it." };
        }
        await signOutOfGoogle();
        // Local scope always removes the session here; the server has none left to end.
        await supabase.auth.signOut({ scope: "local" });
        return { error: null };
      },
    }),
    [session, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
