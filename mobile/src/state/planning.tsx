import { useAuth } from "@/state/auth";
import { getSavedSites, type SavedSite } from "@/data";
import { createContext, type ReactNode, useContext, useMemo, useState } from "react";

export type { SavedSite };

const initialSites = getSavedSites();

type PlanningContextValue = {
  sites: SavedSite[];
  addSite: (site: SavedSite) => void;
};

const PlanningContext = createContext<PlanningContextValue | null>(null);

export function PlanningProvider({ children }: { children: ReactNode }) {
  const [sites, setSites] = useState<SavedSite[]>(initialSites);

  const userId = useAuth().user?.id ?? null;
  const [previousUserId, setPreviousUserId] = useState(userId);

  if (previousUserId !== userId) {
    setPreviousUserId(userId);
    setSites(initialSites);
  }
  const value = useMemo(
    () => ({
      sites,
      addSite: (site: SavedSite) =>
        setSites((current) => (current.some((saved) => saved.id === site.id) ? current : [site, ...current])),
    }),
    [sites],
  );

  return <PlanningContext.Provider value={value}>{children}</PlanningContext.Provider>;
}

export function usePlanning() {
  const context = useContext(PlanningContext);
  if (!context) throw new Error("usePlanning must be used within PlanningProvider");
  return context;
}
