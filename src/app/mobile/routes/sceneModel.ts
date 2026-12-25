/** What a route's street scene is made of. Pure: counts come only from the route's own shares, never from invention. */
import type { RouteOption } from '../../lib/routes';

export type Lot = 'tree' | 'water' | 'tower' | 'house';
export const LOTS = 12;
export const MAX_CARS = 7;
/** A fixed order for filling lots, so switching routes changes as few of them as possible. */
const ORDER = [1, 5, 10, 3, 7, 0, 8, 4, 11, 2, 6, 9];
const WATER_FROM = 9;

export interface Scene {
  lots: Lot[];
  cars: number;
}

const share = (n: number | null | undefined) =>
  Math.min(1, Math.max(0, n ?? 0));

/** Null when nothing is known about the roads: then no street is drawn. */
export function sceneOf(route: RouteOption): Scene | null {
  const env = route.environment;
  if (
    !env ||
    !(env.sources.includes('osm-tiles') || env.sources.includes('ors-waytype'))
  )
    return null;
  const busy = share(env.highwayRatio);
  const quiet = share(env.quietWayRatio);
  const water = Math.min(4, Math.round(share(env.waterRatio) * LOTS));
  const trees = Math.min(
    LOTS - water,
    Math.round(share(env.greenCoverRatio) * LOTS),
  );
  const built = LOTS - water - trees;
  const towers =
    busy + quiet > 0 ? Math.round((built * busy) / (busy + quiet)) : 0;
  const lots: Lot[] = Array.from({ length: LOTS }, () => 'house');
  for (let i = 0; i < water; i++) lots[WATER_FROM - i] = 'water';
  let t = trees;
  let w = towers;
  for (const i of ORDER) {
    if (lots[i] === 'water') continue;
    if (t > 0) {
      lots[i] = 'tree';
      t--;
    } else if (w > 0) {
      lots[i] = 'tower';
      w--;
    }
  }
  return {
    lots,
    cars: Math.round(busy * 12 > MAX_CARS ? MAX_CARS : busy * 12),
  };
}
