// Placeholder planner targets, until the planner scores real ones.
import type { SuggestedTarget } from "../types";

export const SUGGESTED_TARGETS: SuggestedTarget[] = [
  { id: "m42", name: "Orion Nebula", type: "Emission nebula", window: "8:40–10:15 PM", visibility: 98, thumbnail: "nebula" },
  { id: "jupiter-plan", name: "Jupiter", type: "Planet", window: "7:55–9:30 PM", visibility: 95, thumbnail: "planet" },
  { id: "m45", name: "The Pleiades", type: "Open cluster", window: "9:20–11:40 PM", visibility: 91, thumbnail: "cluster" },
  { id: "m31", name: "Andromeda Galaxy", type: "Spiral galaxy", window: "7:10–8:35 PM", visibility: 84, thumbnail: "galaxy" },
  { id: "m1", name: "Crab Nebula", type: "Supernova remnant", window: "10:05 PM–12:10 AM", visibility: 79, thumbnail: "remnant" },
];
