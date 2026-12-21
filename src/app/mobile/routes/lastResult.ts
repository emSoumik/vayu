/** The last routes found for each trip (from, to, mode), kept in memory and in localStorage, so coming back to a trip shows its routes at once while fresh ones load. */
import type { RouteOption, RouteTravelMode } from '../../lib/routes';

export interface TripResult {
  routes: RouteOption[];
  attribution: string | null;
  savedAt: number;
}

type Point = { latitude: number; longitude: number };

const STORE_KEY = 'vayu.v3.routes.last.v1';
/** Trips remembered; the oldest goes first. */
const MAX_TRIPS = 6;
/** Skip localStorage for a result this large (characters of JSON); memory still has it. */
const MAX_JSON = 600_000;
/** Older results are not worth showing, even as a placeholder. */
const MAX_AGE_MS = 7 * 24 * 3600_000;

const memory = new Map<string, TripResult>();
let loaded = false;

/** ~11 m of rounding: the same place picked twice is the same trip. */
const coord = (n: number) => n.toFixed(4);

export function tripKey(
  origin: Point | undefined,
  destination: Point | undefined,
  mode: RouteTravelMode,
): string | null {
  if (!origin || !destination) return null;
  return [
    mode,
    coord(origin.latitude),
    coord(origin.longitude),
    coord(destination.latitude),
    coord(destination.longitude),
  ].join('|');
}

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

function load() {
  if (loaded) return;
  loaded = true;
  try {
    const raw = storage()?.getItem(STORE_KEY);
    if (!raw) return;
    const entries = JSON.parse(raw) as [string, TripResult][];
    if (!Array.isArray(entries)) return;
    for (const [k, v] of entries)
      if (
        typeof k === 'string' &&
        v &&
        Array.isArray(v.routes) &&
        v.routes.length
      )
        memory.set(k, v);
  } catch {
    /* unreadable: start empty */
  }
}

function persist() {
  const s = storage();
  if (!s) return;
  try {
    const json = JSON.stringify([...memory]);
    if (json.length > MAX_JSON) {
      // Keep only the newest trip on disk rather than nothing.
      const newest = [...memory].slice(-1);
      const small = JSON.stringify(newest);
      if (small.length <= MAX_JSON) s.setItem(STORE_KEY, small);
      return;
    }
    s.setItem(STORE_KEY, json);
  } catch {
    /* quota or blocked storage: memory still works */
  }
}

export function readTrip(
  key: string | null,
  now = Date.now(),
): TripResult | null {
  if (!key) return null;
  load();
  const hit = memory.get(key);
  if (!hit) return null;
  if (now - hit.savedAt > MAX_AGE_MS) return null;
  return hit;
}

export function saveTrip(
  key: string | null,
  routes: readonly RouteOption[],
  attribution: string | null,
  now = Date.now(),
) {
  if (!key || !routes.length) return;
  load();
  const prev = memory.get(key);
  if (prev && prev.routes === routes) return;
  memory.delete(key);
  memory.set(key, { routes: [...routes], attribution, savedAt: now });
  while (memory.size > MAX_TRIPS)
    memory.delete(memory.keys().next().value as string);
  persist();
}

/** Tests only. */
export function resetTripsForTest() {
  memory.clear();
  loaded = false;
}
