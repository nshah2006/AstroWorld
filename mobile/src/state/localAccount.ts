import { useQuery } from "@powersync/react-native";

import type { ProfileTerms } from "@/features/legal/termsGate";
import { db } from "@/sync/database";

/** Watches this person's acceptance in the local profile. A database that will not open reads as no profile. */
export function useProfileTerms(userId: string | null): { profile: ProfileTerms; loading: boolean } {
  const { data, isLoading } = useQuery<{ id: string; terms_accepted_at: string | null }>(
    "SELECT id, terms_accepted_at FROM profiles WHERE id = ?",
    [userId],
  );
  // Matched on id because the previous person's row can still be here for one render after a switch.
  return { profile: data.find((row) => row.id === userId) ?? null, loading: isLoading };
}

export async function saveProfileTerms(userId: string, acceptedAt: string): Promise<void> {
  await db.writeTransaction(async (tx) => {
    const row = await tx.getOptional("SELECT id FROM profiles WHERE id = ?", [userId]);
    // Right after sign-in the profile may not have synced yet. An insert uploads as an update of the columns set here.
    await tx.execute(
      row
        ? "UPDATE profiles SET terms_accepted_at = ? WHERE id = ?"
        : "INSERT INTO profiles (terms_accepted_at, id, deleted) VALUES (?, ?, 0)",
      [acceptedAt, userId],
    );
  });
}

/** Empties the local database, including work that never synced. Only for a deleted account. */
export function wipeLocalData(): Promise<void> {
  return db.disconnectAndClear();
}
