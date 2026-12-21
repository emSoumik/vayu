import { readStorage, writeStorage } from '../storage';

/** Cleared with the rest of the device data: clearVayuStorage removes every key that starts with "vayu". */
export type RecentScope = 'city' | 'any';
export const recentKey = (scope: RecentScope) => `vayu.recent.${scope}`;
/** Before scoping, city picks and Routes searches shared one list. */
const LEGACY_KEY = 'vayu.recentSearches';
export const MAX_RECENT = 5;

export interface RecentPlace {
  id: string;
  name: string;
  area: string;
  latitude: number;
  longitude: number;
  timeZone?: string;
  country?: string;
  countryCode?: string;
}

const isRecent = (value: unknown): value is RecentPlace => {
  const p = value as RecentPlace;
  return (
    !!p &&
    typeof p.id === 'string' &&
    typeof p.name === 'string' &&
    typeof p.area === 'string' &&
    Number.isFinite(p.latitude) &&
    Number.isFinite(p.longitude)
  );
};

function dropLegacy(): void {
  try {
    if (
      typeof window !== 'undefined' &&
      window.localStorage.getItem(LEGACY_KEY) !== null
    ) {
      window.localStorage.removeItem(LEGACY_KEY);
    }
  } catch {
    /* storage unavailable */
  }
}

const rawCache = new Map<
  RecentScope,
  { raw: string | null; value: RecentPlace[] }
>();

export function readRecents(scope: RecentScope): RecentPlace[] {
  dropLegacy();
  const key = recentKey(scope);
  if (typeof window === 'undefined') return [];
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    return [];
  }
  const hit = rawCache.get(scope);
  if (hit && hit.raw === raw) return hit.value;
  const parsed = raw ? readStorage<unknown>(key, []) : [];
  const value = Array.isArray(parsed)
    ? parsed.filter(isRecent).slice(0, MAX_RECENT)
    : [];
  rawCache.set(scope, { raw, value });
  return value;
}

const sameSpot = (a: RecentPlace, b: RecentPlace) =>
  a.id === b.id ||
  (Math.abs(a.latitude - b.latitude) < 0.001 &&
    Math.abs(a.longitude - b.longitude) < 0.001);

/** Newest first, no repeats, at most MAX_RECENT. Returns the stored list. */
export function addRecent(
  scope: RecentScope,
  place: RecentPlace,
): RecentPlace[] {
  const next = [
    place,
    ...readRecents(scope).filter((p) => !sameSpot(p, place)),
  ].slice(0, MAX_RECENT);
  writeStorage(recentKey(scope), next);
  return next;
}

export function clearRecents(scope: RecentScope): void {
  writeStorage(recentKey(scope), []);
}
