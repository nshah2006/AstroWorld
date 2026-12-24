import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { useCallback, useEffect, useState } from "react";
import { Linking } from "react-native";

import type { Place } from "./positions";

/** Cleared on sign-out, so the next person on this device does not inherit it. */
export const LAST_PLACE_KEY = "astroworld-last-place";

/** `saved`: last position this device knew. `default`: Greenwich, not the user's location. */
export type SkyPlace = Place & { source: "device" | "saved" | "default" };

const DEFAULT_PLACE: SkyPlace = { latitude: 51.5, longitude: 0, source: "default" };

async function readSaved(): Promise<Place | null> {
  try {
    const { latitude, longitude } = JSON.parse((await AsyncStorage.getItem(LAST_PLACE_KEY)) ?? "{}");
    return Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 ? { latitude, longitude } : null;
  } catch {
    return null;
  }
}

/** Never prompts by itself: `request` does, from a button the user taps. */
export function usePlace() {
  const [place, setPlace] = useState<SkyPlace>(DEFAULT_PLACE);
  const [status, setStatus] = useState<"idle" | "locating" | "failed">("idle");

  const locate = useCallback(async () => {
    const apply = ({ coords }: Location.LocationObject) => {
      // A tenth of a degree (about 10 km) is plenty for the sky, and keeps the exact position off the disk.
      const next = { latitude: Math.round(coords.latitude * 10) / 10, longitude: Math.round(coords.longitude * 10) / 10 };
      setPlace({ ...next, source: "device" });
      AsyncStorage.setItem(LAST_PLACE_KEY, JSON.stringify(next)).catch(() => console.warn("Could not save the last sky location"));
    };
    setStatus("locating");
    try {
      const lastKnown = await Location.getLastKnownPositionAsync();
      if (lastKnown) apply(lastKnown);
      apply(await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));
      setStatus("idle");
    } catch {
      setStatus("failed");
    }
  }, []);

  /** Updates the position if permission was already given. */
  const refresh = useCallback(async () => {
    const permission = await Location.getForegroundPermissionsAsync().catch(() => null);
    if (permission?.granted) await locate();
  }, [locate]);

  const request = useCallback(async () => {
    try {
      const current = await Location.getForegroundPermissionsAsync();
      if (!current.granted && !current.canAskAgain) return await Linking.openSettings();
      const { granted } = current.granted ? current : await Location.requestForegroundPermissionsAsync();
      if (granted) await locate();
    } catch {
      setStatus("failed");
    }
  }, [locate]);

  useEffect(() => {
    readSaved().then((saved) => {
      if (saved) setPlace({ ...saved, source: "saved" });
      return refresh();
    });
  }, [refresh]);

  return { place, status, refresh, request };
}
