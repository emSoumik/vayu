export interface AirMonitorPollutant {
  concentration: number;
  unit: string;
}

/** A single CPCB station observation. Values are measured, never estimated. */
export interface AirMonitor {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  provider: string;
  pollutants: Record<string, AirMonitorPollutant>;
  measuredAt: string | null;
  fetchedAt: string;
  stale: boolean;
  dataKind: 'observed';
}

export interface AirMonitorQuery {
  latitude: number;
  longitude: number;
  radiusKm: number;
  signal?: AbortSignal;
}

export type AirMonitorsLoadResult =
  | { status: 'available'; monitors: AirMonitor[]; fetchedAt: string }
  | { status: 'empty'; monitors: []; fetchedAt: string }
  | { status: 'error'; monitors: []; fetchedAt: string; message: string };

export interface AirMonitorsDependencies {
  /** A same-origin path. Defaults to the deployed Pages Function. */
  endpoint?: string;
  fetch?: typeof fetch;
}

interface AirMonitorsResponse {
  monitors?: unknown;
  fetchedAt?: unknown;
}

const DEFAULT_ENDPOINT = '/api/air-monitors';

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isIsoTimestamp(value: unknown): value is string {
  return isNonEmptyString(value) && !Number.isNaN(Date.parse(value));
}

function normalisePollutants(
  value: unknown,
): Record<string, AirMonitorPollutant> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;

  const pollutants: Record<string, AirMonitorPollutant> = {};
  for (const [id, pollutant] of Object.entries(value)) {
    if (!pollutant || typeof pollutant !== 'object') continue;
    const { concentration, unit } = pollutant as Record<string, unknown>;
    if (isFiniteNumber(concentration) && isNonEmptyString(unit)) {
      pollutants[id] = { concentration, unit };
    }
  }
  return Object.keys(pollutants).length > 0 ? pollutants : null;
}

/** Validates the public API payload before it enters the UI. */
export function normaliseAirMonitor(value: unknown): AirMonitor | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const candidate = value as Record<string, unknown>;
  const pollutants = normalisePollutants(candidate.pollutants);

  if (
    !isNonEmptyString(candidate.id) ||
    !isNonEmptyString(candidate.name) ||
    !isFiniteNumber(candidate.latitude) ||
    !isFiniteNumber(candidate.longitude) ||
    !isNonEmptyString(candidate.provider) ||
    !pollutants ||
    !isIsoTimestamp(candidate.fetchedAt) ||
    typeof candidate.stale !== 'boolean' ||
    candidate.dataKind !== 'observed' ||
    (candidate.measuredAt !== null && !isIsoTimestamp(candidate.measuredAt))
  ) {
    return null;
  }

  return {
    id: candidate.id,
    name: candidate.name,
    latitude: candidate.latitude,
    longitude: candidate.longitude,
    provider: candidate.provider,
    pollutants,
    measuredAt: candidate.measuredAt,
    fetchedAt: candidate.fetchedAt,
    stale: candidate.stale,
    dataKind: 'observed',
  };
}

function validateQuery(query: AirMonitorQuery): string | null {
  if (
    !isFiniteNumber(query.latitude) ||
    query.latitude < -90 ||
    query.latitude > 90
  ) {
    return 'Latitude must be between -90 and 90.';
  }
  if (
    !isFiniteNumber(query.longitude) ||
    query.longitude < -180 ||
    query.longitude > 180
  ) {
    return 'Longitude must be between -180 and 180.';
  }
  if (
    !isFiniteNumber(query.radiusKm) ||
    query.radiusKm <= 0 ||
    query.radiusKm > 100
  ) {
    return 'Radius must be greater than 0 and at most 100 km.';
  }
  return null;
}

function sameOriginPath(endpoint: string): boolean {
  return endpoint.startsWith('/') && !endpoint.startsWith('//');
}

/**
 * Loads observed CPCB station measurements through the same-origin server boundary.
 * It intentionally has no demo or estimated fallback: absence of observations is explicit.
 */
export async function loadAirMonitors(
  query: AirMonitorQuery,
  dependencies: AirMonitorsDependencies = {},
): Promise<AirMonitorsLoadResult> {
  const fetchedAt = new Date().toISOString();
  const queryError = validateQuery(query);
  if (queryError)
    return { status: 'error', monitors: [], fetchedAt, message: queryError };

  const endpoint = dependencies.endpoint ?? DEFAULT_ENDPOINT;
  if (!sameOriginPath(endpoint)) {
    return {
      status: 'error',
      monitors: [],
      fetchedAt,
      message: 'Observed monitor endpoint must use a same-origin path.',
    };
  }

  const fetcher = dependencies.fetch ?? globalThis.fetch;
  if (!fetcher) {
    return {
      status: 'error',
      monitors: [],
      fetchedAt,
      message: 'Observed monitor data is unavailable.',
    };
  }

  const url = new URL(endpoint, 'https://vayu.local');
  url.searchParams.set('latitude', String(query.latitude));
  url.searchParams.set('longitude', String(query.longitude));
  url.searchParams.set('radiusKm', String(query.radiusKm));

  try {
    const response = await fetcher(`${url.pathname}${url.search}`, {
      signal: query.signal,
    });
    if (!response.ok) {
      return {
        status: 'error',
        monitors: [],
        fetchedAt,
        message: `Observed monitor request failed (${response.status}).`,
      };
    }

    const payload = (await response.json()) as AirMonitorsResponse;
    const responseFetchedAt = isIsoTimestamp(payload.fetchedAt)
      ? payload.fetchedAt
      : fetchedAt;
    const monitors = Array.isArray(payload.monitors)
      ? payload.monitors
          .map(normaliseAirMonitor)
          .filter((monitor): monitor is AirMonitor => monitor !== null)
      : [];

    return monitors.length > 0
      ? { status: 'available', monitors, fetchedAt: responseFetchedAt }
      : { status: 'empty', monitors: [], fetchedAt: responseFetchedAt };
  } catch {
    return {
      status: 'error',
      monitors: [],
      fetchedAt,
      message: 'Observed monitor data could not be loaded.',
    };
  }
}
