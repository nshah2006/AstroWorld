import type { ProfileTerms } from "@/features/legal/termsGate";

/** The web preview has no local database (see SyncProvider.web.tsx), so acceptance lives in the account metadata only. */
export function useProfileTerms(_userId: string | null): { profile: ProfileTerms; loading: boolean } {
  return { profile: null, loading: false };
}

export async function saveProfileTerms(_userId: string, _acceptedAt: string): Promise<void> {
  throw new Error("No local database on web");
}

export async function wipeLocalData(): Promise<void> {}
