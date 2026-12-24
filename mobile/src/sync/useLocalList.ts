import type { ListResult } from "@/data/types";
import { useConnectivity } from "@/state/connectivity";
import { useQuery, useStatus } from "@/sync/local";

/** A watched local query as a list: re-renders whenever a table it reads changes. */
export function useLocalList<Row, T>(sql: string, toItems: (rows: Row[]) => T[]): ListResult<T> {
  const { data, isLoading, error, refresh } = useQuery<Row>(sql, [], { reportFetching: false });
  const { hasSynced } = useStatus();
  const { syncState } = useConnectivity();

  const items = toItems(data);
  const retry = () => void refresh?.();
  if (items.length > 0) return { items, status: "ready", retry };
  if (isLoading) return { items, status: "loading", retry };
  if (error) return { items, status: "error", retry };
  // Before the first full download, no rows doesn't mean there are none.
  return { items, status: hasSynced ? "ready" : syncState === "offline" ? "offline" : "loading", retry };
}
