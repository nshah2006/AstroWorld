import { createContext, type ReactNode, useContext, useMemo } from "react";

import { addSite, type NewSite, type SavedSite, useSavedSites } from "@/data";

type PlanningContextValue = {
  sites: SavedSite[];
  /** Resolves once the site is stored on this device; rejects if it could not be. */
  addSite: (site: NewSite) => Promise<void>;
};

const PlanningContext = createContext<PlanningContextValue | null>(null);

export function PlanningProvider({ children }: { children: ReactNode }) {
  const { items: sites } = useSavedSites();
  const value = useMemo(() => ({ sites, addSite }), [sites]);

  return <PlanningContext.Provider value={value}>{children}</PlanningContext.Provider>;
}

export function usePlanning() {
  const context = useContext(PlanningContext);
  if (!context) throw new Error("usePlanning must be used within PlanningProvider");
  return context;
}
