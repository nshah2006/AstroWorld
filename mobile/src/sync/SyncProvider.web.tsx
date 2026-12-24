import type { ReactNode } from "react";

/** The PowerSync React Native SDK has no web support, so the web preview runs without a local database. */
export function SyncProvider({ children }: { children: ReactNode }) {
  return children;
}
