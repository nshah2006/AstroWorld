// Mock sky data from the Figma design, in its 390×844 map coordinate space.
export type SkyObject = {
  id: string;
  name: string;
  shortName: string;
  type: string;
  magnitude: string;
  rise: string;
  set: string;
  altitude: string;
  x: number;
  y: number;
  kind: "planet" | "deepSky";
};

export const MAP_WIDTH = 390;
export const MAP_HEIGHT = 844;

export const SKY_OBJECTS: SkyObject[] = [
  { id: "jupiter", name: "Jupiter", shortName: "JUPITER", type: "Planet", magnitude: "−2.4", rise: "6:42 PM", set: "5:18 AM", altitude: "61°", x: 286, y: 238, kind: "planet" },
  { id: "mars", name: "Mars", shortName: "MARS", type: "Planet", magnitude: "+0.7", rise: "8:06 PM", set: "6:37 AM", altitude: "43°", x: 89, y: 312, kind: "planet" },
  {
    id: "orion-nebula",
    name: "Orion Nebula",
    shortName: "M42 · ORION NEBULA",
    type: "Emission nebula",
    magnitude: "+4.0",
    rise: "7:14 PM",
    set: "4:51 AM",
    altitude: "52°",
    x: 221,
    y: 405,
    kind: "deepSky",
  },
  {
    id: "pleiades",
    name: "The Pleiades",
    shortName: "M45 · PLEIADES",
    type: "Open star cluster",
    magnitude: "+1.6",
    rise: "5:33 PM",
    set: "3:47 AM",
    altitude: "68°",
    x: 113,
    y: 195,
    kind: "deepSky",
  },
];

/** [x, y, radius, opacity] */
export const STARS: readonly (readonly [number, number, number, number])[] = [
  [18, 156, 1.1, 0.8], [35, 225, 0.7, 0.55], [49, 93, 1.5, 0.92], [63, 367, 0.8, 0.62], [72, 147, 0.7, 0.58],
  [86, 248, 1.7, 0.95], [98, 103, 0.8, 0.6], [116, 342, 1.1, 0.72], [127, 78, 1.4, 0.9], [141, 267, 0.7, 0.5],
  [153, 141, 1.1, 0.72], [169, 319, 1.6, 0.94], [181, 183, 0.7, 0.54], [197, 89, 0.9, 0.67], [207, 344, 1.3, 0.78],
  [223, 151, 0.8, 0.55], [238, 269, 1.6, 0.93], [251, 104, 0.7, 0.5], [268, 351, 1.1, 0.72], [282, 144, 1.3, 0.82],
  [301, 318, 0.7, 0.57], [316, 89, 1.5, 0.91], [331, 185, 0.8, 0.61], [347, 276, 1.2, 0.78], [365, 126, 0.7, 0.52],
  [376, 375, 1.3, 0.85], [22, 443, 0.7, 0.5], [44, 516, 1.2, 0.76], [78, 468, 0.8, 0.58], [103, 559, 1.4, 0.88],
  [139, 449, 0.7, 0.53], [165, 527, 1.1, 0.74], [193, 476, 0.8, 0.56], [239, 548, 1.5, 0.91], [272, 461, 0.7, 0.54],
  [309, 527, 1.1, 0.74], [346, 451, 1.4, 0.87], [374, 579, 0.8, 0.56],
];

export const CONSTELLATION_PATHS = [
  "49,93 98,103 127,78 153,141 181,183",
  "86,248 141,267 169,319 207,344 238,269",
  "282,144 316,89 331,185 301,318 268,351",
  "78,468 139,449 193,476 239,548 309,527 346,451",
];

export type TargetThumbnail = "nebula" | "planet" | "cluster" | "galaxy" | "remnant";

export const SUGGESTED_TARGETS: { id: string; name: string; type: string; window: string; visibility: number; thumbnail: TargetThumbnail }[] = [
  { id: "m42", name: "Orion Nebula", type: "Emission nebula", window: "8:40–10:15 PM", visibility: 98, thumbnail: "nebula" },
  { id: "jupiter-plan", name: "Jupiter", type: "Planet", window: "7:55–9:30 PM", visibility: 95, thumbnail: "planet" },
  { id: "m45", name: "The Pleiades", type: "Open cluster", window: "9:20–11:40 PM", visibility: 91, thumbnail: "cluster" },
  { id: "m31", name: "Andromeda Galaxy", type: "Spiral galaxy", window: "7:10–8:35 PM", visibility: 84, thumbnail: "galaxy" },
  { id: "m1", name: "Crab Nebula", type: "Supernova remnant", window: "10:05 PM–12:10 AM", visibility: 79, thumbnail: "remnant" },
];
