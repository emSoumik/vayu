import type { RouteAirContext, RouteCoordinate } from '../app/lib/routes';
import {
  TtlCache,
  fetchJsonWithTimeout,
  isFiniteNumber,
  nonEmptyString,
  nonNegativeRounded,
  raceAbortSignal,
} from './http';
import { sharedGet, sharedPut } from './sharedCache';

interface OpenMeteoCurrent {
  pm2_5?: unknown;
  pm10?: unknown;
  nitrogen_dioxide?: unknown;
  ozone?: unknown;
  uv_index?: unknown;
  time?: unknown;
}

interface OpenMeteoResponse {
  current?: OpenMeteoCurrent;
}

export interface OpenMeteoCell {
  pm25: number;
  timestamp: string;
  context: RouteAirContext;
}

interface GridKey {
  key: string;
  latitude: number;
  longitude: number;
}

const OPEN_METEO_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';
// Open-Meteo CAMS Global grid is ~40 km (~0.36°); 0.08° (~8.8 km) keeps full precision while deduplicating corridor lookups.
const OPEN_METEO_GRID_DEG = 0.08;

const openMeteoCache = new TtlCache<OpenMeteoCell>(10 * 60 * 1000, 300);
const SHARED_SECONDS = 30 * 60;
/** The free plan allows 50 subrequests, and each cached cell costs up to two. Longer trips go straight to one batched call. */
const SHARED_MAX_CELLS = 10;
const inFlightOpenMeteo = new Map<string, Promise<OpenMeteoCell | null>>();

export function clearOpenMeteoGridCache(): void {
  openMeteoCache.clear();
  inFlightOpenMeteo.clear();
}

function quantizeOpenMeteo(point: RouteCoordinate): GridKey {
  const latitude = Number(
    (Math.round(point[1] / OPEN_METEO_GRID_DEG) * OPEN_METEO_GRID_DEG).toFixed(
      4,
    ),
  );
  const longitude = Number(
    (Math.round(point[0] / OPEN_METEO_GRID_DEG) * OPEN_METEO_GRID_DEG).toFixed(
      4,
    ),
  );
  return { key: `${latitude},${longitude}`, latitude, longitude };
}

function parseOpenMeteoCell(
  item: OpenMeteoResponse | undefined,
): OpenMeteoCell | null {
  const current = item?.current;
  if (!current) return null;
  let timestamp = Number.NaN;
  if (nonEmptyString(current.time)) {
    // Open-Meteo omits 'Z' even when timezone=UTC; treat bare timestamps as UTC.
    const zoned = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(current.time)
      ? current.time
      : `${current.time}Z`;
    timestamp = Date.parse(zoned);
  }
  if (
    !isFiniteNumber(current.pm2_5) ||
    current.pm2_5 < 0 ||
    !Number.isFinite(timestamp)
  ) {
    return null;
  }
  return {
    pm25: current.pm2_5,
    timestamp: new Date(timestamp).toISOString(),
    context: {
      pm10: nonNegativeRounded(current.pm10),
      no2: nonNegativeRounded(current.nitrogen_dioxide),
      ozone: nonNegativeRounded(current.ozone),
      uvIndex: nonNegativeRounded(current.uv_index),
    },
  };
}

async function fetchOpenMeteoCells(
  cells: readonly GridKey[],
  signal: AbortSignal,
): Promise<Map<string, OpenMeteoCell | null>> {
  const results = new Map<string, OpenMeteoCell | null>();
  const pending: Array<{
    key: string;
    promise: Promise<OpenMeteoCell | null>;
  }> = [];
  const missing: GridKey[] = [];
  const now = Date.now();

  for (const cell of cells) {
    if (results.has(cell.key)) continue;
    const cached = openMeteoCache.get(cell.key, now);
    if (cached) {
      results.set(cell.key, cached);
      continue;
    }
    const existing = inFlightOpenMeteo.get(cell.key);
    if (existing) {
      pending.push({ key: cell.key, promise: existing });
      results.set(cell.key, null);
      continue;
    }
    missing.push(cell);
    results.set(cell.key, null);
  }

  // Cells another request in this data centre already fetched cost no upstream call.
  const useShared = missing.length <= SHARED_MAX_CELLS;
  if (missing.length > 0 && useShared) {
    const shared = await Promise.all(
      missing.map(async (cell) => {
        try {
          const text = await sharedGet('meteo', cell.key);
          return text ? (JSON.parse(text) as OpenMeteoCell) : null;
        } catch {
          return null;
        }
      }),
    );
    for (let i = missing.length - 1; i >= 0; i -= 1) {
      const hit = shared[i];
      if (!hit || !isFiniteNumber(hit.pm25)) continue;
      openMeteoCache.set(missing[i].key, hit, now);
      results.set(missing[i].key, hit);
      missing.splice(i, 1);
    }
  }

  if (missing.length > 0) {
    const url = new URL(OPEN_METEO_URL);
    url.searchParams.set('latitude', missing.map((c) => c.latitude).join(','));
    url.searchParams.set(
      'longitude',
      missing.map((c) => c.longitude).join(','),
    );
    url.searchParams.set(
      'current',
      'pm2_5,pm10,nitrogen_dioxide,ozone,uv_index',
    );
    url.searchParams.set('timezone', 'UTC');

    const batchPromise = (async () => {
      try {
        // Shared across concurrent callers: never bind the upstream request to one caller's abort signal.
        const { response, payload } = await fetchJsonWithTimeout<unknown>(url, {
          headers: { accept: 'application/json' },
        });
        if (!response.ok || payload === null) return missing.map(() => null);
        const values = Array.isArray(payload) ? payload : [payload];
        const parsed = missing.map((_, index) =>
          parseOpenMeteoCell(values[index] as OpenMeteoResponse | undefined),
        );
        const writeTime = Date.now();
        missing.forEach((cell, index) => {
          const val = parsed[index];
          if (val) {
            openMeteoCache.set(cell.key, val, writeTime);
            if (useShared)
              void sharedPut(
                'meteo',
                cell.key,
                JSON.stringify(val),
                SHARED_SECONDS,
              );
          }
        });
        return parsed;
      } catch {
        return missing.map(() => null);
      }
    })();

    missing.forEach((cell, index) => {
      const cellPromise = batchPromise
        .then((arr) => arr[index] ?? null)
        .finally(() => {
          if (inFlightOpenMeteo.get(cell.key) === cellPromise) {
            inFlightOpenMeteo.delete(cell.key);
          }
        });
      inFlightOpenMeteo.set(cell.key, cellPromise);
      pending.push({ key: cell.key, promise: cellPromise });
    });
  }

  if (pending.length > 0) {
    const resolved = await raceAbortSignal(
      Promise.all(pending.map((item) => item.promise)),
      signal,
    );
    pending.forEach((item, index) => {
      results.set(item.key, resolved[index]);
    });
  }
  return results;
}

export async function prefetchOpenMeteoCells(
  points: readonly RouteCoordinate[],
  signal: AbortSignal,
): Promise<Map<string, OpenMeteoCell | null>> {
  const unique = new Map<string, GridKey>();
  for (const point of points) {
    const q = quantizeOpenMeteo(point);
    unique.set(q.key, q);
  }
  return fetchOpenMeteoCells([...unique.values()], signal);
}

export async function loadModelledCells(
  points: readonly RouteCoordinate[],
  signal: AbortSignal,
  attempted?: ReadonlyMap<string, OpenMeteoCell | null>,
): Promise<Array<OpenMeteoCell | null>> {
  if (points.length === 0) return [];
  const quantized = points.map(quantizeOpenMeteo);
  const missing = new Map<string, GridKey>();
  for (const q of quantized) {
    if (!attempted?.has(q.key)) missing.set(q.key, q);
  }
  const fetched =
    missing.size > 0
      ? await fetchOpenMeteoCells([...missing.values()], signal)
      : new Map<string, OpenMeteoCell | null>();
  return quantized.map((q) =>
    attempted?.has(q.key)
      ? (attempted.get(q.key) ?? null)
      : (fetched.get(q.key) ?? null),
  );
}

export function mergeAirContext(
  cells: ReadonlyArray<OpenMeteoCell | null>,
): RouteAirContext | null {
  let pm10Sum = 0;
  let pm10Count = 0;
  let no2Sum = 0;
  let no2Count = 0;
  let o3Sum = 0;
  let o3Count = 0;
  let uvMax: number | null = null;
  for (const cell of cells) {
    if (!cell) continue;
    const ctx = cell.context;
    if (ctx.pm10 !== null) {
      pm10Sum += ctx.pm10;
      pm10Count += 1;
    }
    if (ctx.no2 !== null) {
      no2Sum += ctx.no2;
      no2Count += 1;
    }
    if (ctx.ozone !== null) {
      o3Sum += ctx.ozone;
      o3Count += 1;
    }
    if (ctx.uvIndex !== null) {
      uvMax = uvMax === null ? ctx.uvIndex : Math.max(uvMax, ctx.uvIndex);
    }
  }
  if (pm10Count === 0 && no2Count === 0 && o3Count === 0 && uvMax === null) {
    return null;
  }
  const avg = (sum: number, count: number) =>
    count > 0 ? Math.round((sum / count) * 10) / 10 : null;
  return {
    pm10: avg(pm10Sum, pm10Count),
    no2: avg(no2Sum, no2Count),
    ozone: avg(o3Sum, o3Count),
    uvIndex: uvMax,
  };
}
