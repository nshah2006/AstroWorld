import { useNetworkState } from "expo-network";
import { createContext, type ReactNode, useContext, useMemo } from "react";

import { useQuery, useStatus } from "@/sync/local";
import { type SyncState, toSyncState } from "@/sync/syncState";

type ConnectivityContextValue = {
  /** Device network. Server-only features (feed, market, messages) depend on this one. */
  isOnline: boolean;
  /** Local-first data: sessions, gear, sites. */
  syncState: SyncState;
  /** Local changes waiting to upload. One save counts once, however many rows it wrote. */
  queuedItems: number;
  /** @deprecated Does nothing: queuedItems counts real local writes. Remove with its last caller. */
  queueItem: () => void;
};

// Reading data_owner also re-runs the count when another user signs in and the old queue has been cleared.
const WAITING_SQL = `SELECT count(DISTINCT tx_id) AS count FROM ps_crud WHERE EXISTS (SELECT 1 FROM data_owner)`;

const queueItem = () => {};

const ConnectivityContext = createContext<ConnectivityContextValue | null>(null);

export function ConnectivityProvider({ children }: { children: ReactNode }) {
  const network = useNetworkState();
  const status = useStatus();
  const { data } = useQuery<{ count: number }>(WAITING_SQL, [], { reportFetching: false });

  // Unknown reachability (still resolving) counts as online.
  const isOnline = network.isInternetReachable !== false && network.isConnected !== false;
  const queuedItems = data[0]?.count ?? 0;
  const syncState = toSyncState(isOnline, queuedItems, status);

  const value = useMemo(() => ({ isOnline, syncState, queuedItems, queueItem }), [isOnline, syncState, queuedItems]);

  return <ConnectivityContext.Provider value={value}>{children}</ConnectivityContext.Provider>;
}

export function useConnectivity() {
  const context = useContext(ConnectivityContext);
  if (!context) throw new Error("useConnectivity must be used within ConnectivityProvider");
  return context;
}
