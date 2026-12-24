import type { Condition, EquipmentModel, GearItem, ObservationSession } from "../types";

export const SESSIONS: ObservationSession[] = [
  { id: "1", date: "JAN 18, 2026", location: "Cedar Hill Overlook", objects: ["Orion Nebula", "Jupiter", "Sirius"], gear: "8″ Dobsonian · 25mm Plössl" },
  { id: "2", date: "JAN 07, 2026", location: "Ray Roberts Lake", objects: ["Pleiades", "Andromeda Galaxy"], gear: "70mm Refractor · 10×50 Binoculars" },
  { id: "3", date: "DEC 22, 2025", location: "Trinity River Audubon", objects: ["Saturn", "Double Cluster"], gear: "Celestron NexStar 6SE" },
];

export const CELESTIAL_OBJECTS = [
  "Orion Nebula",
  "Jupiter",
  "The Pleiades",
  "Andromeda Galaxy",
  "Mars",
  "Crab Nebula",
  "Double Cluster",
  "Sirius",
  "Saturn",
  "Whirlpool Galaxy",
  "Ring Nebula",
  "Beehive Cluster",
];

export const SAVED_GEAR: GearItem[] = [
  { id: "dob", name: "Orion SkyQuest 8″", type: "Dobsonian telescope" },
  { id: "refractor", name: "AstroView 70mm", type: "Refractor" },
  { id: "binos", name: "Nikon Aculon 10×50", type: "Binoculars" },
  { id: "eyepiece", name: "25mm Plössl", type: "Eyepiece" },
];

export const SESSION_CONDITIONS: Condition[] = [
  { kind: "date", label: "Date", value: "Jan 24" },
  { kind: "time", label: "Time", value: "8:45 PM" },
  { kind: "location", label: "Location", value: "Irving" },
  { kind: "moon", label: "Moon", value: "31%" },
  { kind: "seeing", label: "Seeing", value: "Good" },
  { kind: "clouds", label: "Clouds", value: "14%" },
];

export const EQUIPMENT_CATALOG: EquipmentModel[] = [
  { id: "orion-xt8", brand: "Orion", model: "SkyQuest XT8", aperture: "203mm · 8″" },
  { id: "nexstar-6se", brand: "Celestron", model: "NexStar 6SE", aperture: "150mm · 6″" },
  { id: "heritage-130", brand: "Sky-Watcher", model: "Heritage 130P", aperture: "130mm · 5.1″" },
  { id: "ad8", brand: "Apertura", model: "AD8 Dobsonian", aperture: "203mm · 8″" },
  { id: "at72edii", brand: "Astro-Tech", model: "AT72EDII", aperture: "72mm · 2.8″" },
  { id: "seestar-s50", brand: "ZWO", model: "Seestar S50", aperture: "50mm · 2″" },
];
