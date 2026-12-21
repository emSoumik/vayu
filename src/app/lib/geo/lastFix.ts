/**
 * The last GPS fix this device gave Vayu, rounded to two decimals (about 1 km) so it only says which part of town.
 * Lets the Routes search rank "nearest" without asking for location again. Cleared by clearVayuStorage ("vayu" prefix).
 */
import { readStorage, writeStorage } from '../storage';

export const LAST_FIX_STORAGE_KEY = 'vayu.lastFix';
/** Older than this, a fix says where you were, not where you are: the active place is the better guess. */
export const LAST_FIX_MAX_AGE_MS = 24 * 60 * 60_000;

export interface LastFix {
  latitude: number;
  longitude: number;
  at: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function rememberFix(
  point: { latitude: number; longitude: number },
  now = Date.now(),
): void {
  if (!Number.isFinite(point.latitude) || !Number.isFinite(point.longitude))
    return;
  writeStorage<LastFix>(LAST_FIX_STORAGE_KEY, {
    latitude: round2(point.latitude),
    longitude: round2(point.longitude),
    at: now,
  });
}

/** The remembered fix if it is recent enough, else null (also for anything unreadable). */
export function readLastFix(
  now = Date.now(),
  maxAgeMs = LAST_FIX_MAX_AGE_MS,
): LastFix | null {
  const f = readStorage<unknown>(LAST_FIX_STORAGE_KEY, null) as LastFix | null;
  if (!f || typeof f !== 'object') return null;
  const ok =
    Number.isFinite(f.latitude) &&
    Number.isFinite(f.longitude) &&
    Math.abs(f.latitude) <= 90 &&
    Math.abs(f.longitude) <= 180 &&
    Number.isFinite(f.at);
  if (!ok || now - f.at > maxAgeMs || f.at - now > 60_000) return null;
  return { latitude: f.latitude, longitude: f.longitude, at: f.at };
}
