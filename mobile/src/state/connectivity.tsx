import { useNetworkState } from "expo-network";
import { createContext, type ReactNode, useContext, useEffect, useMemo, useRef, useState } from "react";

type ConnectivityContextValue = {
  isOnline: boolean;
  queuedItems: number;
  queueItem: () => void;
};

const ConnectivityContext = createContext<ConnectivityContextValue | null>(null);

export function ConnectivityProvider({ children }: { children: ReactNode }) {
  const network = useNetworkState();
  // Unknown reachability (still resolving) counts as online, matching navigator.onLine's optimism.
  const isOnline = network.isInternetReachable !== false && network.isConnected !== false;
  const [queuedItems, setQueuedItems] = useState(0);
  const wasOnline = useRef(isOnline);

  useEffect(() => {
    if (isOnline && !wasOnline.current) {
      const timeout = setTimeout(() => setQueuedItems(0), 1400);
      wasOnline.current = isOnline;
      return () => clearTimeout(timeout);
    }
    wasOnline.current = isOnline;
  }, [isOnline]);

  const value = useMemo(
    () => ({
      isOnline,
      queuedItems,
      queueItem: () => {
        if (!isOnline) setQueuedItems((current) => current + 1);
      },
    }),
    [isOnline, queuedItems],
  );

  return <ConnectivityContext.Provider value={value}>{children}</ConnectivityContext.Provider>;
}

export function useConnectivity() {
  const context = useContext(ConnectivityContext);
  if (!context) throw new Error("useConnectivity must be used within ConnectivityProvider");
  return context;
}
