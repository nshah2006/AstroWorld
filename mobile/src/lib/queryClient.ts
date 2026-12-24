import { focusManager, onlineManager, QueryClient, type UseQueryResult } from "@tanstack/react-query";
import * as Network from "expo-network";
import { AppState, Platform } from "react-native";

import type { ListStatus } from "@/data/types";

/** For server-only data (feed, market, messages). Local-first data goes through PowerSync instead. */
export const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } });

// React Native has no browser online/focus events, so TanStack Query needs both wired up. Registered once.
if (Platform.OS !== "web") {
  onlineManager.setEventListener((setOnline) => {
    const update = (state: Network.NetworkState) => setOnline(state.isConnected !== false);
    const subscription = Network.addNetworkStateListener(update);
    // Android sends no event for the starting state, so an app opened offline would be taken for online.
    Network.getNetworkStateAsync().then(update, () => {});
    return () => subscription.remove();
  });
  AppState.addEventListener("change", (state) => focusManager.setFocused(state === "active"));
}

/** Cached data always wins, so a failed refresh or a dropped connection never blanks a list. */
export function toListStatus(query: Pick<UseQueryResult, "data" | "isError" | "fetchStatus">): ListStatus {
  if (query.data !== undefined) return "ready";
  if (query.fetchStatus === "paused") return "offline";
  return query.isError ? "error" : "loading";
}
