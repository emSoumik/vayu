/** Cloudflare Pages Function: keeps the OGD API credential off the client. */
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
  country?: unknown;
  state?: unknown;
  city?: unknown;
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

interface NormalisedMonitor {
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

const RESOURCE_ID = '3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69';
const OGD_URL = `https://api.data.gov.in/resource/${RESOURCE_ID}`;
const CACHE_CONTROL =
  'public, max-age=300, s-maxage=300, stale-while-revalidate=600';
const MAX_RADIUS_KM = 100;
const UPSTREAM_TIMEOUT_MS = 8_000;

interface Deadline {
  signal: AbortSignal;
  aborted: Promise<never>;
  dispose: () => void;
}

/**
 * Makes the request lifecycle (including body decoding) bounded without
 * replacing a cancellation signal supplied by the Pages runtime.
 */
function deadlineFor(callerSignal: AbortSignal, timeoutMs: number): Deadline {
  const controller = new AbortController();
  const abortFromCaller = () => controller.abort(callerSignal.reason);
  if (callerSignal.aborted) abortFromCaller();
  else callerSignal.addEventListener('abort', abortFromCaller, { once: true });

  const timeout = setTimeout(
    () =>
      controller.abort(new Error('Official CPCB monitor request timed out.')),
    timeoutMs,
  );

  let rejectWithReason: (() => void) | undefined;
  const aborted = new Promise<never>((_, reject) => {
    rejectWithReason = () =>
      reject(
        controller.signal.reason instanceof Error
          ? controller.signal.reason
          : new Error('Official CPCB monitor request was cancelled.'),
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
      callerSignal.removeEventListener('abort', abortFromCaller);
      if (rejectWithReason) {
        controller.signal.removeEventListener('abort', rejectWithReason);
      }
    },
  };
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control':
        status >= 200 && status < 300 ? CACHE_CONTROL : 'no-store',
    },
  });
}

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
  const stringValue = stringFrom(value);
  if (!stringValue) return null;

  // CPCB/OGD currently emits wall-clock timestamps in India Standard Time.
  const istMatch = /^(\d{2})-(\d{2})-(\d{4})[ T](\d{2}):(\d{2}):(\d{2})$/.exec(
    stringValue,
  );
  if (istMatch) {
    const [
      ,
      dayString,
      monthString,
      yearString,
      hourString,
      minuteString,
      secondString,
    ] = istMatch;
    const day = Number(dayString);
    const month = Number(monthString);
    const year = Number(yearString);
    const hour = Number(hourString);
    const minute = Number(minuteString);
    const second = Number(secondString);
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
    )
      return null;
    return new Date(
      utcWallClock.getTime() - 5.5 * 60 * 60 * 1000,
    ).toISOString();
  }

  const timestamp = Date.parse(stringValue);
  return Number.isNaN(timestamp) ? null : new Date(timestamp).toISOString();
}

function pollutantId(value: unknown): string | null {
  const source = stringFrom(value)?.toUpperCase().replace(/\s+/g, '');
  if (!source) return null;
  const aliases: Record<string, string> = {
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
  return aliases[source] ?? null;
}

function unitFor(pollutant: string): string {
  return pollutant === 'CO' ? 'mg/m³' : 'µg/m³';
}

function isStale(measuredAt: string | null): boolean {
  return !measuredAt || Date.now() - Date.parse(measuredAt) > 90 * 60 * 1000;
}

function monitorId(name: string, latitude: number, longitude: number): string {
  return `${name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')}-${latitude.toFixed(5)}-${longitude.toFixed(5)}`;
}

function distanceKm(
  latitudeA: number,
  longitudeA: number,
  latitudeB: number,
  longitudeB: number,
): number {
  const toRadians = (value: number) => (value * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const latitudeDelta = toRadians(latitudeB - latitudeA);
  const longitudeDelta = toRadians(longitudeB - longitudeA);
  const a =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(toRadians(latitudeA)) *
      Math.cos(toRadians(latitudeB)) *
      Math.sin(longitudeDelta / 2) ** 2;
  return 2 * earthRadiusKm * Math.asin(Math.sqrt(a));
}

function normaliseMonitors(
  records: unknown,
  latitude: number,
  longitude: number,
  radiusKm: number,
  fetchedAt: string,
): NormalisedMonitor[] {
  if (!Array.isArray(records)) return [];

  const monitors = new Map<string, NormalisedMonitor>();
  const unknownTimestampStations = new Set<string>();
  for (const candidate of records) {
    if (!candidate || typeof candidate !== 'object') continue;
    const record = candidate as OgdRecord;
    const name = stringFrom(record.station) ?? stringFrom(record.station_name);
    const monitorLatitude = numberFrom(record.latitude);
    const monitorLongitude = numberFrom(record.longitude);
    const pollutant = pollutantId(record.pollutant_id);
    // The dataset's average is the only value treated as the station observation.
    const concentration = numberFrom(record.avg_value ?? record.pollutant_avg);
    if (
      !name ||
      monitorLatitude === null ||
      monitorLongitude === null ||
      !pollutant ||
      concentration === null
    )
      continue;
    if (
      monitorLatitude < -90 ||
      monitorLatitude > 90 ||
      monitorLongitude < -180 ||
      monitorLongitude > 180
    )
      continue;
    if (
      distanceKm(latitude, longitude, monitorLatitude, monitorLongitude) >
      radiusKm
    )
      continue;

    const id = monitorId(name, monitorLatitude, monitorLongitude);
    const measuredAt = parseTimestamp(
      record.last_update ?? record.last_updated ?? record.timestamp,
    );
    const existing = monitors.get(id);
    if (existing) {
      existing.pollutants[pollutant] = {
        concentration,
        unit: unitFor(pollutant),
      };
      // Station freshness is bounded by its oldest (or unknown) pollutant observation.
      if (!measuredAt) {
        unknownTimestampStations.add(id);
        existing.measuredAt = null;
        existing.stale = true;
      } else if (
        !unknownTimestampStations.has(id) &&
        (!existing.measuredAt || measuredAt < existing.measuredAt)
      ) {
        existing.measuredAt = measuredAt;
        existing.stale = isStale(measuredAt);
      }
      continue;
    }

    if (!measuredAt) unknownTimestampStations.add(id);
    const stale = isStale(measuredAt);
    monitors.set(id, {
      id,
      name,
      latitude: monitorLatitude,
      longitude: monitorLongitude,
      provider: 'CPCB via data.gov.in',
      pollutants: { [pollutant]: { concentration, unit: unitFor(pollutant) } },
      measuredAt,
      fetchedAt,
      stale,
      dataKind: 'observed',
    });
  }

  return [...monitors.values()];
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
    latitude < -90 ||
    latitude > 90 ||
    longitude === null ||
    longitude < -180 ||
    longitude > 180 ||
    radiusKm === null ||
    radiusKm <= 0 ||
    radiusKm > MAX_RADIUS_KM
  )
    return null;
  return { latitude, longitude, radiusKm };
}

export const onRequestGet = async ({
  request,
  env,
}: PagesContext): Promise<Response> => {
  const query = requestQuery(request);
  if (!query) {
    return json(
      {
        error:
          'latitude, longitude, and radiusKm must be valid coordinates with a radius from 0 to 100 km.',
      },
      400,
    );
  }
  if (!env.DATA_GOV_IN_API_KEY) {
    return json({ error: 'Observed monitor data is not configured.' }, 503);
  }

  const upstreamUrl = new URL(OGD_URL);
  upstreamUrl.searchParams.set('api-key', env.DATA_GOV_IN_API_KEY);
  upstreamUrl.searchParams.set('format', 'json');
  upstreamUrl.searchParams.set('limit', '10000');

  const deadline = deadlineFor(request.signal, UPSTREAM_TIMEOUT_MS);
  try {
    const upstream = await Promise.race([
      fetch(upstreamUrl, {
        headers: { accept: 'application/json' },
        signal: deadline.signal,
      }),
      deadline.aborted,
    ]);
    if (!upstream.ok) {
      return json(
        { error: 'Official CPCB monitor data is temporarily unavailable.' },
        502,
      );
    }

    const payload = (await Promise.race([
      upstream.json(),
      deadline.aborted,
    ])) as OgdResponse;
    const fetchedAt = new Date().toISOString();
    return json({
      monitors: normaliseMonitors(
        payload.records,
        query.latitude,
        query.longitude,
        query.radiusKm,
        fetchedAt,
      ),
      fetchedAt,
    });
  } catch {
    return json(
      { error: 'Official CPCB monitor data could not be reached.' },
      502,
    );
  } finally {
    deadline.dispose();
  }
};
