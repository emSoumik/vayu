import {
  pickParkWaypoint,
  selectDiverseCandidates,
  type CorridorTileGrid,
  type RouteCoordinate,
  type RoutePoint,
  type RouteTravelMode,
} from '../../src/app/lib/routes';
import {
  BodyTooLargeError,
  TtlCache,
  awaitWithGrace,
  isFiniteNumber,
  isValidLatLng,
  jsonResponse,
  nonEmptyString,
  readJsonBody,
} from '../../src/server/http';
import {
  clearRouteProviderCache,
  fetchOrsPayload,
  fetchValhallaRoutes,
  normaliseOrsFeatures,
  orsDirectionsUrl,
  orsResponseCache,
  type OrsResponse,
  type RouteCandidate,
} from '../../src/server/routeProviders';
import {
  clearEnrichmentCache,
  enrichCandidates,
  loadCorridorTiles,
  loadObservedMonitors,
  pickBestDiverseRoutes,
  prefetchOpenMeteoCells,
  type TileBundle,
} from '../../src/server/routeEnrichment';
import { clearMonitorCache } from './air-monitors';

export interface Env {
  /** Pages secret. Never prefix this with VITE_. */
  OPENROUTESERVICE_API_KEY?: string;
  DATA_GOV_IN_API_KEY?: string;
}

interface PagesContext {
  request: Request;
  env: Env;
}

interface ParsedRouteRequest {
  origin: RoutePoint;
  destination: RoutePoint;
  mode: RouteTravelMode;
  maxAlternatives: number;
}

const MAX_ROUTE_REQUEST_BYTES = 8 * 1024;
const OPTIONAL_TAIL_GRACE_MS = 650;
const TILE_TAIL_GRACE_MS = 900;
const PARK_DETOUR_BUDGET_MS = 1_500;

const responseCache = new TtlCache<string>(3 * 60 * 1000, 100);

/** Clear all in-memory routing and enrichment caches (useful for test resets). */
export function clearOrsCache(): void {
  responseCache.clear();
  clearRouteProviderCache();
  clearEnrichmentCache();
  clearMonitorCache();
}

function validPoint(value: unknown): value is RoutePoint {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const point = value as Record<string, unknown>;
  return (
    isFiniteNumber(point.latitude) &&
    isFiniteNumber(point.longitude) &&
    isValidLatLng(point.latitude, point.longitude)
  );
}

function readRequest(value: unknown): ParsedRouteRequest | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const req = value as Record<string, unknown>;
  const maxAlternatives = req.maxAlternatives ?? 3;
  if (
    !validPoint(req.origin) ||
    !validPoint(req.destination) ||
    (req.mode !== 'walk' && req.mode !== 'cycle') ||
    !isFiniteNumber(maxAlternatives) ||
    !Number.isInteger(maxAlternatives) ||
    maxAlternatives < 1 ||
    maxAlternatives > 3 ||
    (req.origin.latitude === req.destination.latitude &&
      req.origin.longitude === req.destination.longitude)
  ) {
    return null;
  }
  return {
    origin: req.origin,
    destination: req.destination,
    mode: req.mode,
    maxAlternatives,
  };
}

function linkAbortController(parentSignal: AbortSignal | undefined): {
  controller: AbortController;
  cleanup: () => void;
} {
  const controller = new AbortController();
  const forward = () => controller.abort();
  if (parentSignal?.aborted) controller.abort();
  else parentSignal?.addEventListener('abort', forward, { once: true });
  return {
    controller,
    cleanup: () => parentSignal?.removeEventListener('abort', forward),
  };
}

async function maybeAddParkDetour(
  req: ParsedRouteRequest,
  pool: RouteCandidate[],
  deduped: RouteCandidate[],
  tileData: TileBundle,
  startedAt: number,
  requestSignal: AbortSignal | undefined,
  enrichmentSignal: AbortSignal,
): Promise<RouteCandidate[]> {
  if (
    req.maxAlternatives <= 1 ||
    deduped.length >= req.maxAlternatives ||
    tileData.tiles.size === 0 ||
    Date.now() - startedAt >= PARK_DETOUR_BUDGET_MS ||
    requestSignal?.aborted
  ) {
    return deduped;
  }
  const parkPoint = pickParkWaypoint(
    req.origin,
    req.destination,
    [...tileData.tiles.values()],
    deduped.map((c) => c.geometry),
  );
  if (!parkPoint) return deduped;

  const parkRoutes = await fetchValhallaRoutes(
    [req.origin, parkPoint, req.destination],
    req.mode,
    enrichmentSignal,
    { idPrefix: 'park' },
  );
  if (parkRoutes.length === 0) return deduped;
  const combined = [...pool, ...parkRoutes];
  return selectDiverseCandidates(combined, combined.length);
}

export const onRequestPost = async ({
  request,
  env,
}: PagesContext): Promise<Response> => {
  if (!env.OPENROUTESERVICE_API_KEY) {
    return jsonResponse({ error: 'Routing is not configured.' }, 503);
  }
  let body: unknown;
  try {
    body = await readJsonBody(request, MAX_ROUTE_REQUEST_BYTES);
  } catch (error) {
    return error instanceof BodyTooLargeError
      ? jsonResponse({ error: 'Route request body is too large.' }, 413)
      : jsonResponse({ error: 'Route request body must be valid JSON.' }, 400);
  }
  const routeRequest = readRequest(body);
  if (!routeRequest) {
    return jsonResponse(
      {
        error:
          'origin, destination, mode, and maxAlternatives (1–3) must be valid; endpoints must differ.',
      },
      400,
    );
  }

  const cacheKey = `${routeRequest.mode}:${routeRequest.origin.latitude.toFixed(4)},${routeRequest.origin.longitude.toFixed(4)}:${routeRequest.destination.latitude.toFixed(4)},${routeRequest.destination.longitude.toFixed(4)}:${routeRequest.maxAlternatives}`;
  const cachedResponse = responseCache.get(cacheKey);
  if (cachedResponse) return jsonResponse(cachedResponse);

  const startedAt = Date.now();
  const coordinates: RouteCoordinate[] = [
    [routeRequest.origin.longitude, routeRequest.origin.latitude],
    [routeRequest.destination.longitude, routeRequest.destination.latitude],
  ];
  const center: RoutePoint = {
    latitude:
      (routeRequest.origin.latitude + routeRequest.destination.latitude) / 2,
    longitude:
      (routeRequest.origin.longitude + routeRequest.destination.longitude) / 2,
  };

  const { controller: enrichmentController, cleanup: cleanupAbort } =
    linkAbortController(request.signal);

  const abortAndFail = (error: string) => {
    enrichmentController.abort();
    cleanupAbort();
    return jsonResponse({ error }, 502);
  };

  // Launch ORS and all independent enrichment lookups concurrently at T=0 ms.
  const cachedOrs = orsResponseCache.get(cacheKey);
  const orsPromise = cachedOrs
    ? null
    : fetchOrsPayload(
        orsDirectionsUrl(routeRequest.mode),
        env.OPENROUTESERVICE_API_KEY,
        coordinates,
        routeRequest.maxAlternatives,
        request.signal,
      );
  const monitorsPromise = loadObservedMonitors(
    center,
    enrichmentController.signal,
    env.DATA_GOV_IN_API_KEY,
  );
  const openMeteoPrefetch = prefetchOpenMeteoCells(
    [coordinates[0], [center.longitude, center.latitude], coordinates[1]],
    enrichmentController.signal,
  );
  // Keep prefetch errors handled while enrichCandidates runs immediately via inFlightOpenMeteo dedupe.
  void openMeteoPrefetch.catch(() => {});
  const tilesPromise = loadCorridorTiles(
    routeRequest.origin,
    routeRequest.destination,
    enrichmentController.signal,
  );
  const valhallaPromise =
    routeRequest.maxAlternatives > 1
      ? fetchValhallaRoutes(
          [routeRequest.origin, routeRequest.destination],
          routeRequest.mode,
          enrichmentController.signal,
          { alternates: 1, idPrefix: 'quiet' },
        )
      : Promise.resolve<RouteCandidate[]>([]);

  let orsPayload: OrsResponse;
  if (cachedOrs) {
    orsPayload = cachedOrs;
  } else {
    const orsResult = await orsPromise;
    if (!orsResult)
      return abortAndFail('Routing provider could not be reached.');
    if (!orsResult.response.ok || !orsResult.payload) {
      return abortAndFail('Routing provider is temporarily unavailable.');
    }
    orsPayload = orsResult.payload;
    orsResponseCache.set(cacheKey, orsPayload);
  }

  const orsAttribution = nonEmptyString(orsPayload.metadata?.attribution)
    ? orsPayload.metadata.attribution
    : 'openrouteservice';
  const orsCandidates = normaliseOrsFeatures(orsPayload, orsAttribution);
  if (orsCandidates.length === 0) {
    return abortAndFail('Routing provider returned no usable road geometry.');
  }

  const [valhallaCandidates, tileData] = await Promise.all([
    awaitWithGrace(valhallaPromise, OPTIONAL_TAIL_GRACE_MS, []),
    awaitWithGrace<TileBundle>(tilesPromise, TILE_TAIL_GRACE_MS, {
      z: 14,
      tiles: new Map<string, CorridorTileGrid>(),
    }),
  ]);

  const pool = [...orsCandidates, ...valhallaCandidates];
  const initialDeduped = selectDiverseCandidates(pool, pool.length);
  const deduped = await maybeAddParkDetour(
    routeRequest,
    pool,
    initialDeduped,
    tileData,
    startedAt,
    request.signal,
    enrichmentController.signal,
  );

  const selected = pickBestDiverseRoutes(
    deduped,
    routeRequest.maxAlternatives,
    tileData,
    routeRequest.mode,
  );

  const enriched = await enrichCandidates(
    selected,
    routeRequest.mode,
    enrichmentController.signal,
    monitorsPromise,
  );
  enrichmentController.abort();
  cleanupAbort();

  const usedValhalla = selected.some(
    (item) => item.candidate.provider === 'valhalla',
  );
  const attribution = usedValhalla
    ? `${orsAttribution} · Valhalla`
    : orsAttribution;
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
  const payloadJson = JSON.stringify({
    routes: enriched,
    fetchedAt: new Date().toISOString(),
    attribution,
    alternatives,
  });
  // Only cache responses where pollution rating succeeded so temporary outages retry cleanly.
  if (enriched.some((route) => route.pollution.pm25 !== null)) {
    responseCache.set(cacheKey, payloadJson);
  }
  return jsonResponse(payloadJson);
};
