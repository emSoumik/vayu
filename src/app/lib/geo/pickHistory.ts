/**
 * Places picked in the Routes search, kept on this device so habits rank first next time (see placeRank.applyAffinity).
 * Cleared with the rest of the device data: clearVayuStorage removes every key that starts with "vayu".
 */
import { readStorage, writeStorage } from '../storage';
import type { PlaceCategory } from './photon';
import { frecency, SAME_SPOT_KM, type PickSignal } from './placeRank';
import { distanceKm } from './distance';
import { tokensOf } from './placeIntent';
import type { GeoPlace } from './search';

export const PICKS_STORAGE_KEY = 'vayu.placePicks';
export const MAX_PICKS = 60;
/** Words remembered per place: enough for "metro", "indira", "100 ft road" and a few more. */
const MAX_TOKENS = 12;

export interface PlacePick extends PickSignal {
  count: number;
  country?: string;
  countryCode?: string;
  timeZone?: string;
}

const CATEGORIES = new Set<PlaceCategory>([
  'station',
  'busStop',
  'busStation',
  'airport',
  'food',
  'shop',
  'health',
  'school',
  'park',
  'hotel',
  'worship',
  'street',
  'area',
  'place',
]);

const isPick = (value: unknown): value is PlacePick => {
  const p = value as PlacePick;
  return (
    !!p &&
    typeof p.id === 'string' &&
    typeof p.name === 'string' &&
    !!p.name &&
    typeof p.area === 'string' &&
    Number.isFinite(p.latitude) &&
    Number.isFinite(p.longitude) &&
    Math.abs(p.latitude) <= 90 &&
    Math.abs(p.longitude) <= 180 &&
    Number.isFinite(p.score) &&
    p.score > 0 &&
    Number.isFinite(p.lastAt) &&
    Number.isFinite(p.count) &&
    Array.isArray(p.tokens) &&
    (p.category === undefined || CATEGORIES.has(p.category))
  );
};

let cachedRaw: string | null | undefined;
let cachedPicks: PlacePick[] = [];

/** Every valid stored pick; anything unreadable is ignored (never throws). */
export function readPicks(): PlacePick[] {
  if (typeof window === 'undefined') return [];
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(PICKS_STORAGE_KEY);
  } catch {
    return [];
  }
  if (raw === cachedRaw) return cachedPicks;
  cachedRaw = raw;
  const parsed = raw ? readStorage<unknown>(PICKS_STORAGE_KEY, []) : [];
  cachedPicks = Array.isArray(parsed)
    ? parsed
        .filter(isPick)
        .map((p) => ({
          ...p,
          tokens: p.tokens
            .filter((t): t is string => typeof t === 'string')
            .slice(0, MAX_TOKENS),
        }))
        .slice(0, MAX_PICKS)
    : [];
  return cachedPicks;
}

export interface PickedPlace {
  id: string;
  name: string;
  area: string;
  latitude: number;
  longitude: number;
  category?: PlaceCategory;
  country?: string;
  countryCode?: string;
  timeZone?: string;
}

/**
 * Remembers one pick and the words typed before it. The same place (same id, or same kind within ~150 m) adds to
 * its decayed count; past MAX_PICKS the weakest habit is forgotten. Returns the stored list.
 */
export function recordPick(
  place: PickedPlace,
  query: string,
  now = Date.now(),
): PlacePick[] {
  const list = readPicks();
  const i = list.findIndex(
    (p) =>
      p.id === place.id ||
      (p.category === place.category && distanceKm(p, place) <= SAME_SPOT_KM),
  );
  const prev = i >= 0 ? list[i] : null;
  const words = tokensOf(query).filter((t) => t.length >= 2);
  const tokens = [...new Set([...words, ...(prev?.tokens ?? [])])].slice(
    0,
    MAX_TOKENS,
  );
  const pick: PlacePick = {
    id: place.id,
    name: place.name,
    area: place.area,
    latitude: place.latitude,
    longitude: place.longitude,
    ...(place.category ? { category: place.category } : {}),
    ...(place.country ? { country: place.country } : {}),
    ...(place.countryCode ? { countryCode: place.countryCode } : {}),
    ...(place.timeZone ? { timeZone: place.timeZone } : {}),
    count: (prev?.count ?? 0) + 1,
    score: (prev ? frecency(prev.score, prev.lastAt, now) : 0) + 1,
    lastAt: now,
    tokens,
  };
  const rest = list.filter((_, k) => k !== i);
  const next = [pick, ...rest]
    .sort(
      (a, b) =>
        frecency(b.score, b.lastAt, now) - frecency(a.score, a.lastAt, now),
    )
    .slice(0, MAX_PICKS);
  writeStorage(PICKS_STORAGE_KEY, next);
  return next;
}

/** A remembered pick as a search result row. */
export function pickToPlace(pick: PlacePick): GeoPlace {
  return {
    id: pick.id,
    name: pick.name,
    area: pick.area,
    latitude: pick.latitude,
    longitude: pick.longitude,
    ...(pick.category ? { kind: pick.category, category: pick.category } : {}),
    ...(pick.country ? { country: pick.country } : {}),
    ...(pick.countryCode ? { countryCode: pick.countryCode } : {}),
    ...(pick.timeZone ? { timeZone: pick.timeZone } : {}),
  };
}

export function clearPicks(): void {
  writeStorage(PICKS_STORAGE_KEY, []);
}
