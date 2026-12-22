import type {
  RouteAlternatives,
  RouteEnvironment,
  RouteLoadResult,
  RouteOption,
  RouteRequest,
} from './types';
import { freezeRouteMapData, isRouteMapDataForRoute } from '../map-data';

export interface RouteLoaderDependencies {
  endpoint?: string;
  fetch?: typeof fetch;
}

function sameOriginPath(endpoint: string): boolean {
  return endpoint.startsWith('/') && !endpoint.startsWith('//');
}

function validPoint(value: RouteRequest['origin']): boolean {
  return (
    Number.isFinite(value.latitude) &&
    value.latitude >= -90 &&
    value.latitude <= 90 &&
    Number.isFinite(value.longitude) &&
    value.longitude >= -180 &&
    value.longitude <= 180
  );
}

function validAlternatives(value: unknown): RouteAlternatives | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const alternatives = value as Record<string, unknown>;
  return Number.isInteger(alternatives.requested) &&
    Number.isInteger(alternatives.returned) &&
    typeof alternatives.requested === 'number' &&
    typeof alternatives.returned === 'number' &&
    alternatives.requested >= 1 &&
    alternatives.requested <= 3 &&
    alternatives.returned >= 1 &&
    alternatives.returned <= alternatives.requested &&
    (alternatives.warning === undefined ||
      typeof alternatives.warning === 'string')
    ? {
        requested: alternatives.requested,
        returned: alternatives.returned,
        ...(typeof alternatives.warning === 'string'
          ? { warning: alternatives.warning }
          : {}),
      }
    : null;
}

function isIsoTimestampOrNull(value: unknown): value is string | null {
  return (
    value === null ||
    (typeof value === 'string' && !Number.isNaN(Date.parse(value)))
  );
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

const VALID_HIGHLIGHTS = new Set([
  'parks',
  'trees',
  'waterfront',
  'avoids-highways',
  'quiet-paths',
  'busy-roads',
  'unpaved-dust',
  'steep-climb',
  'flat',
  'high-uv-shade',
]);
const VALID_ENV_SOURCES = new Set([
  'osm-tiles',
  'ors-waytype',
  'open-meteo-context',
]);

function isRatio(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 1
  );
}

function isNullableNonNegative(value: unknown): value is number | null {
  return (
    value === null ||
    (typeof value === 'number' && Number.isFinite(value) && value >= 0)
  );
}

function isRouteEnvironment(value: unknown): value is RouteEnvironment {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const env = value as Record<string, unknown>;
  const ctx = env.context as Record<string, unknown> | null;
  return (
    typeof env.greenScore === 'number' &&
    Number.isFinite(env.greenScore) &&
    env.greenScore >= 0 &&
    env.greenScore <= 100 &&
    isRatio(env.greenCoverRatio) &&
    isRatio(env.treeCanopyRatio) &&
    isRatio(env.highwayRatio) &&
    isRatio(env.quietWayRatio) &&
    isRatio(env.waterRatio) &&
    isRatio(env.unpavedRatio) &&
    isRatio(env.hotspotRatio) &&
    isNullableNonNegative(env.ascentMeters) &&
    isRatio(env.steepRatio) &&
    typeof env.exposureFactor === 'number' &&
    Number.isFinite(env.exposureFactor) &&
    env.exposureFactor > 0 &&
    isNullableNonNegative(env.adjustedPm25) &&
    !!ctx &&
    typeof ctx === 'object' &&
    !Array.isArray(ctx) &&
    isNullableNonNegative(ctx.pm10) &&
    isNullableNonNegative(ctx.no2) &&
    isNullableNonNegative(ctx.ozone) &&
    isNullableNonNegative(ctx.uvIndex) &&
    Array.isArray(env.highlights) &&
    env.highlights.every((item) => VALID_HIGHLIGHTS.has(String(item))) &&
    Array.isArray(env.sources) &&
    env.sources.every((item) => VALID_ENV_SOURCES.has(String(item)))
  );
}

function isRouteOption(value: unknown): value is RouteOption {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const route = value as Record<string, unknown>;
  const pollution = route.pollution as Record<string, unknown> | null;
  const flags = route.flags as Record<string, unknown> | null;
  const timestamps = pollution?.timestamps as Record<string, unknown> | null;
  const validCoordinate = (coordinate: unknown): boolean =>
    Array.isArray(coordinate) &&
    coordinate.length >= 2 &&
    typeof coordinate[0] === 'number' &&
    Number.isFinite(coordinate[0]) &&
    coordinate[0] >= -180 &&
    coordinate[0] <= 180 &&
    typeof coordinate[1] === 'number' &&
    Number.isFinite(coordinate[1]) &&
    coordinate[1] >= -90 &&
    coordinate[1] <= 90;
  return (
    typeof route.id === 'string' &&
    route.id.trim().length > 0 &&
    typeof route.name === 'string' &&
    route.name.trim().length > 0 &&
    Array.isArray(route.geometry) &&
    route.geometry.length >= 2 &&
    route.geometry.every(validCoordinate) &&
    typeof route.durationSeconds === 'number' &&
    Number.isFinite(route.durationSeconds) &&
    route.durationSeconds > 0 &&
    typeof route.distanceMeters === 'number' &&
    Number.isFinite(route.distanceMeters) &&
    route.distanceMeters > 0 &&
    typeof route.durationMinutes === 'number' &&
    Number.isFinite(route.durationMinutes) &&
    route.durationMinutes > 0 &&
    typeof route.distanceKm === 'number' &&
    Number.isFinite(route.distanceKm) &&
    route.distanceKm > 0 &&
    !!pollution &&
    (pollution.pm25 === null ||
      (typeof pollution.pm25 === 'number' &&
        Number.isFinite(pollution.pm25) &&
        pollution.pm25 >= 0)) &&
    ['modelled', 'unrated'].includes(String(pollution.sourceMix)) &&
    ['low', 'unrated'].includes(String(pollution.confidence)) &&
    isNonNegativeInteger(pollution.sampleCount) &&
    isNonNegativeInteger(pollution.modelledSampleCount) &&
    isNonNegativeInteger(pollution.unratedSampleCount) &&
    !!timestamps &&
    isIsoTimestampOrNull(timestamps.modelledAt) &&
    !!flags &&
    typeof flags.cleanest === 'boolean' &&
    typeof flags.fastest === 'boolean' &&
    typeof flags.direct === 'boolean' &&
    ['cleanest', 'fastest', 'direct', 'standard', 'unrated'].includes(
      String(route.visualRole),
    ) &&
    typeof route.attribution === 'string' &&
    route.attribution.trim().length > 0 &&
    (route.mapData === undefined ||
      isRouteMapDataForRoute(
        route.mapData,
        route.id,
        route.geometry as RouteOption['geometry'],
      )) &&
    (route.environment === undefined || isRouteEnvironment(route.environment))
  );
}

function validResponse(value: unknown): value is {
  routes: RouteOption[];
  fetchedAt: string;
  attribution: string;
  alternatives?: RouteAlternatives;
} {
  if (!value || typeof value !== 'object') return false;
  const response = value as Record<string, unknown>;
  return (
    Array.isArray(response.routes) &&
    response.routes.length > 0 &&
    response.routes.every(isRouteOption) &&
    typeof response.fetchedAt === 'string' &&
    !Number.isNaN(Date.parse(response.fetchedAt)) &&
    typeof response.attribution === 'string'
  );
}

/** Browser boundary for the secret-free, same-origin route service. */
export async function loadRoutes(
  request: RouteRequest,
  dependencies: RouteLoaderDependencies = {},
): Promise<RouteLoadResult> {
  const fetchedAt = new Date().toISOString();
  if (!validPoint(request.origin) || !validPoint(request.destination)) {
    return {
      status: 'error',
      routes: [],
      fetchedAt,
      message: 'Route endpoints must be valid coordinates.',
    };
  }
  if (
    request.origin.latitude === request.destination.latitude &&
    request.origin.longitude === request.destination.longitude
  ) {
    return {
      status: 'error',
      routes: [],
      fetchedAt,
      message: 'Origin and destination must be different.',
    };
  }
  const endpoint = dependencies.endpoint ?? '/api/routes';
  if (!sameOriginPath(endpoint)) {
    return {
      status: 'error',
      routes: [],
      fetchedAt,
      message: 'Route endpoint must use a same-origin path.',
    };
  }
  const fetcher = dependencies.fetch ?? globalThis.fetch;
  if (!fetcher)
    return {
      status: 'error',
      routes: [],
      fetchedAt,
      message: 'Routing is unavailable in this environment.',
    };
  try {
    const response = await fetcher(endpoint, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({
        origin: request.origin,
        destination: request.destination,
        mode: request.mode,
        maxAlternatives: request.maxAlternatives ?? 3,
      }),
      signal: request.signal,
    });
    if (!response.ok) {
      // The server says why in `code`: limited, busy or off. Kept in the message so it reaches describeRouteError.
      const code = await response
        .json()
        .then((body: { code?: unknown }) =>
          body.code === 'limited' || body.code === 'busy' || body.code === 'off'
            ? ` [${body.code}]`
            : '',
        )
        .catch(() => '');
      return {
        status: 'error',
        routes: [],
        fetchedAt,
        message: `Route request failed (${response.status})${code}.`,
      };
    }
    const payload: unknown = await response.json();
    if (!validResponse(payload))
      return {
        status: 'error',
        routes: [],
        fetchedAt,
        message: 'Route service returned an invalid response.',
      };
    const alternatives = validAlternatives(
      (payload as { alternatives?: unknown }).alternatives,
    );
    return {
      status: 'available',
      routes: payload.routes.map((route) =>
        route.mapData
          ? { ...route, mapData: freezeRouteMapData(route.mapData) }
          : route,
      ),
      fetchedAt: payload.fetchedAt,
      attribution: payload.attribution,
      ...(alternatives ? { alternatives } : {}),
    };
  } catch {
    return {
      status: 'error',
      routes: [],
      fetchedAt,
      message: 'Routes could not be loaded.',
    };
  }
}
