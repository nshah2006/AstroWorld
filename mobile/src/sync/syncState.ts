// Pure, so data/localRows.check.ts can run it in plain Node.

/** `offline`: no network, or the sync service can't be reached. */
export type SyncState = "synced" | "syncing" | "offline";

type Status = {
  connected: boolean;
  connecting: boolean;
  downloading: boolean;
  uploading: boolean;
  downloadError?: Error;
  hasSynced?: boolean;
};

export function toSyncState(isOnline: boolean, waiting: number, status: Status): SyncState {
  // PowerSync keeps the last error while it retries, so a server that is down doesn't flicker between states.
  if (!isOnline || (!status.connected && (status.downloadError || !status.connecting))) return "offline";
  const upToDate = status.connected && status.hasSynced && waiting === 0 && !status.downloading && !status.uploading;
  return upToDate ? "synced" : "syncing";
}
