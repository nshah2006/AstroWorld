import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from "react";

type TabBarVisibility = { hidden: boolean; setHidden: (hidden: boolean) => void };

const TabBarVisibilityContext = createContext<TabBarVisibility | null>(null);

export function TabBarVisibilityProvider({ children }: { children: ReactNode }) {
  const [hidden, setHidden] = useState(false);
  const value = useMemo(() => ({ hidden, setHidden }), [hidden]);
  return <TabBarVisibilityContext.Provider value={value}>{children}</TabBarVisibilityContext.Provider>;
}

export function useTabBarVisibility() {
  const context = useContext(TabBarVisibilityContext);
  if (!context) throw new Error("useTabBarVisibility must be used within TabBarVisibilityProvider");
  return context;
}

/** Hide the floating tab bar while a full-screen view (e.g. a listing detail) is mounted. */
export function useHideTabBar(hide = true) {
  const { setHidden } = useTabBarVisibility();
  useEffect(() => {
    setHidden(hide);
    return () => setHidden(false);
  }, [hide, setHidden]);
}
