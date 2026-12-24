import { Body, Illumination } from "astronomy-engine";

import { FIGURES, MESSIER, STARS } from "@/sky/catalog";
import { bodyPosition, fixedSky, type Horizontal, type Place, project, riseSet, type RiseSet } from "@/sky/positions";
import { SUGGESTED_TARGETS } from "./mock/sky";
import type { SkyChart, SkyObject } from "./types";

export type { Place, RiseSet } from "@/sky/positions";
export { type SkyPlace, usePlace } from "@/sky/usePlace";

const MAP_WIDTH = 390;
const MAP_HEIGHT = 844;
const HORIZON = { x: 195, y: 350, radius: 176 };

const BODIES = [Body.Moon, Body.Mercury, Body.Venus, Body.Mars, Body.Jupiter, Body.Saturn, Body.Uranus, Body.Neptune];
const MESSIER_LABEL_MAGNITUDE = 5;
const STAR_LABEL_MAGNITUDE = 1;

function toMap(position: Horizontal) {
  const { x, y } = project(position);
  return { x: HORIZON.x + x * HORIZON.radius, y: HORIZON.y + y * HORIZON.radius };
}

/** Every catalog object, including those below the horizon (negative altitude). */
export function getSkyObjects(place: Place, date: Date): SkyObject[] {
  const locate = fixedSky(place, date);
  const messier = MESSIER.map(([id, name, type, constellation, ra, dec, magnitude]): SkyObject => {
    const position = locate({ ra, dec });
    return {
      id,
      name: name ?? id,
      shortName: name ? `${id} · ${name.toUpperCase()}` : id,
      type: `${type} in ${constellation}`,
      magnitude,
      ...position,
      ...toMap(position),
      kind: "deepSky",
      labelled: magnitude <= MESSIER_LABEL_MAGNITUDE,
    };
  });
  const bodies = BODIES.map((body): SkyObject => {
    const position = bodyPosition(body, place, date);
    const isMoon = body === Body.Moon;
    return {
      id: body.toLowerCase(),
      name: body,
      shortName: body.toUpperCase(),
      type: isMoon ? "Natural satellite" : "Planet",
      magnitude: Illumination(body, date).mag,
      ...position,
      ...toMap(position),
      kind: isMoon ? "moon" : "planet",
      labelled: true,
    };
  });
  return [...messier, ...bodies];
}

export function getSkyChart(place: Place, date: Date): SkyChart {
  const locate = fixedSky(place, date);
  const stars = STARS.map(([name, ra, dec, magnitude]) => {
    const position = locate({ ra, dec });
    return { name, magnitude, altitude: position.altitude, ...toMap(position) };
  }).filter((star) => star.altitude > 0);
  const byName = new Map(stars.map((star) => [star.name, star]));
  return {
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    horizon: HORIZON,
    sunAltitude: bodyPosition(Body.Sun, place, date).altitude,
    stars: stars.map(({ name, magnitude, x, y }) => ({
      name,
      x,
      y,
      radius: Math.max(0.7, 1.9 - 0.4 * magnitude),
      opacity: Math.min(1, Math.max(0.55, 1 - 0.13 * magnitude)),
      labelled: magnitude <= STAR_LABEL_MAGNITUDE,
    })),
    constellationPaths: FIGURES.flatMap((figure) =>
      figure.slice(1).flatMap((name, index) => {
        const from = byName.get(figure[index]);
        const to = byName.get(name);
        return from && to ? [`${from.x},${from.y} ${to.x},${to.y}`] : [];
      }),
    ),
  };
}

/** Slower than positions (it searches), so call it for one object at a time. */
export function getRiseSet(objectId: string, place: Place, date: Date): RiseSet | null {
  const entry = MESSIER.find(([id]) => id === objectId);
  const target = entry ? { ra: entry[4], dec: entry[5] } : BODIES.find((body) => body.toLowerCase() === objectId);
  return target ? riseSet(target, place, date) : null;
}

export const getSuggestedTargets = () => SUGGESTED_TARGETS;
