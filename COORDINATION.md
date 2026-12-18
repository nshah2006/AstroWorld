# ASTROWORLD — Agent Coordination

Shared board for parallel agents (and humans). **Every agent reads this file before starting and updates it
when it starts, gets blocked, hands off, or finishes.** Task IDs match the MVP tracker (Notion).

## Rules

1. **One agent = one git worktree = one branch.**
   `git worktree add ../aw-<name> -b feat/<name>` — never work in another agent's worktree.
2. **Only edit files you own** (see "Active work"). Need a change in someone else's files? Add a handoff note.
3. **Contracts are frozen unless approved.** Contracts:
   - `supabase/migrations/**` — schema. New migration files only; never edit an applied one.
   - `mobile/src/data/index.ts` + `mobile/src/data/types.ts` — accessor names, params, return types.
   - `mobile/src/state/auth.tsx` — `useAuth()` shape.
   To change one: add an entry under "Contract changes" as `proposed`, wait for `approved` (by Nirmal/orchestrator).
4. **Stub, don't wait.** If you depend on unbuilt work, write a typed stub behind the agreed contract,
   log a handoff, keep going.
5. **Done = green checks.** `npx tsc --noEmit` and `npx expo lint` pass in `mobile/` (CI enforces on every PR),
   plus the task's "done when" test from the tracker.
6. **Small PRs into `main`**, merged in dependency order: schema → data layer/auth → features.
   Rebase on `main` before opening a PR.
7. Never commit `mobile/.env` or any secret. Never run hosted Supabase mutations without human approval.

## Active work

| Agent | Branch | Task IDs | Owns (files) | Status | Updated |
|---|---|---|---|---|---|
| main (orchestrator) | `main` | A2 (Google pending IDs), F7 (real device pending) | `supabase/**`, `mobile/src/lib/**`, `mobile/src/state/auth.tsx`, `mobile/app.config.ts`, `.github/**` | Email auth + dev build done | 2026-12-17 |
| _sync (unassigned)_ | `feat/powersync` | S1, S2, L1, L7 | `mobile/src/data/**`, `mobile/src/sync/**` | not started (needs A1, F7) | |
| _social (unassigned)_ | `feat/community` | C1–C5 | `mobile/src/features/community/**`, `mobile/src/features/home/**` | not started (needs A1) | |
| _market (unassigned)_ | `feat/marketplace` | M1–M3 | `mobile/src/features/market/**`, `mobile/src/features/messages/**` | not started (needs A1) | |

Shared files nobody owns outright (coordinate before editing): `mobile/src/app/_layout.tsx`, `mobile/src/shell/**`,
`mobile/src/ui/**`, `mobile/src/theme/**`, `mobile/package.json`.

## Contract changes

| # | Proposed by | Change | Status |
|---|---|---|---|
| 2 | main | `useAuth()` adds `googleAvailable`, `signInWithGoogle()`; `signUpWithPassword` returns `needsConfirmation` | approved |
| 1 | main | Add `useAuth()` (`session`, `user`, `loading`, `signUpWithPassword`, `signInWithPassword`, `signOut`) | approved |

## Handoffs / notes

- **main → all:** Supabase client is `@/lib/supabase`. Server-only features (feed, market, messages) query it via
  TanStack Query; local-first data (sessions, gear, sites, plans) must go through `@/data` / PowerSync only.
- **main → A2 owner:** hosted Auth has email confirmation ON and only the email provider enabled. Sign-up returns no session
  until the link is clicked — A2 must handle that ("check your email" state) and enable the Apple provider.

- **main → all:** `supabase/seed.sql` is **local-only** (`supabase db reset`). It inserts placeholder `auth.users`; never run it against the hosted project.
- **F6 follow-ups (open, unassigned):** (1) celestial_objects needs RA/Dec/magnitude/constellation + full Messier/bright NGC/stars — blocks K1; (2) equipment_catalog needs eyepieces/mounts/cameras/binoculars/filters; (3) seed replies/follows/likes/conversations/messages + post_media/listing_photos; (4) listing lat/lng for distance filter.

- **main → all:** Expo Go no longer works — use the dev build: `cd mobile && npx expo run:ios` (first build ~10 min),
  then `npx expo start` for later sessions. Bundle ID `com.astroworld.app`. Sign in with Apple is deferred
  (needs paid Apple Developer Program); button is behind `APPLE_SIGN_IN_ENABLED` in OnboardingFlow.

## Merge log

| Date | Branch | Tasks | Notes |
|---|---|---|---|
| 2026-12-17 | main | A1 (code) | Supabase client + AuthProvider; session persisted in AsyncStorage |
| 2026-12-18 | feature/seed-data (#1, Sanika) | F6 | Seed: 13 objects, 6 telescopes, 2 demo users, 3 posts, 3 listings. Reviewed + approved by main |
| 2026-12-18 | main | A1 (verified), security migration | Live test: sign-in, session restore, profile trigger, RLS own/other/anon, sign-out all pass. Advisors: 0 warnings |
| 2026-12-18 | main | A2 (email), F7 (simulator) | Email sign-in/up + confirm-email state in onboarding; Google wired, hidden until client IDs set; expo-dev-client build runs on iOS Simulator |
