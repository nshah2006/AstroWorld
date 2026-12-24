import * as Location from "expo-location";

import type { Coordinates } from "@/data";

/** `blocked`: the system won't ask again, so only Settings can change it. */
export type LocateFailure = "denied" | "blocked" | "unavailable";

export const LOCATION_MESSAGES: Record<LocateFailure, string> = {
  denied: "This needs your location. Choose it again to allow access.",
  blocked: "Location is off for AstroWorld. Turn it on in Settings to use this.",
  unavailable: "Couldn’t find your location. Check that location services are on, then try again.",
};

/** Asks for permission if needed. Only call it when someone picks something that needs it. */
export async function locate(): Promise<Coordinates | LocateFailure> {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) return permission.canAskAgain ? "denied" : "blocked";
    const { coords } =
      (await Location.getLastKnownPositionAsync({ maxAge: 10 * 60_000, requiredAccuracy: 5000 })) ??
      (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));
    // Two decimals is about half a mile: enough for listings, which are approximate too, and kinder to privacy.
    return { latitude: Math.round(coords.latitude * 100) / 100, longitude: Math.round(coords.longitude * 100) / 100 };
  } catch {
    return "unavailable";
  }
}
