import { wallClockToEpoch } from './time';
import { seedPlaceAqi } from '../geo/placeAqi';
import { createParsedStorageCache } from '../storage';

export const BENGALURU_LOCATION = {
  id: 'bengaluru',
  name: 'Bengaluru',
  latitude: 12.9716,
  longitude: 77.5946,
} as const;

export interface AirLocation {
  id?: string;
  name?: string;
  latitude: number;
  longitude: number;
  /** IANA zone of the place when known (e.g. "America/Los_Angeles"). The history response also reports it. */
  timeZone?: string;
}

export interface AirPollutants {
  pm2_5: number | null;
  pm10: number | null;
  carbonMonoxide: number | null;
  nitrogenDioxide: number | null;
  sulphurDioxide: number | null;
  ozone: number | null;
}

export type AirDataSource = 'live' | 'cached' | 'demo';
export type AirDataKind = 'modelled' | 'demo';

export interface AirQualityReading {
  location: AirLocation;
  /** When this response was received by this device. */
  fetchedAt: string;
  /** Provider validity time. Missing data remains unknown; it is never inferred from fetchedAt. */
  modelledAt?: string | null;
  source: AirDataSource;
  dataKind?: AirDataKind;
  isStale: boolean;
  usAqi: number | null;
  europeanAqi: number | null;
  pollutants: AirPollutants;
}

export interface AirQualityResult {
  reading: AirQualityReading;
  /** Legacy display-safe state labels retained for existing consumers. */
  status: 'Live air data' | 'Last known air data' | 'Demo air data';
  error?: string;
}

interface OpenMeteoCurrent {
  time?: string | null;
  us_aqi?: number | null;
  european_aqi?: number | null;
  pm2_5?: number | null;
  pm10?: number | null;
  carbon_monoxide?: number | null;
  nitrogen_dioxide?: number | null;
  sulphur_dioxide?: number | null;
  ozone?: number | null;
}

interface OpenMeteoResponse {
  current?: OpenMeteoCurrent;
}

export interface AirQualityDependencies {
  fetch?: typeof fetch;
  now?: () => Date;
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null;
  /** Cancels an in-flight refresh when its caller no longer needs it. */
  signal?: AbortSignal;
}

const CACHE_PREFIX = 'vayu.air.last-known.';
const AIR_QUALITY_TIMEOUT_MS = 8_000;
const MEMORY_CACHE_TTL_MS = 60_000;
export const CURRENT_AIR_FIELDS = [
  'pm10',
  'pm2_5',
  'carbon_monoxide',
  'nitrogen_dioxide',
  'sulphur_dioxide',
  'ozone',
  'us_aqi',
  'european_aqi',
].join(',');

const MAX_LIVE_AIR_CACHE = 64;
const inFlightAir = new Map<string, Promise<AirQualityResult>>();
const liveAirCache = new Map<
  string,
  { reading: AirQualityReading; settledAt: number }
>();
const parsedStorageAir = createParsedStorageCache<AirQualityReading>();

const airCoordKey = (location: AirLocation): string =>
  `${location.latitude.toFixed(2)},${location.longitude.toFixed(2)}`;

/** Seeds the shared in-memory live cache from a combined Open-Meteo response (avoids a 2nd request). */
export function seedLiveAir(
  reading: AirQualityReading,
  nowMs = Date.now(),
): void {
  if (reading.source === 'demo') return;
  const key = airCoordKey(reading.location);
  if (liveAirCache.has(key)) liveAirCache.delete(key);
  else if (liveAirCache.size >= MAX_LIVE_AIR_CACHE) {
    const oldest = liveAirCache.keys().next().value;
    if (oldest !== undefined) liveAirCache.delete(oldest);
  }
  liveAirCache.set(key, { reading, settledAt: nowMs });
  if (reading.usAqi != null)
    seedPlaceAqi(reading.location, reading.usAqi, nowMs);
}

/** Returns a fresh (<60 s) in-memory live reading for these coordinates, or null. */
export function peekLiveAir(
  location: AirLocation,
  nowMs = Date.now(),
): AirQualityReading | null {
  const key = airCoordKey(location);
  const hit = liveAirCache.get(key);
  if (!hit) return null;
  if (nowMs - hit.settledAt >= MEMORY_CACHE_TTL_MS) {
    liveAirCache.delete(key);
    return null;
  }
  return { ...hit.reading, location };
}

const airCacheResetHooks = new Set<() => void>();
export function registerAirCacheResetHook(fn: () => void): () => void {
  airCacheResetHooks.add(fn);
  return () => airCacheResetHooks.delete(fn);
}

/** Clears in-memory live/parsed air caches (used by explicit refresh or tests). */
export function clearAirQualityCache(location?: AirLocation): void {
  if (location) {
    liveAirCache.delete(airCoordKey(location));
    inFlightAir.delete(airCoordKey(location));
    return;
  }
  liveAirCache.clear();
  inFlightAir.clear();
  parsedStorageAir.clear();
  airCacheResetHooks.forEach((fn) => fn());
}

interface Deadline {
  signal: AbortSignal;
  aborted: Promise<never>;
  dispose: () => void;
}

function deadlineFor(
  callerSignal: AbortSignal | undefined,
  timeoutMs: number,
): Deadline {
  const controller = new AbortController();
  const abortFromCaller = () => controller.abort(callerSignal?.reason);
  if (callerSignal?.aborted) abortFromCaller();
  else callerSignal?.addEventListener('abort', abortFromCaller, { once: true });

  const timeout = setTimeout(
    () => controller.abort(new Error('Air data request timed out.')),
    timeoutMs,
  );

  let rejectWithReason: (() => void) | undefined;
  const aborted = new Promise<never>((_, reject) => {
    rejectWithReason = () =>
      reject(
        controller.signal.reason instanceof Error
          ? controller.signal.reason
          : new Error('Air data request was cancelled.'),
      );
    if (controller.signal.aborted) rejectWithReason();
    else
      controller.signal.addEventListener('abort', rejectWithReason, {
        once: true,
      });
  });

  return {
    signal: controller.signal,
    aborted,
    dispose: () => {
      clearTimeout(timeout);
      callerSignal?.removeEventListener('abort', abortFromCaller);
      if (rejectWithReason) {
        controller.signal.removeEventListener('abort', rejectWithReason);
      }
    },
  };
}

function nullableNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? value
    : null;
}

function rounded(value: unknown): number | null {
  const numeric = nullableNumber(value);
  return numeric == null ? null : Math.round(numeric);
}

function isoTimestamp(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  // Open-Meteo's explicitly requested GMT timestamps omit a zone. Treat any
  // such legacy/provider value as UTC rather than as the device local time.
  const zoned = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value) ? value : `${value}Z`;
  const date = new Date(zoned);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function cacheKey(location: AirLocation): string {
  return `${CACHE_PREFIX}${location.id ?? `${location.latitude.toFixed(3)},${location.longitude.toFixed(3)}`}`;
}

function storageFor(
  dependencies: AirQualityDependencies,
): Pick<Storage, 'getItem' | 'setItem'> | null {
  if (dependencies.storage !== undefined) return dependencies.storage;
  return typeof window === 'undefined' ? null : window.localStorage;
}

function hasAnyMeasurement(
  usAqi: number | null,
  europeanAqi: number | null,
  pollutants: AirPollutants,
): boolean {
  return (
    usAqi != null ||
    europeanAqi != null ||
    pollutants.pm2_5 != null ||
    pollutants.pm10 != null ||
    pollutants.carbonMonoxide != null ||
    pollutants.nitrogenDioxide != null ||
    pollutants.sulphurDioxide != null ||
    pollutants.ozone != null
  );
}

export function normaliseOpenMeteoAir(
  payload: OpenMeteoResponse,
  location: AirLocation = BENGALURU_LOCATION,
  fetchedAt = new Date().toISOString(),
  zoneMeta?: { timeZone?: string; utcOffsetSeconds?: number | null },
): AirQualityReading | null {
  const current = payload.current;
  if (!current) return null;

  const usAqi = rounded(current.us_aqi);
  const europeanAqi = rounded(current.european_aqi);
  const pollutants: AirPollutants = {
    pm2_5: rounded(current.pm2_5),
    pm10: rounded(current.pm10),
    carbonMonoxide: rounded(current.carbon_monoxide),
    nitrogenDioxide: rounded(current.nitrogen_dioxide),
    sulphurDioxide: rounded(current.sulphur_dioxide),
    ozone: rounded(current.ozone),
  };
  if (!hasAnyMeasurement(usAqi, europeanAqi, pollutants)) return null;

  let modelledAt: string | null = null;
  if (zoneMeta && typeof current.time === 'string' && current.time.trim()) {
    const epoch = wallClockToEpoch(
      current.time,
      zoneMeta.timeZone,
      zoneMeta.utcOffsetSeconds,
    );
    modelledAt =
      epoch != null
        ? new Date(epoch).toISOString()
        : isoTimestamp(current.time);
  } else {
    modelledAt = isoTimestamp(current.time);
  }

  return {
    location,
    fetchedAt,
    modelledAt,
    source: 'live',
    dataKind: 'modelled',
    isStale: false,
    usAqi,
    europeanAqi,
    pollutants,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseCachedAirJson(
  raw: string,
  location: AirLocation,
): AirQualityReading | null {
  const parsed: unknown = JSON.parse(raw);
  if (
    !isRecord(parsed) ||
    parsed.source === 'demo' ||
    !isRecord(parsed.pollutants)
  ) {
    return null;
  }
  const fetchedAt = isoTimestamp(parsed.fetchedAt);
  if (!fetchedAt) return null;
  const pollutants: AirPollutants = {
    pm2_5: rounded(parsed.pollutants.pm2_5),
    pm10: rounded(parsed.pollutants.pm10),
    carbonMonoxide: rounded(parsed.pollutants.carbonMonoxide),
    nitrogenDioxide: rounded(parsed.pollutants.nitrogenDioxide),
    sulphurDioxide: rounded(parsed.pollutants.sulphurDioxide),
    ozone: rounded(parsed.pollutants.ozone),
  };
  const usAqi = rounded(parsed.usAqi);
  const europeanAqi = rounded(parsed.europeanAqi);
  if (!hasAnyMeasurement(usAqi, europeanAqi, pollutants)) return null;
  return {
    location,
    fetchedAt,
    modelledAt: isoTimestamp(parsed.modelledAt),
    source: 'cached',
    dataKind: 'modelled',
    isStale: true,
    usAqi,
    europeanAqi,
    pollutants,
  };
}

export function readCachedAir(
  location: AirLocation = BENGALURU_LOCATION,
  dependencies: AirQualityDependencies = {},
): AirQualityReading | null {
  const cached = parsedStorageAir.read(
    cacheKey(location),
    storageFor(dependencies),
    dependencies.storage === undefined,
    (raw) => parseCachedAirJson(raw, location),
  );
  return cached
    ? { ...cached, location, source: 'cached', isStale: true }
    : null;
}

export function cacheAir(
  reading: AirQualityReading,
  dependencies: AirQualityDependencies = {},
): void {
  if (reading.source === 'demo') return;
  parsedStorageAir.write(
    cacheKey(reading.location),
    reading,
    storageFor(dependencies),
    dependencies.storage === undefined,
  );
}

export function createDemoAir(
  location: AirLocation = BENGALURU_LOCATION,
  fetchedAt = new Date().toISOString(),
): AirQualityReading {
  return {
    location,
    fetchedAt,
    modelledAt: null,
    source: 'demo',
    dataKind: 'demo',
    isStale: true,
    usAqi: 76,
    europeanAqi: 43,
    pollutants: {
      pm2_5: 24,
      pm10: 46,
      carbonMonoxide: 310,
      nitrogenDioxide: 18,
      sulphurDioxide: 4,
      ozone: 52,
    },
  };
}

export async function loadAirQuality(
  location: AirLocation = BENGALURU_LOCATION,
  dependencies: AirQualityDependencies & { bypassCache?: boolean } = {},
): Promise<AirQualityResult> {
  const fetcher = dependencies.fetch ?? globalThis.fetch;
  const now = dependencies.now ?? (() => new Date());
  const useSharedCache =
    !dependencies.fetch &&
    dependencies.storage === undefined &&
    !dependencies.bypassCache;
  const key = airCoordKey(location);

  if (useSharedCache) {
    const fresh = peekLiveAir(location, now().getTime());
    if (fresh) return { reading: fresh, status: 'Live air data' };
    const existing = inFlightAir.get(key);
    if (existing) {
      const shared = await raceSignal(existing, dependencies.signal).catch(
        () => null,
      );
      if (!shared) {
        const cached = readCachedAir(location, dependencies);
        if (cached)
          return {
            reading: cached,
            status: 'Last known air data',
            error: 'Cancelled.',
          };
        return {
          reading: createDemoAir(location, now().toISOString()),
          status: 'Demo air data',
          error: 'Cancelled.',
        };
      }
      return {
        ...shared,
        reading: { ...shared.reading, location },
      };
    }
  }

  const run = async (
    signal: AbortSignal | undefined,
  ): Promise<AirQualityResult> => {
    const deadline = deadlineFor(signal, AIR_QUALITY_TIMEOUT_MS);
    try {
      if (!fetcher) {
        throw new Error('Air data is unavailable in this environment.');
      }
      const url = new URL(
        'https://air-quality-api.open-meteo.com/v1/air-quality',
      );
      url.searchParams.set('latitude', String(location.latitude));
      url.searchParams.set('longitude', String(location.longitude));
      url.searchParams.set('current', CURRENT_AIR_FIELDS);
      url.searchParams.set('timezone', 'GMT');

      const response = await Promise.race([
        fetcher(url, { signal: deadline.signal }),
        deadline.aborted,
      ]);
      if (!response.ok) {
        throw new Error(`Air data request failed (${response.status}).`);
      }
      const reading = normaliseOpenMeteoAir(
        (await Promise.race([
          response.json(),
          deadline.aborted,
        ])) as OpenMeteoResponse,
        location,
        now().toISOString(),
      );
      if (!reading) {
        throw new Error(
          'Air data response did not include current measurements.',
        );
      }

      cacheAir(reading, dependencies);
      if (useSharedCache || dependencies.bypassCache) {
        seedLiveAir(reading, now().getTime());
      }
      return { reading, status: 'Live air data' };
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Air data could not be refreshed.';
      const cached = readCachedAir(location, dependencies);
      if (cached) {
        return {
          reading: cached,
          status: 'Last known air data',
          error: message,
        };
      }

      return {
        reading: createDemoAir(location, now().toISOString()),
        status: 'Demo air data',
        error: message,
      };
    } finally {
      deadline.dispose();
    }
  };

  if (!useSharedCache) return run(dependencies.signal);

  const pending = run(undefined).finally(() => {
    if (inFlightAir.get(key) === pending) inFlightAir.delete(key);
  });
  inFlightAir.set(key, pending);
  return raceSignal(pending, dependencies.signal).catch(() => {
    const cached = readCachedAir(location, dependencies);
    if (cached)
      return {
        reading: cached,
        status: 'Last known air data',
        error: 'Cancelled.',
      };
    return {
      reading: createDemoAir(location, now().toISOString()),
      status: 'Demo air data',
      error: 'Cancelled.',
    };
  });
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
