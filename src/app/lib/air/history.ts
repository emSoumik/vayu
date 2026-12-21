import {
  CURRENT_AIR_FIELDS,
  cacheAir,
  normaliseOpenMeteoAir,
  seedLiveAir,
  type AirLocation,
  type AirQualityReading,
} from './airQuality';
import { deviceTimeZone, isValidTimeZone, localDateKey } from './time';
import { createParsedStorageCache } from '../storage';

/** One hourly modelled sample from Open-Meteo. `time` is local wall-clock (no zone). */
export interface AirHistoryPoint {
  time: string;
  usAqi: number | null;
  pm25: number | null;
  /** µg/m³. Absent on older cached copies. */
  pm10?: number | null;
  no2?: number | null;
  o3?: number | null;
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
  source: 'live' | 'cached' | 'sample';
  /** Everything loaded, oldest first: about 6 days back to 2 days ahead, in the place's local wall-clock. */
  hourly: AirHistoryPoint[];
  /** IANA zone the `time` strings are in. Missing on copies cached before zones were stored (treated as the device zone). */
  timeZone?: string;
  /** The provider's UTC offset for the place at fetch time. */
  utcOffsetSeconds?: number | null;
  /** Hourly points for the place's local calendar day today (including the hours still to come), oldest first. */
  today: AirHistoryPoint[];
  /** Up to seven local days ending today, oldest first. Never includes forecast days after today. */
  days: AirDaySummary[];
  /** Current reading returned in the same combined Open-Meteo call, when present. */
  current?: AirQualityReading | null;
}

export type AirHistoryResult =
  | { status: 'available'; history: AirHistory }
  | { status: 'error'; message: string };

/** What one provider response holds, before it is cut into today and days for a given "now". */
export interface RawAirHistory {
  hourly: AirHistoryPoint[];
  timeZone?: string;
  utcOffsetSeconds?: number | null;
  fetchedAt: string;
  current?: AirQualityReading | null;
}

/** Shares one request between callers asking for the same place within a short window. */
export interface RequestDedupe {
  run(
    key: string,
    load: () => Promise<RawAirHistory>,
    nowMs: number,
  ): Promise<RawAirHistory>;
  clear(): void;
}

const MAX_DEDUPE_ENTRIES = 32;

export function createRequestDedupe(
  ttlMs = 60_000,
  maxEntries = MAX_DEDUPE_ENTRIES,
): RequestDedupe {
  const entries = new Map<
    string,
    { promise: Promise<RawAirHistory>; settledAt: number | null }
  >();
  return {
    run(key, load, nowMs) {
      const hit = entries.get(key);
      if (hit && (hit.settledAt == null || nowMs - hit.settledAt < ttlMs))
        return hit.promise;
      if (entries.size >= maxEntries && !entries.has(key)) {
        for (const [k, v] of entries) {
          if (v.settledAt != null && nowMs - v.settledAt >= ttlMs)
            entries.delete(k);
        }
        if (entries.size >= maxEntries) {
          const oldest = entries.keys().next().value;
          if (oldest !== undefined) entries.delete(oldest);
        }
      }
      const entry = {
        promise: load(),
        settledAt: null as number | null,
      };
      entries.set(key, entry);
      entry.promise.then(
        () => {
          entry.settledAt = nowMs;
        },
        () => {
          // Never keep a failure: the next caller retries.
          if (entries.get(key) === entry) entries.delete(key);
        },
      );
      return entry.promise;
    },
    clear: () => entries.clear(),
  };
}

const sharedRequests = createRequestDedupe();
const parsedStorageHistory = createParsedStorageCache<Partial<RawAirHistory>>();

export interface AirHistoryDependencies {
  fetch?: typeof fetch;
  now?: () => Date;
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null;
  signal?: AbortSignal;
  /**
   * Request sharing. Defaults to a process-wide 60 s cache, except when a custom fetch is injected
   * (tests), where it is off. Pass null to disable or an instance from createRequestDedupe().
   */
  requests?: RequestDedupe | null;
  /** Ask the network even when the saved copy is fresh (pull to refresh). */
  force?: boolean;
}

const ENDPOINT = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const CACHE_PREFIX = 'vayu.air.history.';
const HOURLY_FIELDS = 'us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone';
const REQUEST_TIMEOUT_MS = 15_000;

const finite = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.round(value)
    : null;

interface OpenMeteoHourly {
  time?: unknown;
  us_aqi?: unknown;
  pm2_5?: unknown;
  pm10?: unknown;
  nitrogen_dioxide?: unknown;
  ozone?: unknown;
}

/** Turns the provider's parallel arrays into typed hourly points. Invalid rows are dropped. */
export function normaliseHourly(payload: unknown): AirHistoryPoint[] {
  const hourly = (payload as { hourly?: OpenMeteoHourly } | null)?.hourly;
  if (!hourly || !Array.isArray(hourly.time)) return [];
  const column = (value: unknown): unknown[] =>
    Array.isArray(value) ? value : [];
  const aqi = column(hourly.us_aqi);
  const pm = column(hourly.pm2_5);
  const pm10 = column(hourly.pm10);
  const no2 = column(hourly.nitrogen_dioxide);
  const o3 = column(hourly.ozone);
  const points: AirHistoryPoint[] = [];
  hourly.time.forEach((time, index) => {
    if (
      typeof time !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(time)
    )
      return;
    const point: AirHistoryPoint = {
      time,
      usAqi: finite(aqi[index]),
      pm25: finite(pm[index]),
      pm10: finite(pm10[index]),
      no2: finite(no2[index]),
      o3: finite(o3[index]),
    };
    if (point.usAqi != null || point.pm25 != null) points.push(point);
  });
  return points;
}

/** Reads the zone the provider resolved for the coordinates (timezone=auto). */
export function readZone(payload: unknown): {
  timeZone?: string;
  utcOffsetSeconds: number | null;
} {
  const p = payload as {
    timezone?: unknown;
    utc_offset_seconds?: unknown;
  } | null;
  const offset = p?.utc_offset_seconds;
  return {
    timeZone:
      typeof p?.timezone === 'string' && isValidTimeZone(p.timezone)
        ? p.timezone
        : undefined,
    utcOffsetSeconds:
      typeof offset === 'number' && Number.isFinite(offset) ? offset : null,
  };
}

/** Groups hourly samples into local days and keeps the latest `maxDays`. */
export function summariseDays(
  hourly: readonly AirHistoryPoint[],
  maxDays = 7,
): AirDaySummary[] {
  const byDate = new Map<string, AirHistoryPoint[]>();
  for (const point of hourly) {
    const date = point.time.slice(0, 10);
    let bucket = byDate.get(date);
    if (!bucket) {
      bucket = [];
      byDate.set(date, bucket);
    }
    bucket.push(point);
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-maxDays)
    .map(([date, points]) => {
      let total = 0;
      let ratedCount = 0;
      let peak: AirHistoryPoint | null = null;
      for (const p of points) {
        if (p.usAqi == null) continue;
        total += p.usAqi;
        ratedCount += 1;
        if (!peak || p.usAqi > (peak.usAqi as number)) peak = p;
      }
      return {
        date,
        meanAqi: ratedCount ? Math.round(total / ratedCount) : null,
        maxAqi: peak?.usAqi ?? null,
        peakHour: peak ? Number(peak.time.slice(11, 13)) : null,
        sampleCount: points.length,
      };
    });
}

export interface HistoryMeta {
  timeZone?: string;
  utcOffsetSeconds?: number | null;
  /** The instant "today" is judged at. Defaults to the current time. */
  now?: Date;
  current?: AirQualityReading | null;
}

/**
 * Cuts the loaded hours into the place's local "today" and the last seven local days up to and including
 * today. The payload now reaches into forecast days, so the last date in it is no longer today.
 */
export function buildHistory(
  hourly: AirHistoryPoint[],
  location: AirLocation,
  fetchedAt: string,
  source: AirHistory['source'],
  meta: HistoryMeta = {},
): AirHistory {
  const timeZone = isValidTimeZone(meta.timeZone) ? meta.timeZone : undefined;
  const todayKey = localDateKey(
    (meta.now ?? new Date()).getTime(),
    timeZone ?? deviceTimeZone(),
  );
  // Single pass for both upToToday (so forecast days cannot push real days out of the seven) and today.
  const upToToday: AirHistoryPoint[] = [];
  const today: AirHistoryPoint[] = [];
  for (const p of hourly) {
    const day = p.time.slice(0, 10);
    if (day <= todayKey) {
      upToToday.push(p);
      if (day === todayKey) today.push(p);
    }
  }
  return {
    location,
    fetchedAt,
    source,
    hourly,
    ...(timeZone ? { timeZone } : {}),
    ...(meta.utcOffsetSeconds != null
      ? { utcOffsetSeconds: meta.utcOffsetSeconds }
      : {}),
    ...(meta.current !== undefined ? { current: meta.current } : {}),
    today,
    days: summariseDays(upToToday),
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
  now: Date,
): AirHistory | null {
  const cached = parsedStorageHistory.read(
    cacheKey(location),
    storageFor(deps),
    deps.storage === undefined,
    (raw) => JSON.parse(raw) as Partial<RawAirHistory>,
  );
  if (
    !cached?.fetchedAt ||
    !Array.isArray(cached.hourly) ||
    !cached.hourly.length
  ) {
    return null;
  }
  // Rebuilt against the current time, so a day-old copy shows today's hours, not the day it was saved.
  return buildHistory(cached.hourly, location, cached.fetchedAt, 'cached', {
    timeZone: cached.timeZone ?? location.timeZone,
    utcOffsetSeconds: cached.utcOffsetSeconds,
    now,
  });
}

/** How long a saved copy counts as live. The provider's model moves on the hour, so a copy from an earlier clock hour is never fresh. */
export const FRESH_MS = 10 * 60_000;
const HOUR_MS = 3_600_000;

function isFresh(fetchedAt: string | undefined, now: Date): boolean {
  const at = fetchedAt ? Date.parse(fetchedAt) : NaN;
  const t = now.getTime();
  return (
    Number.isFinite(at) &&
    t - at >= 0 &&
    t - at < FRESH_MS &&
    Math.floor(at / HOUR_MS) === Math.floor(t / HOUR_MS)
  );
}

/** The saved history for a place when it was fetched within FRESH_MS in this clock hour, rebuilt as live (with its current reading), else null.
 * Reloads, remounts and tab switches use this instead of asking the network for data they already have. */
export function readFreshAirHistory(
  location: AirLocation,
  deps: AirHistoryDependencies = {},
): AirHistory | null {
  const now = (deps.now ?? (() => new Date()))();
  const cached = parsedStorageHistory.read(
    cacheKey(location),
    storageFor(deps),
    deps.storage === undefined,
    (raw) => JSON.parse(raw) as Partial<RawAirHistory>,
  );
  if (
    !cached ||
    !Array.isArray(cached.hourly) ||
    !cached.hourly.length ||
    !isFresh(cached.fetchedAt, now)
  )
    return null;
  const current =
    cached.current && typeof cached.current === 'object'
      ? { ...cached.current, location }
      : null;
  return buildHistory(
    cached.hourly,
    location,
    cached.fetchedAt as string,
    'live',
    {
      timeZone: cached.timeZone ?? location.timeZone,
      utcOffsetSeconds: cached.utcOffsetSeconds,
      current,
      now,
    },
  );
}

/** The last saved history for a place, rebuilt against now, or null. Lets a screen paint before the network answers. */
export function readCachedAirHistory(
  location: AirLocation,
  deps: AirHistoryDependencies = {},
): AirHistory | null {
  return readCache(location, deps, (deps.now ?? (() => new Date()))());
}

function writeCache(
  location: AirLocation,
  raw: RawAirHistory,
  deps: AirHistoryDependencies,
) {
  const toSave: RawAirHistory = {
    hourly: raw.hourly,
    timeZone: raw.timeZone,
    utcOffsetSeconds: raw.utcOffsetSeconds,
    fetchedAt: raw.fetchedAt,
    // Kept so a reload within the fresh window can paint the live number without asking the network again.
    current: raw.current ?? null,
  };
  parsedStorageHistory.write(
    cacheKey(location),
    toSave,
    storageFor(deps),
    deps.storage === undefined,
  );
}

async function fetchRaw(
  location: AirLocation,
  fetcher: typeof fetch,
  now: () => Date,
): Promise<RawAirHistory> {
  const url = new URL(ENDPOINT);
  url.searchParams.set('latitude', String(location.latitude));
  url.searchParams.set('longitude', String(location.longitude));
  url.searchParams.set('hourly', HOURLY_FIELDS);
  // Piggyback current measurements on the same Open-Meteo call so Today/Trends need only one HTTP request.
  url.searchParams.set('current', CURRENT_AIR_FIELDS);
  url.searchParams.set('past_days', '6');
  url.searchParams.set('forecast_days', '3');
  url.searchParams.set('timezone', 'auto');
  // The shared request never takes a caller's signal: one caller leaving must not cancel it for the rest.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetcher(url, { signal: controller.signal });
    if (!response.ok)
      throw new Error(`Air history request failed (${response.status}).`);
    const payload: unknown = await response.json();
    const hourly = normaliseHourly(payload);
    if (!hourly.length)
      throw new Error('Air history response had no usable samples.');
    const zone = readZone(payload);
    const fetchedAt = now().toISOString();
    const current = normaliseOpenMeteoAir(
      payload as { current?: Record<string, unknown> },
      location,
      fetchedAt,
      {
        timeZone: zone.timeZone ?? location.timeZone,
        utcOffsetSeconds: zone.utcOffsetSeconds,
      },
    );
    return {
      hourly,
      timeZone: zone.timeZone ?? location.timeZone,
      utcOffsetSeconds: zone.utcOffsetSeconds,
      fetchedAt,
      current,
    };
  } finally {
    clearTimeout(timer);
  }
}

function raceSignal<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return promise;
  if (signal.aborted) return Promise.reject(new Error('Cancelled.'));
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(new Error('Cancelled.'));
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (value) => {
        signal.removeEventListener('abort', onAbort);
        resolve(value);
      },
      (error) => {
        signal.removeEventListener('abort', onAbort);
        reject(error);
      },
    );
  });
}

/**
 * Loads about nine days of hourly modelled US AQI and pollutants from Open-Meteo (six back, today, two ahead)
 * in the place's own timezone. Falls back to the last cached copy on failure; never invents data.
 * Callers asking for the same place within 60 s share one request.
 */
export async function loadAirHistory(
  location: AirLocation,
  deps: AirHistoryDependencies = {},
): Promise<AirHistoryResult> {
  const fetcher = deps.fetch ?? globalThis.fetch;
  const now = deps.now ?? (() => new Date());
  if (!deps.force) {
    const fresh = readFreshAirHistory(location, deps);
    if (fresh) {
      if (fresh.current && !deps.fetch && deps.storage === undefined)
        seedLiveAir(fresh.current, now().getTime());
      return { status: 'available', history: fresh };
    }
  }
  try {
    if (!fetcher)
      throw new Error('Air history is unavailable in this environment.');
    const dedupe =
      deps.requests !== undefined
        ? deps.requests
        : deps.fetch
          ? null
          : sharedRequests;
    const load = async () => {
      const raw = await fetchRaw(location, fetcher, now);
      writeCache(location, raw, deps);
      if (raw.current) {
        cacheAir(raw.current, deps);
        if (!deps.fetch && deps.storage === undefined) {
          seedLiveAir(raw.current, now().getTime());
        }
      }
      return raw;
    };
    const key = `${location.latitude.toFixed(2)},${location.longitude.toFixed(2)}`;
    const pending = dedupe ? dedupe.run(key, load, now().getTime()) : load();
    const raw = await raceSignal(pending, deps.signal);
    return {
      status: 'available',
      history: buildHistory(raw.hourly, location, raw.fetchedAt, 'live', {
        timeZone: raw.timeZone,
        utcOffsetSeconds: raw.utcOffsetSeconds,
        current: raw.current ? { ...raw.current, location } : raw.current,
        now: now(),
      }),
    };
  } catch (error) {
    if (deps.signal?.aborted) return { status: 'error', message: 'Cancelled.' };
    const cached = readCache(location, deps, now());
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
