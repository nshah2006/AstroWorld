import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, type Session } from "@supabase/supabase-js";
import { AppState, Platform } from "react-native";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error("Missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Copy mobile/.env.example to mobile/.env.");
}

// Same key supabase-js uses by default, named here so readStoredSession can find it.
const authStorageKey = `sb-${new URL(supabaseUrl).hostname.split(".")[0]}-auth-token`;

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    // Session survives app restarts. Web falls back to localStorage.
    ...(Platform.OS !== "web" ? { storage: AsyncStorage } : {}),
    storageKey: authStorageKey,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

/**
 * The session saved on this device, even if its access token has expired. `supabase.auth.getSession()` retries an
 * expired token for up to 30s offline and then returns null, which would lock people out in the field.
 * Use it to know who is signed in; requests still go through `supabase`, which refreshes the token first.
 */
export async function readStoredSession(): Promise<Session | null> {
  const stored = await AsyncStorage.getItem(authStorageKey);
  if (!stored) return null;
  const session = JSON.parse(stored) as Session;
  return session?.user && session.refresh_token ? session : null;
}

// Refresh tokens only while the app is foregrounded (Supabase's recommended RN setup). Registered once.
if (Platform.OS !== "web") {
  AppState.addEventListener("change", (state) => {
    if (state === "active") supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
