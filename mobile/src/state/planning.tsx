import { createContext, type ReactNode, useContext, useMemo, useState } from "react";

export type SavedSite = {
  id: string;
  name: string;
  location: string;
  bortle: number;
  lastVisited: string;
  distance: string;
};

const initialSites: SavedSite[] = [
  {
    id: "cedar-hill",
    name: "Cedar Hill Overlook",
    location: "Cedar Hill, TX",
    bortle: 5,
    lastVisited: "Nov 18, 2025",
    distance: "24 mi",
  },
  {
    id: "ray-roberts",
    name: "Ray Roberts Lake",
    location: "Pilot Point, TX",
    bortle: 4,
    lastVisited: "Oct 27, 2025",
    distance: "46 mi",
  },
];

type PlanningContextValue = {
  sites: SavedSite[];
  addSite: (site: SavedSite) => void;
};

const PlanningContext = createContext<PlanningContextValue | null>(null);

export function PlanningProvider({ children }: { children: ReactNode }) {
  const [sites, setSites] = useState<SavedSite[]>(initialSites);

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
