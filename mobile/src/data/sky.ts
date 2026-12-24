import { CONSTELLATION_PATHS, MAP_HEIGHT, MAP_WIDTH, SKY_OBJECTS, STARS, SUGGESTED_TARGETS } from "./mock/sky";
import type { SkyChart } from "./types";

export const getSkyObjects = () => SKY_OBJECTS;
export const getSuggestedTargets = () => SUGGESTED_TARGETS;
export const getSkyChart = (): SkyChart => ({
  width: MAP_WIDTH,
  height: MAP_HEIGHT,
  stars: STARS,
  constellationPaths: CONSTELLATION_PATHS,
});
