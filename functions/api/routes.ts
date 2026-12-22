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
  type OrsResult,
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
  pickBestDiverseRoutes,
  prefetchOpenMeteoCells,
  type TileBundle,
} from '../../src/server/routeEnrichment';
import { isOpenHouse } from '../../src/shared/control';
import type { Env, PagesContext } from '../../src/server/control/db';
import { clearLimitMemory } from '../../src/server/control/limits';
import {
  noteOrsStatus,
  orsPaused,
  resetOrsGate,
  takeOrsSlot,
  takeValhallaSlot,
} from '../../src/server/control/orsGate';
import { getSettings } from '../../src/server/control/settings';
import { count, countBatched } from '../../src/server/control/usage';
import { personWait } from '../../src/server/control/visitors';
import { tripProblem } from '../../src/server/routeGuards';
import { sharedGet, sharedPut } from '../../src/server/sharedCache';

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
const ANSWER_SHARED_SECONDS = 5 * 60;
const GEOMETRY_SHARED_SECONDS = 24 * 60 * 60;

/** Clear all in-memory routing and enrichment caches (useful for test resets). */
export function clearOrsCache(): void {
  responseCache.clear();
  clearRouteProviderCache();
  clearEnrichmentCache();
  clearLimitMemory();
  resetOrsGate();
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
  env: Env,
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
    { idPrefix: 'park', gate: () => takeValhallaSlot(env) },
  );
  if (parkRoutes.length === 0) return deduped;
  const combined = [...pool, ...parkRoutes];
  return selectDiverseCandidates(combined, combined.length);
}

const failure = (error: string, code: string, status: number, extra = {}) =>
  new Response(JSON.stringify({ error, code }), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...extra,
    },
  });

function parseOrsPayload(text: string | null): OrsResponse | null {
  if (!text) return null;
  try {
    const value = JSON.parse(text) as unknown;
    return value && typeof value === 'object' ? (value as OrsResponse) : null;
  } catch {
    return null;
  }
}

export const onRequestPost = async ({
  request,
  env,
  waitUntil,
}: PagesContext): Promise<Response> => {
  const background = (job: Promise<unknown>) => {
    if (waitUntil) waitUntil(job);
    else void job.catch(() => {});
  };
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
  const problem = tripProblem(routeRequest.origin, routeRequest.destination);
  if (problem) return jsonResponse({ error: problem }, 400);

  const settings = await getSettings(env);
  if (!settings.routes.enabled)
    return failure('Routes are switched off right now.', 'off', 503);

  const cacheKey = `${routeRequest.mode}:${routeRequest.origin.latitude.toFixed(4)},${routeRequest.origin.longitude.toFixed(4)}:${routeRequest.destination.latitude.toFixed(4)},${routeRequest.destination.longitude.toFixed(4)}:${routeRequest.maxAlternatives}`;
  const cachedAnswer =
    responseCache.get(cacheKey) ?? (await sharedGet('answer', cacheKey));
  if (cachedAnswer) {
    responseCache.set(cacheKey, cachedAnswer);
    background(countBatched(env, 'cached'));
    return jsonResponse(cachedAnswer);
  }

  if (!isOpenHouse(settings, Date.now())) {
    const wait = await personWait(request, env, settings);
    if (wait > 0) {
      background(countBatched(env, 'limited'));
      return failure('Too many trips just now.', 'limited', 429, {
        'retry-after': String(wait),
      });
    }
  }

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
  const finish = () => {
    enrichmentController.abort();
    cleanupAbort();
  };

  // Road geometry from the cache costs no ORS call.
  let orsPayload: OrsResponse | null =
    orsResponseCache.get(cacheKey) ??
    parseOrsPayload(await sharedGet('geometry', cacheKey));
  // Take the first ORS slot now so we know, before launching anything, whether the backup must carry the whole answer.
  let preTaken =
    !orsPayload && !orsPaused() && (await takeOrsSlot(env, settings));
  const backupOnly = !orsPayload && !preTaken;
  const apiKey = env.OPENROUTESERVICE_API_KEY;
  const valhallaGate = () => takeValhallaSlot(env);
  const backupAlternates =
    routeRequest.maxAlternatives > 1 ? routeRequest.maxAlternatives : undefined;
  const valhallaPoints = [routeRequest.origin, routeRequest.destination];

  const orsPromise: Promise<OrsResult> =
    preTaken && apiKey
      ? fetchOrsPayload(
          orsDirectionsUrl(routeRequest.mode),
          apiKey,
          coordinates,
          routeRequest.maxAlternatives,
          request.signal,
          async () => {
            if (preTaken) {
              preTaken = false;
              return true;
            }
            return takeOrsSlot(env, settings);
          },
        )
      : Promise.resolve(null);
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
    routeRequest.maxAlternatives > 1 || backupOnly
      ? fetchValhallaRoutes(
          valhallaPoints,
          routeRequest.mode,
          enrichmentController.signal,
          {
            alternates: backupOnly ? backupAlternates : 1,
            idPrefix: 'quiet',
            gate: valhallaGate,
          },
        )
      : Promise.resolve<RouteCandidate[]>([]);

  let orsAttribution = 'openrouteservice';
  let orsCandidates: RouteCandidate[] = [];
  const fromCache = orsPayload !== null;
  if (!orsPayload) {
    const result = await orsPromise;
    if (result) {
      noteOrsStatus(result.response.status);
      if (result.response.ok && result.payload) orsPayload = result.payload;
    }
  }
  if (orsPayload) {
    orsAttribution = nonEmptyString(orsPayload.metadata?.attribution)
      ? orsPayload.metadata.attribution
      : orsAttribution;
    orsCandidates = normaliseOrsFeatures(orsPayload, orsAttribution);
    if (orsCandidates.length > 0 && !fromCache) {
      orsResponseCache.set(cacheKey, orsPayload);
      background(
        sharedPut(
          'geometry',
          cacheKey,
          JSON.stringify(orsPayload),
          GEOMETRY_SHARED_SECONDS,
        ),
      );
    }
  }

  let valhallaCandidates: RouteCandidate[];
  if (backupOnly) {
    valhallaCandidates = await valhallaPromise;
  } else {
    valhallaCandidates = await awaitWithGrace(
      valhallaPromise,
      orsCandidates.length > 0 ? OPTIONAL_TAIL_GRACE_MS : 4_000,
      [],
    );
    // ORS failed after we counted on it: the backup carries the whole answer.
    if (
      orsCandidates.length === 0 &&
      valhallaCandidates.length < routeRequest.maxAlternatives
    ) {
      const fuller = await fetchValhallaRoutes(
        valhallaPoints,
        routeRequest.mode,
        enrichmentController.signal,
        { alternates: backupAlternates, idPrefix: 'quiet', gate: valhallaGate },
      );
      if (fuller.length > 0) valhallaCandidates = fuller;
    }
  }
  if (orsCandidates.length === 0 && valhallaCandidates.length === 0) {
    finish();
    background(count(env, 'busy'));
    return failure('Routes are busy right now.', 'busy', 503, {
      'retry-after': '30',
    });
  }
  if (orsCandidates.length === 0) background(count(env, 'backup'));

  const tileData = await awaitWithGrace<TileBundle>(
    tilesPromise,
    TILE_TAIL_GRACE_MS,
    { z: 14, tiles: new Map<string, CorridorTileGrid>() },
  );

  const pool = [...orsCandidates, ...valhallaCandidates];
  const initialDeduped = selectDiverseCandidates(pool, pool.length);
  const deduped = await maybeAddParkDetour(
    routeRequest,
    env,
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
  );
  finish();

  // Name only the providers whose routes are in the answer.
  const attribution = [
    selected.some((item) => item.candidate.provider === 'ors')
      ? orsAttribution
      : null,
    selected.some((item) => item.candidate.provider === 'valhalla')
      ? 'Valhalla'
      : null,
  ]
    .filter(Boolean)
    .join(' · ');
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
  // Only cache answers where every route was rated, so a temporary gap isn't handed to everyone.
  if (enriched.every((route) => route.pollution.pm25 !== null)) {
    responseCache.set(cacheKey, payloadJson);
    background(
      sharedPut('answer', cacheKey, payloadJson, ANSWER_SHARED_SECONDS),
    );
  }
  return jsonResponse(payloadJson);
};
