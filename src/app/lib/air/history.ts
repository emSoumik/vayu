import type { AirLocation } from './airQuality';

/** One hourly modelled sample from Open-Meteo. `time` is local wall-clock (no zone). */
export interface AirHistoryPoint {
  time: string;
  usAqi: number | null;
  pm25: number | null;
}

export interface AirDaySummary {
  /** Local calendar date, YYYY-MM-DD. */
  date: string;
  meanAqi: number | null;
  maxAqi: number | null;
  /** Local hour (0-23) of the highest AQI. */
  peakHour: number | null;
  sampleCount: number;
}

export interface AirHistory {
  location: AirLocation;
  fetchedAt: string;
  source: 'live' | 'cached';
  hourly: AirHistoryPoint[];
  /** Hourly points for the latest local day, oldest first. */
  today: AirHistoryPoint[];
  /** Up to seven completed or in-progress local days, oldest first. */
  days: AirDaySummary[];
}

export type AirHistoryResult =
  | { status: 'available'; history: AirHistory }
  | { status: 'error'; message: string };

export interface AirHistoryDependencies {
  fetch?: typeof fetch;
  now?: () => Date;
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null;
  signal?: AbortSignal;
}

const ENDPOINT = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const CACHE_PREFIX = 'vayu.air.history.';

const finite = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.round(value)
    : null;

interface OpenMeteoHourly {
  time?: unknown;
  us_aqi?: unknown;
  pm2_5?: unknown;
}

/** Turns the provider's parallel arrays into typed hourly points. Invalid rows are dropped. */
export function normaliseHourly(payload: unknown): AirHistoryPoint[] {
  const hourly = (payload as { hourly?: OpenMeteoHourly } | null)?.hourly;
  if (!hourly || !Array.isArray(hourly.time)) return [];
  const aqi = Array.isArray(hourly.us_aqi) ? hourly.us_aqi : [];
  const pm = Array.isArray(hourly.pm2_5) ? hourly.pm2_5 : [];
  const points: AirHistoryPoint[] = [];
  hourly.time.forEach((time, index) => {
    if (
      typeof time !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(time)
    )
      return;
    const point = { time, usAqi: finite(aqi[index]), pm25: finite(pm[index]) };
    if (point.usAqi != null || point.pm25 != null) points.push(point);
  });
  return points;
}

/** Groups hourly samples into local days and keeps the latest `maxDays`. */
export function summariseDays(
  hourly: readonly AirHistoryPoint[],
  maxDays = 7,
): AirDaySummary[] {
  const byDate = new Map<string, AirHistoryPoint[]>();
  for (const point of hourly) {
    const date = point.time.slice(0, 10);
    byDate.set(date, [...(byDate.get(date) ?? []), point]);
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-maxDays)
    .map(([date, points]) => {
      const rated = points.filter((p) => p.usAqi != null);
      const total = rated.reduce((sum, p) => sum + (p.usAqi ?? 0), 0);
      const peak = rated.reduce<AirHistoryPoint | null>(
        (best, p) => (!best || (p.usAqi ?? 0) > (best.usAqi ?? 0) ? p : best),
        null,
      );
      return {
        date,
        meanAqi: rated.length ? Math.round(total / rated.length) : null,
        maxAqi: peak?.usAqi ?? null,
        peakHour: peak ? Number(peak.time.slice(11, 13)) : null,
        sampleCount: points.length,
      };
    });
}

export function buildHistory(
  hourly: AirHistoryPoint[],
  location: AirLocation,
  fetchedAt: string,
  source: AirHistory['source'],
): AirHistory {
  const days = summariseDays(hourly);
  const latest = days.at(-1)?.date;
  return {
    location,
    fetchedAt,
    source,
    hourly,
    today: latest ? hourly.filter((p) => p.time.startsWith(latest)) : [],
    days,
  };
}

const cacheKey = (location: AirLocation) =>
  `${CACHE_PREFIX}${location.latitude.toFixed(2)},${location.longitude.toFixed(2)}`;

function storageFor(deps: AirHistoryDependencies) {
  if (deps.storage !== undefined) return deps.storage;
  return typeof window === 'undefined' ? null : window.localStorage;
}

function readCache(
  location: AirLocation,
  deps: AirHistoryDependencies,
): AirHistory | null {
  const storage = storageFor(deps);
  if (!storage) return null;
  let cached: { fetchedAt?: string; hourly?: AirHistoryPoint[] } | null = null;
  try {
    const raw = storage.getItem(cacheKey(location));
    cached = raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
  if (
    !cached?.fetchedAt ||
    !Array.isArray(cached.hourly) ||
    !cached.hourly.length
  )
    return null;
  return buildHistory(cached.hourly, location, cached.fetchedAt, 'cached');
}

/**
 * Loads seven days of hourly modelled US AQI and PM2.5 from Open-Meteo.
 * Falls back to the last cached copy on failure; never invents data.
 */
export async function loadAirHistory(
  location: AirLocation,
  deps: AirHistoryDependencies = {},
): Promise<AirHistoryResult> {
  const fetcher = deps.fetch ?? globalThis.fetch;
  const now = deps.now ?? (() => new Date());
  try {
    if (!fetcher)
      throw new Error('Air history is unavailable in this environment.');
    const url = new URL(ENDPOINT);
    url.searchParams.set('latitude', String(location.latitude));
    url.searchParams.set('longitude', String(location.longitude));
    url.searchParams.set('hourly', 'us_aqi,pm2_5');
    url.searchParams.set('past_days', '6');
    url.searchParams.set('forecast_days', '1');
    url.searchParams.set('timezone', 'auto');
    const response = await fetcher(url, { signal: deps.signal });
    if (!response.ok)
      throw new Error(`Air history request failed (${response.status}).`);
    const hourly = normaliseHourly(await response.json());
    if (!hourly.length)
      throw new Error('Air history response had no usable samples.');
    const fetchedAt = now().toISOString();
    try {
      storageFor(deps)?.setItem(
        cacheKey(location),
        JSON.stringify({ fetchedAt, hourly }),
      );
    } catch {
      // Quota or private-mode failures must not discard a valid result.
    }
    return {
      status: 'available',
      history: buildHistory(hourly, location, fetchedAt, 'live'),
    };
  } catch (error) {
    if (deps.signal?.aborted) return { status: 'error', message: 'Cancelled.' };
    const cached = readCache(location, deps);
    if (cached) return { status: 'available', history: cached };
    return {
      status: 'error',
      message:
        error instanceof Error
          ? error.message
          : 'Air history could not be loaded.',
    };
  }
}
