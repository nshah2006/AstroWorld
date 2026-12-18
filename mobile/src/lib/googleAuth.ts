import { supabase } from "@/lib/supabase";

const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;

/** False until the Google client IDs are in mobile/.env (and the dev build includes the native module). */
export const googleSignInConfigured = Boolean(webClientId && iosClientId);

let configured = false;

/**
 * Native Google sign-in → Google ID token → Supabase session (signInWithIdToken).
 * Returns `{ error: null, cancelled: true }` when the user dismisses the sheet.
 */
export async function signInWithGoogle(): Promise<{ error: string | null; cancelled?: boolean }> {
  if (!googleSignInConfigured) return { error: "Google sign-in isn't configured yet." };

  // Loaded lazily: the native module only exists in development/production builds, not Expo Go.
  const { GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes } = await import(
    "@react-native-google-signin/google-signin"
  );

  if (!configured) {
    // webClientId makes Google issue an ID token whose audience Supabase accepts.
    GoogleSignin.configure({ webClientId, iosClientId });
    configured = true;
  }

  try {
    await GoogleSignin.hasPlayServices();
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) return { error: null, cancelled: true };

    const idToken = response.data.idToken;
    if (!idToken) return { error: "Google didn't return an ID token." };

    const { error } = await supabase.auth.signInWithIdToken({ provider: "google", token: idToken });
    return { error: error?.message ?? null };
  } catch (error) {
    if (isErrorWithCode(error)) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED) return { error: null, cancelled: true };
      if (error.code === statusCodes.IN_PROGRESS) return { error: null, cancelled: true };
    }
    return { error: error instanceof Error ? error.message : "Google sign-in failed." };
  }
}

/** Clears Google's cached account so the next sign-in shows the account picker. */
export async function signOutOfGoogle() {
  if (!googleSignInConfigured) return;
  try {
    const { GoogleSignin } = await import("@react-native-google-signin/google-signin");
    await GoogleSignin.signOut();
  } catch {
    // Not signed in with Google, or module unavailable — nothing to clear.
  }
}
