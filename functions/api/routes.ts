import {
  classifyRouteOptions,
  deriveRouteMapData,
  sampleRouteEvenly,
  scoreRoutePollution,
  type MapDataSample,
  type RouteCoordinate,
  type RouteOption,
  type RoutePoint,
  type RouteTravelMode,
} from '../../src/app/lib/routes';
import type { AirMonitor } from '../../src/app/lib/air/monitors';

export interface Env {
  /** Pages secret. Never prefix this with VITE_. */
  OPENROUTESERVICE_API_KEY?: string;
}

interface PagesContext {
  request: Request;
  env: Env;
}

interface OrsFeature {
  geometry?: { type?: unknown; coordinates?: unknown };
  properties?: { summary?: { duration?: unknown; distance?: unknown } };
}

interface OrsResponse {
  features?: unknown;
  metadata?: { attribution?: unknown };
}

interface OpenMeteoResponse {
  current?: { pm2_5?: unknown; time?: unknown };
}

const ORS_BASE_URL = 'https://api.openrouteservice.org/v2/directions';
const OPEN_METEO_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const OBSERVED_RADIUS_KM = 15;
const MAX_ROUTE_SAMPLES = 12;
/** Map overlays are short-lived estimates, not durable environmental history. */
const MAP_DATA_TTL_MS = 15 * 60 * 1000;
const CACHE_CONTROL = 'no-store';
const UPSTREAM_TIMEOUT_MS = 8_000;
// Matches the CPCB freshness window enforced by /api/air-monitors.
const OBSERVED_FRESHNESS_MS = 90 * 60 * 1000;
const MAX_ROUTE_REQUEST_BYTES = 8 * 1024;

class BodyTooLargeError extends Error {}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': CACHE_CONTROL,
    },
  });
}

/**
 * Bounds both an upstream response and its JSON body parse. Aborting fetch alone
 * does not guarantee a stalled body parser settles, so the race rejects too.
 */
async function withTimeout<T>(
  operation: (signal: AbortSignal) => Promise<T>,
  parentSignal: AbortSignal | null | undefined,
  timeoutMs = UPSTREAM_TIMEOUT_MS,
): Promise<T> {
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  if (parentSignal?.aborted) controller.abort();
  else parentSignal?.addEventListener('abort', onAbort, { once: true });
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const timedOut = new Promise<never>((_, reject) => {
    timeout = setTimeout(() => {
      controller.abort();
      reject(new Error('Upstream request timed out.'));
    }, timeoutMs);
  });
  try {
    return await Promise.race([operation(controller.signal), timedOut]);
  } finally {
    if (timeout) clearTimeout(timeout);
    parentSignal?.removeEventListener('abort', onAbort);
  }
}

async function fetchJsonWithTimeout<T>(
  input: RequestInfo | URL,
  init: RequestInit = {},
): Promise<{ response: Response; payload: T | null }> {
  return withTimeout(async (signal) => {
    const response = await fetch(input, { ...init, signal });
    return response.ok
      ? { response, payload: (await response.json()) as T }
      : { response, payload: null };
  }, init.signal);
}

async function readRouteRequestBody(request: Request): Promise<unknown> {
  const declaredLength = Number(request.headers.get('content-length'));
  if (
    Number.isFinite(declaredLength) &&
    declaredLength > MAX_ROUTE_REQUEST_BYTES
  )
    throw new BodyTooLargeError();
  const reader = request.body?.getReader();
  if (!reader) throw new SyntaxError('Route request body is missing.');
  const chunks: Uint8Array[] = [];
  let byteLength = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      byteLength += value.byteLength;
      if (byteLength > MAX_ROUTE_REQUEST_BYTES) {
        await reader.cancel();
        throw new BodyTooLargeError();
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(byteLength);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(bytes)) as unknown;
}

function finiteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function stringValue(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function validPoint(value: unknown): value is RoutePoint {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const point = value as Record<string, unknown>;
  return (
    finiteNumber(point.latitude) &&
    point.latitude >= -90 &&
    point.latitude <= 90 &&
    finiteNumber(point.longitude) &&
    point.longitude >= -180 &&
    point.longitude <= 180
  );
}

function isMode(value: unknown): value is RouteTravelMode {
  return value === 'walk' || value === 'cycle' || value === 'drive';
}

function profileFor(mode: RouteTravelMode): string {
  return mode === 'walk'
    ? 'foot-walking'
    : mode === 'cycle'
      ? 'cycling-regular'
      : 'driving-car';
}

function readRequest(value: unknown): {
  origin: RoutePoint;
  destination: RoutePoint;
  mode: RouteTravelMode;
  maxAlternatives: number;
} | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const request = value as Record<string, unknown>;
  const maxAlternatives = request.maxAlternatives ?? 3;
  if (
    !validPoint(request.origin) ||
    !validPoint(request.destination) ||
    !isMode(request.mode) ||
    !Number.isInteger(maxAlternatives) ||
    !finiteNumber(maxAlternatives) ||
    maxAlternatives < 1 ||
    maxAlternatives > 3 ||
    (request.origin.latitude === request.destination.latitude &&
      request.origin.longitude === request.destination.longitude)
  )
    return null;
  return {
    origin: request.origin,
    destination: request.destination,
    mode: request.mode,
    maxAlternatives,
  };
}

function coordinate(value: unknown): RouteCoordinate | null {
  if (!Array.isArray(value) || value.length < 2) return null;
  const [longitude, latitude] = value;
  return finiteNumber(longitude) &&
    finiteNumber(latitude) &&
    longitude >= -180 &&
    longitude <= 180 &&
    latitude >= -90 &&
    latitude <= 90
    ? [longitude, latitude]
    : null;
}

function normaliseFeatures(
  payload: OrsResponse,
  attribution: string,
): RouteOption[] {
  if (!Array.isArray(payload.features)) return [];
  return payload.features.flatMap((feature, index) => {
    if (!feature || typeof feature !== 'object' || Array.isArray(feature))
      return [];
    const candidate = feature as OrsFeature;
    const geometry = candidate.geometry;
    const summary = candidate.properties?.summary;
    if (geometry?.type !== 'LineString' || !Array.isArray(geometry.coordinates))
      return [];
    const parsedCoordinates = geometry.coordinates.map(coordinate);
    // Never reconnect the vertices around a corrupt point: that could create a
    // road segment ORS did not return. Reject the entire feature instead.
    if (parsedCoordinates.some((value) => value === null)) return [];
    const coordinates = parsedCoordinates as RouteCoordinate[];
    if (
      coordinates.length < 2 ||
      !finiteNumber(summary?.duration) ||
      summary.duration <= 0 ||
      !finiteNumber(summary?.distance) ||
      summary.distance <= 0
    )
      return [];
    return [
      {
        id: `ors-${index + 1}`,
        name: `Road route ${index + 1}`,
        geometry: coordinates,
        durationSeconds: Math.round(summary.duration),
        distanceMeters: Math.round(summary.distance),
        durationMinutes: Math.max(1, Math.round(summary.duration / 60)),
        distanceKm: Math.round((summary.distance / 1000) * 10) / 10,
        pollution: {
          pm25: null,
          sourceMix: 'unrated',
          confidence: 'unrated',
          sampleCount: 0,
          observedSampleCount: 0,
          modelledSampleCount: 0,
          unratedSampleCount: 0,
          monitorCount: 0,
          timestamps: { observedAt: null, modelledAt: null },
        },
        flags: { cleanest: false, fastest: false, direct: false },
        visualRole: 'unrated',
        attribution,
      } satisfies RouteOption,
    ];
  });
}

function distanceKm(a: RouteCoordinate, b: RoutePoint): number {
  const toRadians = (value: number) => (value * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const latitudeDelta = toRadians(b.latitude - a[1]);
  const longitudeDelta = toRadians(b.longitude - a[0]);
  const arc =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(toRadians(a[1])) *
      Math.cos(toRadians(b.latitude)) *
      Math.sin(longitudeDelta / 2) ** 2;
  return 2 * earthRadiusKm * Math.asin(Math.sqrt(arc));
}

function observedFor(
  point: RouteCoordinate,
  monitors: readonly AirMonitor[],
): { pm25: number; measuredAt: string; monitorIds: string[] } | null {
  const candidates = monitors.flatMap((monitor) => {
    const measurement = monitor.pollutants['PM2.5'] ?? monitor.pollutants.pm2_5;
    const measuredAt = monitor.measuredAt;
    const measuredAtMs = measuredAt ? Date.parse(measuredAt) : Number.NaN;
    const now = Date.now();
    const ageMs = now - measuredAtMs;
    const distance = distanceKm(point, monitor);
    if (
      monitor.stale ||
      !measurement ||
      !finiteNumber(measurement.concentration) ||
      measurement.concentration < 0 ||
      !stringValue(measuredAt) ||
      !Number.isFinite(measuredAtMs) ||
      // Never infer freshness from fetchedAt. CPCB's measured timestamp must be
      // present, non-future, and inside the same window as air-monitors.
      ageMs < 0 ||
      ageMs > OBSERVED_FRESHNESS_MS ||
      distance > OBSERVED_RADIUS_KM
    )
      return [];

    // Keep CPCB's `stale` decision authoritative, then favour nearer and newer
    // stations rather than letting one arbitrary nearest station dominate.
    const ageHours = ageMs / 3_600_000;
    const distanceWeight = 1 / (1 + distance) ** 2;
    const freshnessWeight = 1 / (1 + ageHours / 3);
    return [
      {
        id: monitor.id,
        pm25: measurement.concentration,
        measuredAt,
        weight: distanceWeight * freshnessWeight,
      },
    ];
  });
  if (candidates.length === 0) return null;

  const totalWeight = candidates.reduce(
    (sum, candidate) => sum + candidate.weight,
    0,
  );
  if (totalWeight <= 0) return null;
  const pm25 =
    candidates.reduce(
      (sum, candidate) => sum + candidate.pm25 * candidate.weight,
      0,
    ) / totalWeight;
  const measuredAt = candidates.reduce(
    (newest, candidate) =>
      candidate.measuredAt > newest ? candidate.measuredAt : newest,
    candidates[0].measuredAt,
  );
  return {
    pm25,
    measuredAt,
    monitorIds: candidates.map((candidate) => candidate.id),
  };
}

async function loadObservedMonitors(
  request: Request,
  center: RoutePoint,
): Promise<AirMonitor[]> {
  const url = new URL('/api/air-monitors', request.url);
  url.searchParams.set('latitude', String(center.latitude));
  url.searchParams.set('longitude', String(center.longitude));
  url.searchParams.set('radiusKm', '100');
  try {
    const { response, payload } = await fetchJsonWithTimeout<unknown>(url, {
      headers: { accept: 'application/json' },
      signal: request.signal,
    });
    if (!response.ok || !payload || typeof payload !== 'object') return [];
    const monitors = (payload as { monitors?: unknown }).monitors;
    return Array.isArray(monitors) ? (monitors as AirMonitor[]) : [];
  } catch {
    return [];
  }
}

async function loadModelledPm25(
  points: readonly RouteCoordinate[],
  signal: AbortSignal,
): Promise<Array<{ pm25: number; timestamp: string } | null>> {
  if (points.length === 0) return [];
  const url = new URL(OPEN_METEO_URL);
  url.searchParams.set('latitude', points.map((point) => point[1]).join(','));
  url.searchParams.set('longitude', points.map((point) => point[0]).join(','));
  url.searchParams.set('current', 'pm2_5');
  url.searchParams.set('timezone', 'UTC');
  try {
    const { response, payload } = await fetchJsonWithTimeout<unknown>(url, {
      headers: { accept: 'application/json' },
      signal,
    });
    if (!response.ok || payload === null) return points.map(() => null);
    const values = Array.isArray(payload) ? payload : [payload];
    return points.map((_, index) => {
      const current = (values[index] as OpenMeteoResponse | undefined)?.current;
      const timestamp = stringValue(current?.time)
        ? Date.parse(current.time)
        : Number.NaN;
      return current &&
        finiteNumber(current.pm2_5) &&
        current.pm2_5 >= 0 &&
        Number.isFinite(timestamp)
        ? {
            pm25: current.pm2_5,
            timestamp: new Date(timestamp).toISOString(),
          }
        : null;
    });
  } catch {
    return points.map(() => null);
  }
}

async function enrichRoutes(
  routes: readonly RouteOption[],
  request: Request,
  center: RoutePoint,
): Promise<RouteOption[]> {
  const samples = routes.map((route) =>
    sampleRouteEvenly(route.geometry, MAX_ROUTE_SAMPLES),
  );
  const uniquePoints = samples.flatMap((routeSamples) =>
    routeSamples.map((sample) => sample.coordinate),
  );
  const [monitors, modelled] = await Promise.all([
    loadObservedMonitors(request, center),
    loadModelledPm25(uniquePoints, request.signal),
  ]);
  let modelIndex = 0;
  const generatedAt = new Date();
  const generatedAtIso = generatedAt.toISOString();
  const expiresAt = new Date(
    generatedAt.getTime() + MAP_DATA_TTL_MS,
  ).toISOString();
  const scored = routes.map((route, routeIndex) => {
    const routeSamples = samples[routeIndex];
    const sampleInputs = routeSamples.map((sample) => {
      const observed = observedFor(sample.coordinate, monitors);
      const model = modelled[modelIndex++] ?? null;
      return {
        // Trapezoidal endpoint weighting integrates equal-distance samples;
        // duration is apportioned at constant speed because ORS supplies only
        // a whole-route duration, not per-geometry-point timestamps.
        weight: route.durationSeconds * sample.weight,
        observed,
        modelled: model,
      };
    });
    const pollution = scoreRoutePollution(sampleInputs);
    const mapSamples: MapDataSample[] = routeSamples.map((sample, index) => {
      const { observed, modelled: model } = sampleInputs[index];
      return {
        coordinate: sample.coordinate,
        progress: sample.progress,
        weight: sample.weight,
        evidence: {
          // This follows scoreRoutePollution's exact precedence: observed data
          // wins and modelled data only fills a genuine observed-data gap.
          selectedSource: observed
            ? 'observed'
            : model
              ? 'modelled'
              : 'unrated',
          observed: observed
            ? {
                kind: 'observed',
                pm25: observed.pm25,
                measuredAt: observed.measuredAt,
                sourceIds: observed.monitorIds,
              }
            : null,
          modelled: model
            ? {
                kind: 'modelled',
                pm25: model.pm25,
                timestamp: model.timestamp,
                sourceIds: ['open-meteo'],
              }
            : null,
        },
      };
    });
    const mapData = deriveRouteMapData({
      routeId: route.id,
      geometry: route.geometry,
      samples: mapSamples,
      generatedAt: generatedAtIso,
      expiresAt,
      uncertaintyLevel: pollution.confidence,
    });
    return { ...route, pollution, mapData };
  });
  return classifyRouteOptions(scored);
}

export const onRequestPost = async ({
  request,
  env,
}: PagesContext): Promise<Response> => {
  if (!env.OPENROUTESERVICE_API_KEY)
    return json({ error: 'Routing is not configured.' }, 503);
  let body: unknown;
  try {
    body = await readRouteRequestBody(request);
  } catch (error) {
    return error instanceof BodyTooLargeError
      ? json({ error: 'Route request body is too large.' }, 413)
      : json({ error: 'Route request body must be valid JSON.' }, 400);
  }
  const routeRequest = readRequest(body);
  if (!routeRequest) {
    return json(
      {
        error:
          'origin, destination, mode, and maxAlternatives (1–3) must be valid; endpoints must differ.',
      },
      400,
    );
  }

  const profile = profileFor(routeRequest.mode);
  const orsUrl = `${ORS_BASE_URL}/${profile}/geojson`;
  let orsPayload: OrsResponse;
  try {
    const { response: upstream, payload } =
      await fetchJsonWithTimeout<OrsResponse>(orsUrl, {
        method: 'POST',
        headers: {
          authorization: env.OPENROUTESERVICE_API_KEY,
          'content-type': 'application/json',
          accept: 'application/geo+json, application/json',
        },
        signal: request.signal,
        body: JSON.stringify({
          coordinates: [
            [routeRequest.origin.longitude, routeRequest.origin.latitude],
            [
              routeRequest.destination.longitude,
              routeRequest.destination.latitude,
            ],
          ],
          alternative_routes: {
            target_count: routeRequest.maxAlternatives,
            share_factor: 0.6,
            weight_factor: 1.4,
          },
        }),
      });
    if (!upstream.ok || !payload)
      return json(
        { error: 'Routing provider is temporarily unavailable.' },
        502,
      );
    orsPayload = payload;
  } catch {
    return json({ error: 'Routing provider could not be reached.' }, 502);
  }

  const attribution = stringValue(orsPayload.metadata?.attribution)
    ? orsPayload.metadata.attribution
    : 'openrouteservice';
  const routes = normaliseFeatures(orsPayload, attribution).slice(
    0,
    routeRequest.maxAlternatives,
  );
  if (routes.length === 0)
    return json(
      { error: 'Routing provider returned no usable road geometry.' },
      502,
    );
  const center = {
    latitude:
      (routeRequest.origin.latitude + routeRequest.destination.latitude) / 2,
    longitude:
      (routeRequest.origin.longitude + routeRequest.destination.longitude) / 2,
  };
  const enriched = await enrichRoutes(routes, request, center);
  const alternatives = {
    requested: routeRequest.maxAlternatives,
    returned: enriched.length,
    ...(enriched.length < routeRequest.maxAlternatives
      ? {
          warning:
            'Routing provider returned fewer usable alternatives than requested.',
        }
      : {}),
  };
  return json({
    routes: enriched,
    fetchedAt: new Date().toISOString(),
    attribution,
    alternatives,
  });
};
