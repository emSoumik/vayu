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
const CURRENT_FIELDS = [
  'pm10',
  'pm2_5',
  'carbon_monoxide',
  'nitrogen_dioxide',
  'sulphur_dioxide',
  'ozone',
  'us_aqi',
  'european_aqi',
].join(',');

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

export function normaliseOpenMeteoAir(
  payload: OpenMeteoResponse,
  location: AirLocation = BENGALURU_LOCATION,
  fetchedAt = new Date().toISOString(),
): AirQualityReading | null {
  const current = payload.current;
  if (!current) return null;

  const hasMeasurement = [
    current.us_aqi,
    current.european_aqi,
    current.pm2_5,
    current.pm10,
    current.carbon_monoxide,
    current.nitrogen_dioxide,
    current.sulphur_dioxide,
    current.ozone,
  ].some((value) => nullableNumber(value) != null);

  if (!hasMeasurement) return null;

  return {
    location,
    fetchedAt,
    modelledAt: isoTimestamp(current.time),
    source: 'live',
    dataKind: 'modelled',
    isStale: false,
    usAqi: rounded(current.us_aqi),
    europeanAqi: rounded(current.european_aqi),
    pollutants: {
      pm2_5: rounded(current.pm2_5),
      pm10: rounded(current.pm10),
      carbonMonoxide: rounded(current.carbon_monoxide),
      nitrogenDioxide: rounded(current.nitrogen_dioxide),
      sulphurDioxide: rounded(current.sulphur_dioxide),
      ozone: rounded(current.ozone),
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function readCachedAir(
  location: AirLocation = BENGALURU_LOCATION,
  dependencies: AirQualityDependencies = {},
): AirQualityReading | null {
  try {
    const raw = storageFor(dependencies)?.getItem(cacheKey(location));
    if (!raw) return null;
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
    const hasMeasurement = [
      usAqi,
      europeanAqi,
      pollutants.pm2_5,
      pollutants.pm10,
      pollutants.carbonMonoxide,
      pollutants.nitrogenDioxide,
      pollutants.sulphurDioxide,
      pollutants.ozone,
    ].some((value) => value != null);
    if (!hasMeasurement) return null;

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
  } catch {
    return null;
  }
}

export function cacheAir(
  reading: AirQualityReading,
  dependencies: AirQualityDependencies = {},
): void {
  if (reading.source === 'demo') return;
  try {
    storageFor(dependencies)?.setItem(
      cacheKey(reading.location),
      JSON.stringify(reading),
    );
  } catch {
    // Private browsing or quota errors must not discard a valid network result.
  }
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
  dependencies: AirQualityDependencies = {},
): Promise<AirQualityResult> {
  const fetcher = dependencies.fetch ?? globalThis.fetch;
  const now = dependencies.now ?? (() => new Date());
  const deadline = deadlineFor(dependencies.signal, AIR_QUALITY_TIMEOUT_MS);

  try {
    if (!fetcher) {
      throw new Error('Air data is unavailable in this environment.');
    }
    const url = new URL(
      'https://air-quality-api.open-meteo.com/v1/air-quality',
    );
    url.searchParams.set('latitude', String(location.latitude));
    url.searchParams.set('longitude', String(location.longitude));
    url.searchParams.set('current', CURRENT_FIELDS);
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
    return { reading, status: 'Live air data' };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Air data could not be refreshed.';
    const cached = readCachedAir(location, dependencies);
    if (cached) {
      return { reading: cached, status: 'Last known air data', error: message };
    }

    return {
      reading: createDemoAir(location, now().toISOString()),
      status: 'Demo air data',
      error: message,
    };
  } finally {
    deadline.dispose();
  }
}
