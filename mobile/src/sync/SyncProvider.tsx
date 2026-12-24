import { PowerSyncContext } from "@powersync/react-native";
import { type ReactNode, useEffect, useState } from "react";

import { readStoredSession } from "@/lib/supabase";
import { useAuth } from "@/state/auth";
import { connectAs, db } from "@/sync/database";

type SetOwner = (owner: string | null | undefined) => void;

async function readOwner(): Promise<string | null> {
  return (await db.getOptional<{ user_id: string }>("SELECT user_id FROM data_owner"))?.user_id ?? null;
}

async function hasUnsyncedWork(): Promise<boolean> {
  const { count } = await db.getUploadQueueStats();
  return count > 0 || (await db.getOptional("SELECT id FROM rejected_ops LIMIT 1")) !== null;
}

async function clearDevice(setOwner: SetOwner) {
  // Unknown owner while clearing, so nobody signs in to data that is about to go.
  setOwner(undefined);
  await db.disconnectAndClear();
  setOwner(null);
}

/** Makes the local database match who is signed in. Local only: never waits for a connection. */
async function applyUser(userId: string | null, setOwner: SetOwner) {
  let owner: string | null;
  try {
    owner = await readOwner();
  } catch (error) {
    // The database will not open, so there is nothing to hide; the rest of the app must still work.
    setOwner(null);
    throw error;
  }
  setOwner(owner);

  if (userId === null) {
    // Storage is emptied only by a real sign-out; any other null session is transient, so leave everything alone.
    if (owner === null || (await readStoredSession())) return;
    await db.disconnect();
    // An expired or revoked login also ends in a sign-out. Keep unsynced work for its owner; SyncProvider hides it
    // from anyone else, and it is cleared when a different user signs in.
    if (!(await hasUnsyncedWork())) await clearDevice(setOwner);
    return;
  }

  if (owner !== userId) {
    if (owner !== null) await clearDevice(setOwner);
    await db.execute("INSERT INTO data_owner (id, user_id) VALUES ('owner', ?)", [userId]);
    setOwner(userId);
  }
  connectAs(userId).catch(() => console.warn("Sync: could not start"));
}

// One at a time, in order: a sign-out must finish clearing before the next sign-in connects.
let queue = Promise.resolve();

/** Opens the local database to the app and keeps it synced for the signed-in user. */
export function SyncProvider({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const userId = user?.id ?? null;
  /** Whose data is on the device: null = nobody's, undefined = not known yet. */
  const [owner, setOwner] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    if (loading) return;
    queue = queue
      .then(() => applyUser(userId, setOwner))
      .catch(() => console.warn("Sync: could not prepare the local database"));
  }, [userId, loading]);

  // Waits on local reads only (milliseconds, behind the splash screen), so nobody sees or edits another user's rows.
  const ready = userId === null || owner === null || owner === userId;

  return <PowerSyncContext.Provider value={db}>{ready ? children : null}</PowerSyncContext.Provider>;
}
