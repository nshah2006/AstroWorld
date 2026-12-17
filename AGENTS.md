# ASTROWORLD — Project Rules

Mobile-first social platform for amateur astronomers: personalized starmap, AI observation planner,
observation log, community feed, and equipment marketplace.

Current phase: frontend on mock data (Figma design implemented). Backend not started.
Backend plan: see `OFFLINE_FIRST_BUILD_SPEC.md` (Supabase + PowerSync, local-first).

## Repo layout

- `mobile/` — the Expo app (the only app in this repo). Also read `mobile/AGENTS.md` for Expo-specific rules.
- `OFFLINE_FIRST_BUILD_SPEC.md` — offline-first sync spec for the backend phase.
- `COORDINATION.md` — multi-agent board. Read it before starting any task; update it as you work.
- `supabase/` — migrations (the schema contract). Client: `mobile/src/lib/supabase.ts`; auth: `useAuth()` in `mobile/src/state/auth.tsx`.

## Stack

- Expo SDK 56, React Native 0.85, React 19, TypeScript (strict), React Compiler enabled
- Expo Router (file-based, `mobile/src/app`)
- Styling: `StyleSheet` via the theme's `useStyles` hook (no NativeWind)
- State: React Context providers in `src/state` + AsyncStorage for persisted prefs
- Icons: `lucide-react-native`; fonts: Inter (`@expo-google-fonts/inter`)
- Expo has changed: read https://docs.expo.dev/versions/v56.0.0/ before using any Expo API.
- Install packages with `npx expo install`. Do not add dependencies without asking.

## App structure (`mobile/src`)

- `app/` — routes only. Route files are thin and render a feature screen. No logic or styling here.
- `features/<name>/` — one folder per screen/flow (home, starmap, log, community, market, messages,
  sites, settings, onboarding, event). Screen components live here.
- `data/` — typed data layer (see Data below).
- `ui/` — shared presentational primitives (`AppText`, `Tap`, `Icon`, `Gradient`, `Sheet`, `TextField`,
  `Toggle`, `Photo`, `ListStateBoundary`, ...). Reuse before creating new ones.
- `shell/` — app chrome: tab bar, header, profile sheet, `ShellScreen` layout.
- `state/` — context providers (connectivity, onboarding, planning).
- `theme/` — palettes, typography, `ThemeProvider`, `useTheme`, `useStyles`.

## Theme (Aurora) — use tokens, never hardcode colors

- bg #000000 · surface #23313e · teal #86cdc3 · lavender #bb90e3 · blue #52a5dc · text #ecf3f2 · muted #bac7d2
- Hex values live only in `theme/palette.ts`. Components read colors from `useTheme()` / `useStyles()`.
- Modes: Dark (default), Red Light, Auto. Red Light swaps to `redPalette`: red tones only — no white,
  blue, green, teal, or lavender anywhere (including sheets, icons, status bar). Verify every new screen in Red Light.

## Data (current phase)

- Mock data only, no network calls, no auth.
- `src/data/` is the data seam: `types.ts` (domain types), `mock/` (fixtures), `index.ts` (accessors like
  `getSessions()`). Screens import ONLY from `@/data`, never from `@/data/mock/*`. Keep icons/colors out of data.
- Backend swap happens inside the accessors (local-first → PowerSync, server-only → Supabase + TanStack Query,
  sky → on-device ephemeris). Accessor signatures stay stable.

## Design principles (from PRD)

1. Built by stargazers, for stargazers. Correct astronomy vocabulary, no astrology framing, no condescension.
2. Field-ready. Core flows (logging, saved plans, starmap) work offline. Dark and Red Light modes are non-negotiable.
3. Calm, not addictive. No infinite scroll — use "Load more". Restrained animation.
4. Location and time aware.
5. Respect the gear. Peer tone, never salesy.

## UX rules

- Every list handles loading, empty, and error states (`ListStateBoundary`).
- Offline: show offline state; items created offline show a "will sync" label.
- Tap targets ≥ 44pt.

## Workflow & quality gates (run from `mobile/`, after every change)

- `npx tsc --noEmit` passes
- `npx expo lint` passes
- No `console.log` in committed code; never log user PII.
- Build only what the task asks. Keep diffs small; don't refactor unrelated code.
