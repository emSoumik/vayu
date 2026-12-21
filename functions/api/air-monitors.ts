/** Cloudflare Pages Function: keeps the OGD API credential off the client. */
import {
  TtlCache,
  haversineKm,
  isValidLatLng,
  jsonResponse,
  raceAbortSignal,
  withTimeout,
} from '../../src/server/http';

export interface Env {
  DATA_GOV_IN_API_KEY?: string;
}

interface PagesContext {
  request: Request;
  env: Env;
}

interface OgdResponse {
  records?: unknown;
}

interface OgdRecord {
  station?: unknown;
  station_name?: unknown;
  latitude?: unknown;
  longitude?: unknown;
  pollutant_id?: unknown;
  avg_value?: unknown;
  // Older resource snapshots used this name; retain it only as a compatibility fallback.
  pollutant_avg?: unknown;
  last_update?: unknown;
  last_updated?: unknown;
  timestamp?: unknown;
}

export interface NormalisedMonitor {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  provider: 'CPCB via data.gov.in';
  pollutants: Record<string, { concentration: number; unit: string }>;
  measuredAt: string | null;
  fetchedAt: string;
  stale: boolean;
  dataKind: 'observed';
}

interface MonitorSnapshot {
  stations: NormalisedMonitor[];
  fetchedAt: string;
}

type MonitorFetchResult =
  | { kind: 'ok'; snapshot: MonitorSnapshot }
  | { kind: 'unauthorized'; status?: number }
  | { kind: 'unavailable' }
  | { kind: 'unreachable' };

const RESOURCE_ID = '3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69';
const OGD_URL = `https://api.data.gov.in/resource/${RESOURCE_ID}`;
const CACHE_CONTROL =
  'public, max-age=300, s-maxage=300, stale-while-revalidate=600';
const MAX_RADIUS_KM = 100;
const UPSTREAM_TIMEOUT_MS = 8_000;
const MONITOR_CACHE_TTL_MS = 5 * 60 * 1000;
const AUTH_COOLDOWN_MS = 5 * 60 * 1000;

const monitorCache = new TtlCache<MonitorSnapshot>(MONITOR_CACHE_TTL_MS, 16);
const authCooldownUntil = new Map<string, number>();
const inFlightMonitors = new Map<string, Promise<MonitorFetchResult>>();

/** Clear in-memory CPCB monitor caches (useful for test resets). */
export function clearMonitorCache(): void {
  monitorCache.clear();
  authCooldownUntil.clear();
  inFlightMonitors.clear();
}

const emptyMonitors = (): Response =>
  jsonResponse({ monitors: [], fetchedAt: new Date().toISOString() });

function numberFrom(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string' || value.trim() === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function stringFrom(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
}

function parseTimestamp(value: unknown): string | null {
  const raw = stringFrom(value);
  if (!raw) return null;

  // CPCB/OGD currently emits wall-clock timestamps in India Standard Time.
  const istMatch = /^(\d{2})-(\d{2})-(\d{4})[ T](\d{2}):(\d{2}):(\d{2})$/.exec(
    raw,
  );
  if (istMatch) {
    const [, dd, mm, yyyy, hh, min, sec] = istMatch;
    const day = Number(dd);
    const month = Number(mm);
    const year = Number(yyyy);
    const hour = Number(hh);
    const minute = Number(min);
    const second = Number(sec);
    const utcWallClock = new Date(
      Date.UTC(year, month - 1, day, hour, minute, second),
    );
    if (
      utcWallClock.getUTCFullYear() !== year ||
      utcWallClock.getUTCMonth() !== month - 1 ||
      utcWallClock.getUTCDate() !== day ||
      utcWallClock.getUTCHours() !== hour ||
      utcWallClock.getUTCMinutes() !== minute ||
      utcWallClock.getUTCSeconds() !== second
    ) {
      return null;
    }
    return new Date(
      utcWallClock.getTime() - 5.5 * 60 * 60 * 1000,
    ).toISOString();
  }

  const timestamp = Date.parse(raw);
  return Number.isNaN(timestamp) ? null : new Date(timestamp).toISOString();
}

const POLLUTANT_ALIASES: Record<string, string> = {
  'PM2.5': 'PM2.5',
  PM25: 'PM2.5',
  'PM_2.5': 'PM2.5',
  PM10: 'PM10',
  NO2: 'NO2',
  SO2: 'SO2',
  CO: 'CO',
  O3: 'O3',
  OZONE: 'O3',
  NH3: 'NH3',
  PB: 'Pb',
};

function pollutantId(value: unknown): string | null {
  const source = stringFrom(value)?.toUpperCase().replace(/\s+/g, '');
  return source ? (POLLUTANT_ALIASES[source] ?? null) : null;
}

const unitFor = (pollutant: string): string =>
  pollutant === 'CO' ? 'mg/m³' : 'µg/m³';

const STALE_MS = 90 * 60 * 1000;
const isStaleMs = (measuredAtMs: number | null, nowMs: number): boolean =>
  measuredAtMs === null || nowMs - measuredAtMs > STALE_MS;

const isStale = (measuredAt: string | null, nowMs = Date.now()): boolean =>
  !measuredAt || isStaleMs(Date.parse(measuredAt), nowMs);

function monitorId(name: string, latitude: number, longitude: number): string {
  return `${name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')}-${latitude.toFixed(5)}-${longitude.toFixed(5)}`;
}

function filterStationsWithinRadius(
  stations: readonly NormalisedMonitor[],
  latitude: number,
  longitude: number,
  radiusKm: number,
): NormalisedMonitor[] {
  const latDelta = radiusKm / 111.0;
  const cosLat = Math.max(0.01, Math.cos((latitude * Math.PI) / 180));
  const lngDelta = radiusKm / (111.32 * cosLat);
  const nowMs = Date.now();
  const out: NormalisedMonitor[] = [];
  for (const station of stations) {
    if (
      Math.abs(station.latitude - latitude) > latDelta ||
      Math.abs(station.longitude - longitude) > lngDelta
    ) {
      continue;
    }
    if (
      haversineKm(latitude, longitude, station.latitude, station.longitude) <=
      radiusKm
    ) {
      // Re-evaluate freshness against current time so cached entries never mask staleness.
      const stale = isStale(station.measuredAt, nowMs);
      out.push(stale === station.stale ? station : { ...station, stale });
    }
  }
  return out;
}

function normaliseAllMonitors(
  records: unknown,
  fetchedAt: string,
): NormalisedMonitor[] {
  if (!Array.isArray(records)) return [];

  const nowMs = Date.now();
  const bySpot = new Map<
    string,
    {
      monitor: NormalisedMonitor;
      measuredAtMs: number | null;
      unknown: boolean;
    }
  >();
  for (const candidate of records) {
    if (!candidate || typeof candidate !== 'object') continue;
    const record = candidate as OgdRecord;
    const name = stringFrom(record.station) ?? stringFrom(record.station_name);
    const lat = numberFrom(record.latitude);
    const lng = numberFrom(record.longitude);
    const pollutant = pollutantId(record.pollutant_id);
    // The dataset's average is the only value treated as the station observation.
    const concentration = numberFrom(record.avg_value ?? record.pollutant_avg);
    if (
      !name ||
      lat === null ||
      lng === null ||
      !isValidLatLng(lat, lng) ||
      !pollutant ||
      concentration === null
    ) {
      continue;
    }

    const spotKey = `${name}\0${lat.toFixed(5)}\0${lng.toFixed(5)}`;
    const measuredAt = parseTimestamp(
      record.last_update ?? record.last_updated ?? record.timestamp,
    );
    const measuredAtMs = measuredAt ? Date.parse(measuredAt) : null;
    const existing = bySpot.get(spotKey);
    if (existing) {
      existing.monitor.pollutants[pollutant] = {
        concentration,
        unit: unitFor(pollutant),
      };
      // Station freshness is bounded by its oldest (or unknown) pollutant observation.
      if (!measuredAt || measuredAtMs === null) {
        existing.unknown = true;
        existing.measuredAtMs = null;
        existing.monitor.measuredAt = null;
        existing.monitor.stale = true;
      } else if (
        !existing.unknown &&
        (existing.measuredAtMs === null || measuredAtMs < existing.measuredAtMs)
      ) {
        existing.measuredAtMs = measuredAtMs;
        existing.monitor.measuredAt = measuredAt;
        existing.monitor.stale = isStaleMs(measuredAtMs, nowMs);
      }
      continue;
    }

    const id = monitorId(name, lat, lng);
    bySpot.set(spotKey, {
      unknown: !measuredAt,
      measuredAtMs,
      monitor: {
        id,
        name,
        latitude: lat,
        longitude: lng,
        provider: 'CPCB via data.gov.in',
        pollutants: {
          [pollutant]: { concentration, unit: unitFor(pollutant) },
        },
        measuredAt,
        fetchedAt,
        stale: isStaleMs(measuredAtMs, nowMs),
        dataKind: 'observed',
      },
    });
  }

  return [...bySpot.values()].map((entry) => entry.monitor);
}

/** Shared OGD snapshot loader with 5-min cache, auth cooldown, and in-flight deduplication. */
async function loadMonitorSnapshot(
  apiKey: string,
  signal: AbortSignal | undefined,
  fetcher: typeof fetch = fetch,
): Promise<MonitorFetchResult> {
  const now = Date.now();
  const blockedUntil = authCooldownUntil.get(apiKey);
  if (blockedUntil !== undefined && now < blockedUntil) {
    return { kind: 'unauthorized' };
  }
  const cached = monitorCache.get(apiKey, now);
  if (cached) return { kind: 'ok', snapshot: cached };

  const existing = inFlightMonitors.get(apiKey);
  if (existing) {
    return raceAbortSignal(existing, signal).catch(() => ({
      kind: 'unreachable',
    }));
  }

  const upstreamUrl = new URL(OGD_URL);
  upstreamUrl.searchParams.set('api-key', apiKey);
  upstreamUrl.searchParams.set('format', 'json');
  upstreamUrl.searchParams.set('limit', '10000');

  const work = (async (): Promise<MonitorFetchResult> => {
    try {
      return await withTimeout(
        async (timeoutSignal) => {
          const upstream = await fetcher(upstreamUrl, {
            headers: { accept: 'application/json' },
            signal: timeoutSignal,
          });
          if (upstream.status === 401 || upstream.status === 403) {
            authCooldownUntil.set(apiKey, Date.now() + AUTH_COOLDOWN_MS);
            return { kind: 'unauthorized' as const, status: upstream.status };
          }
          if (!upstream.ok) return { kind: 'unavailable' as const };
          const payload = (await upstream.json()) as OgdResponse;
          const fetchedAt = new Date().toISOString();
          const snapshot: MonitorSnapshot = {
            stations: normaliseAllMonitors(payload.records, fetchedAt),
            fetchedAt,
          };
          monitorCache.set(apiKey, snapshot);
          return { kind: 'ok' as const, snapshot };
        },
        undefined,
        UPSTREAM_TIMEOUT_MS,
        'Official CPCB monitor request timed out.',
      );
    } catch {
      return { kind: 'unreachable' };
    } finally {
      inFlightMonitors.delete(apiKey);
    }
  })();

  inFlightMonitors.set(apiKey, work);
  return raceAbortSignal(work, signal).catch(() => ({ kind: 'unreachable' }));
}

export interface GetObservedAirMonitorsOptions {
  latitude: number;
  longitude: number;
  radiusKm?: number;
  apiKey?: string;
  signal?: AbortSignal;
  fetcher?: typeof fetch;
}

/** Direct in-process query for CPCB/OGD monitors, bypassing HTTP loopback. */
export async function getObservedAirMonitors({
  latitude,
  longitude,
  radiusKm = MAX_RADIUS_KM,
  apiKey,
  signal,
  fetcher = fetch,
}: GetObservedAirMonitorsOptions): Promise<NormalisedMonitor[]> {
  if (
    !apiKey ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    !isValidLatLng(latitude, longitude) ||
    !Number.isFinite(radiusKm) ||
    radiusKm <= 0 ||
    radiusKm > MAX_RADIUS_KM
  ) {
    return [];
  }

  const outcome = await loadMonitorSnapshot(apiKey, signal, fetcher);
  if (outcome.kind !== 'ok' || outcome.snapshot.stations.length === 0)
    return [];
  return filterStationsWithinRadius(
    outcome.snapshot.stations,
    latitude,
    longitude,
    radiusKm,
  );
}

function requestQuery(
  request: Request,
): { latitude: number; longitude: number; radiusKm: number } | null {
  const url = new URL(request.url);
  const latitude = numberFrom(url.searchParams.get('latitude'));
  const longitude = numberFrom(url.searchParams.get('longitude'));
  const radiusKm = numberFrom(url.searchParams.get('radiusKm'));
  if (
    latitude === null ||
    longitude === null ||
    !isValidLatLng(latitude, longitude) ||
    radiusKm === null ||
    radiusKm <= 0 ||
    radiusKm > MAX_RADIUS_KM
  ) {
    return null;
  }
  return { latitude, longitude, radiusKm };
}

export const onRequestGet = async ({
  request,
  env,
}: PagesContext): Promise<Response> => {
  const query = requestQuery(request);
  if (!query) {
    return jsonResponse(
      {
        error:
          'latitude, longitude, and radiusKm must be valid coordinates with a radius from 0 to 100 km.',
      },
      400,
    );
  }
  if (!env.DATA_GOV_IN_API_KEY) return emptyMonitors();

  const outcome = await loadMonitorSnapshot(
    env.DATA_GOV_IN_API_KEY,
    request.signal,
  );
  if (outcome.kind === 'unauthorized') {
    if (outcome.status) {
      console.warn(
        `data.gov.in rejected DATA_GOV_IN_API_KEY (${outcome.status}); returning no observed monitors.`,
      );
    }
    return emptyMonitors();
  }
  if (outcome.kind === 'unavailable') {
    return jsonResponse(
      { error: 'Official CPCB monitor data is temporarily unavailable.' },
      502,
    );
  }
  if (outcome.kind === 'unreachable') {
    return jsonResponse(
      { error: 'Official CPCB monitor data could not be reached.' },
      502,
    );
  }

  return jsonResponse(
    {
      monitors: filterStationsWithinRadius(
        outcome.snapshot.stations,
        query.latitude,
        query.longitude,
        query.radiusKm,
      ),
      fetchedAt: outcome.snapshot.fetchedAt,
    },
    200,
    CACHE_CONTROL,
  );
};
