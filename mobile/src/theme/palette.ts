// The only place raw colors live. Mirrors the Figma `.theme-root` CSS variables.
export type Palette = {
  background: string;
  surface: string;
  surfaceStrong: string;
  primary: string;
  secondary: string;
  tertiary: string;
  textPrimary: string;
  textMuted: string;
  line: string;
  /** Endpoints of the Figma `--surface-gradient`. */
  surfaceGradient: readonly [string, string, ...string[]];
  white: string;
  black: string;
};

export const darkPalette: Palette = {
  background: "#000000",
  surface: "#23313e",
  surfaceStrong: "#2a3a48",
  primary: "#86cdc3",
  secondary: "#bb90e3",
  tertiary: "#52a5dc",
  textPrimary: "#ecf3f2",
  textMuted: "#bac7d2",
  line: "rgba(255, 255, 255, 0.08)",
  surfaceGradient: ["#23313e", "#293442", "#302f47"],
  white: "#ffffff",
  black: "#000000",
};

export const redPalette: Palette = {
  background: "#000000",
  surface: "#260907",
  surfaceStrong: "#340b08",
  primary: "#ff3b30",
  secondary: "#d82b24",
  tertiary: "#a91f1a",
  textPrimary: "#ff8a84",
  textMuted: "#c25a55",
  line: "rgba(255, 59, 48, 0.16)",
  surfaceGradient: ["#250806", "#180403"],
  // Red Light mode never shows white: "white" text resolves to the dim red text color.
  white: "#ff8a84",
  black: "#000000",
};

/** CSS `color-mix(in srgb, <hex> N%, transparent)` → rgba. Accepts #rrggbb only. */
export function alpha(hex: string, opacity: number): string {
  const value = parseInt(hex.slice(1), 16);
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${opacity})`;
}

/** CSS `color-mix(in srgb, <a> N%, <b>)` for two #rrggbb colors. */
export function mix(a: string, b: string, amountOfA: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const channel = (shift: number) =>
    Math.round(((pa >> shift) & 255) * amountOfA + ((pb >> shift) & 255) * (1 - amountOfA));
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
}
