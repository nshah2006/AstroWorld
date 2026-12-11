import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from "react";

import { darkPalette, type Palette, redPalette } from "./palette";

export type ThemeMode = "dark" | "red" | "auto";
type ResolvedTheme = "dark" | "red";

type ThemeContextValue = {
  mode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  colors: Palette;
  setMode: (mode: ThemeMode) => void;
};

const STORAGE_KEY = "astroworld-theme";
const ThemeContext = createContext<ThemeContextValue | null>(null);

// Auto mode switches to Red Light between 8 PM and 5 AM.
function isNightTime() {
  const hour = new Date().getHours();
  return hour >= 20 || hour < 5;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>("dark");
  const [isNight, setIsNight] = useState(isNightTime);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (stored === "red" || stored === "auto") setModeState(stored);
      })
      .catch((error) => console.warn("Theme preference unavailable", error));
    const interval = setInterval(() => setIsNight(isNightTime()), 60_000);
    return () => clearInterval(interval);
  }, []);

  const value = useMemo<ThemeContextValue>(() => {
    const resolvedTheme: ResolvedTheme = mode === "auto" ? (isNight ? "red" : "dark") : mode;
    return {
      mode,
      resolvedTheme,
      colors: resolvedTheme === "red" ? redPalette : darkPalette,
      setMode: (nextMode) => {
        setModeState(nextMode);
        AsyncStorage.setItem(STORAGE_KEY, nextMode).catch((error) =>
          console.warn("Theme preference not saved", error),
        );
      },
    };
  }, [mode, isNight]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within ThemeProvider");
  return context;
}

/** Build a StyleSheet from the active palette; recomputed only when the theme changes. */
export function useStyles<T>(factory: (colors: Palette) => T): T {
  const { colors } = useTheme();
  return useMemo(() => factory(colors), [factory, colors]);
}
