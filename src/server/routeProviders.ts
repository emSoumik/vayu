import {
  decodePolyline,
  parseOrsRoadProfile,
  type OrsExtras,
  type OrsRoadProfile,
  type RouteCoordinate,
  type RoutePoint,
  type RouteTravelMode,
} from '../app/lib/routes';
import {
  TtlCache,
  fetchJsonWithTimeout,
  isFiniteNumber,
  isValidLatLng,
  nonEmptyString,
} from './http';

interface OrsFeature {
  geometry?: { type?: unknown; coordinates?: unknown };
  properties?: {
    ascent?: unknown;
    summary?: { duration?: unknown; distance?: unknown; ascent?: unknown };
    extras?: OrsExtras;
  };
}

export interface OrsResponse {
  features?: unknown;
  metadata?: { attribution?: unknown };
}

interface ValhallaTrip {
  summary?: { time?: unknown; length?: unknown };
  legs?: Array<{ shape?: unknown }>;
}

interface ValhallaResponse {
  trip?: ValhallaTrip;
  alternates?: Array<{ trip?: ValhallaTrip }>;
}

export interface RouteCandidate {
  id: string;
  name: string;
  geometry: RouteCoordinate[];
  durationSeconds: number;
  distanceMeters: number;
  attribution: string;
  provider: 'ors' | 'valhalla';
  roadProfile: OrsRoadProfile | null;
  richness: number;
}

// api.openrouteservice.org was retired (410 Gone) on 2026-11-24; the same key works on HeiGIT's host.
const ORS_BASE_URL = 'https://api.heigit.org/openrouteservice/v2/directions';
const VALHALLA_URL = 'https://valhalla1.openstreetmap.de/route';
const ORS_ALTERNATIVES_TIMEOUT_MS = 6_000;
const ORS_SINGLE_TIMEOUT_MS = 12_000;
const VALHALLA_TIMEOUT_MS = 3_000;

export const orsResponseCache = new TtlCache<OrsResponse>(10 * 60 * 1000, 100);

export function clearRouteProviderCache(): void {
  orsResponseCache.clear();
}

export function orsDirectionsUrl(mode: RouteTravelMode): string {
  const profile = mode === 'walk' ? 'foot-walking' : 'cycling-regular';
  return `${ORS_BASE_URL}/${profile}/geojson`;
}

function parseCoordinate(value: unknown): RouteCoordinate | null {
  if (!Array.isArray(value) || value.length < 2) return null;
  const [longitude, latitude] = value;
  return isFiniteNumber(longitude) &&
    isFiniteNumber(latitude) &&
    isValidLatLng(latitude, longitude)
    ? [longitude, latitude]
    : null;
}

export function normaliseOrsFeatures(
  payload: OrsResponse,
  attribution: string,
  idPrefix = 'ors',
): RouteCandidate[] {
  if (!Array.isArray(payload.features)) return [];
  const candidates: RouteCandidate[] = [];
  for (let index = 0; index < payload.features.length; index += 1) {
    const feature = payload.features[index];
    if (!feature || typeof feature !== 'object' || Array.isArray(feature))
      continue;
    const candidate = feature as OrsFeature;
    const geometry = candidate.geometry;
    const summary = candidate.properties?.summary;
    if (
      geometry?.type !== 'LineString' ||
      !Array.isArray(geometry.coordinates)
    ) {
      continue;
    }
    const parsed = geometry.coordinates.map(parseCoordinate);
    // Never reconnect vertices around a corrupt point: reject the entire feature instead.
    if (parsed.some((value) => value === null)) continue;
    const coordinates = parsed as RouteCoordinate[];
    if (
      coordinates.length < 2 ||
      !isFiniteNumber(summary?.duration) ||
      summary.duration <= 0 ||
      !isFiniteNumber(summary?.distance) ||
      summary.distance <= 0
    ) {
      continue;
    }
    const roadProfile = parseOrsRoadProfile(
      candidate.properties?.extras,
      summary.distance,
      candidate.properties?.ascent ?? summary.ascent,
    );
    candidates.push({
      id: `${idPrefix}-${index + 1}`,
      name: `Road route ${index + 1}`,
      geometry: coordinates,
      durationSeconds: Math.round(summary.duration),
      distanceMeters: Math.round(summary.distance),
      attribution,
      provider: 'ors',
      roadProfile,
      richness: roadProfile ? 2 : 1,
    });
  }
  return candidates;
}

function buildOrsBody(
  coordinates: RouteCoordinate[],
  withAlternatives: boolean,
  maxAlternatives: number,
): string {
  return JSON.stringify({
    coordinates,
    instructions: false,
    elevation: true,
    extra_info: ['waytype', 'surface', 'waycategory', 'steepness'],
    // ORS rejects target_count 1 with a 500, so only ask for alternatives when >1.
    ...(withAlternatives && maxAlternatives > 1
      ? {
          alternative_routes: {
            target_count: maxAlternatives,
            share_factor: 0.7,
            weight_factor: 1.6,
          },
        }
      : {}),
  });
}

export type OrsResult = {
  response: Response;
  payload: OrsResponse | null;
} | null;

/** `takeSlot` is asked before every real call, the retry included; when it says no, no call is made. */
export async function fetchOrsPayload(
  orsUrl: string,
  apiKey: string,
  coordinates: RouteCoordinate[],
  maxAlternatives: number,
  signal: AbortSignal,
  takeSlot: () => Promise<boolean>,
): Promise<OrsResult> {
  const callOrs = (withAlternatives: boolean, timeoutMs: number) =>
    fetchJsonWithTimeout<OrsResponse>(
      orsUrl,
      {
        method: 'POST',
        headers: {
          authorization: apiKey,
          'content-type': 'application/json',
          accept: 'application/geo+json, application/json',
        },
        signal,
        body: buildOrsBody(coordinates, withAlternatives, maxAlternatives),
      },
      timeoutMs,
    );

  if (maxAlternatives > 1) {
    try {
      if (!(await takeSlot())) return null;
      const candidate = await callOrs(true, ORS_ALTERNATIVES_TIMEOUT_MS);
      if (candidate.response.ok && candidate.payload) return candidate;
      // Auth and quota errors, and "no road near this point" (404), hit the single-route call too; skip the doomed retry.
      if (
        candidate.response.status === 404 ||
        candidate.response.status === 401 ||
        candidate.response.status === 403 ||
        candidate.response.status === 429
      ) {
        return candidate;
      }
    } catch {
      if (signal.aborted) return null;
    }
  }
  try {
    if (!(await takeSlot())) return null;
    return await callOrs(false, ORS_SINGLE_TIMEOUT_MS);
  } catch {
    return null;
  }
}

function normaliseValhallaTrip(
  trip: ValhallaTrip | undefined,
  id: string,
  name: string,
): RouteCandidate | null {
  const time = trip?.summary?.time;
  const lengthKm = trip?.summary?.length;
  const legs = trip?.legs;
  if (
    !isFiniteNumber(time) ||
    time <= 0 ||
    !isFiniteNumber(lengthKm) ||
    lengthKm <= 0 ||
    !Array.isArray(legs) ||
    legs.length === 0
  ) {
    return null;
  }

  const coordinates: RouteCoordinate[] = [];
  for (const leg of legs) {
    if (!nonEmptyString(leg?.shape)) return null;
    const decoded = decodePolyline(leg.shape, 6);
    if (decoded.length < 2) return null;
    const startIdx = coordinates.length > 0 ? 1 : 0;
    for (let i = startIdx; i < decoded.length; i += 1) {
      coordinates.push(decoded[i]);
    }
  }
  if (coordinates.length < 2) return null;

  return {
    id,
    name,
    geometry: coordinates,
    durationSeconds: Math.round(time),
    distanceMeters: Math.round(lengthKm * 1000),
    attribution: 'Valhalla · OpenStreetMap',
    provider: 'valhalla',
    roadProfile: null,
    richness: 1,
  };
}

export async function fetchValhallaRoutes(
  points: readonly RoutePoint[],
  mode: RouteTravelMode,
  signal: AbortSignal,
  opts: {
    alternates?: number;
    idPrefix: string;
    /** Asked before the call; when it says no, nothing is sent. */
    gate?: () => Promise<boolean>;
  },
): Promise<RouteCandidate[]> {
  const costing = mode === 'walk' ? 'pedestrian' : 'bicycle';
  const costingOptions =
    mode === 'walk'
      ? {
          pedestrian: {
            walkway_factor: 0.3,
            sidewalk_factor: 0.5,
            use_roads: 0.05,
            use_tracks: 0.9,
            use_living_streets: 1.0,
          },
        }
      : {
          bicycle: {
            use_roads: 0.05,
            use_hills: 0.15,
            avoid_bad_surfaces: 0.8,
            bicycle_type: 'City',
          },
        };

  try {
    if (opts.gate && !(await opts.gate())) return [];
    const { response, payload } = await fetchJsonWithTimeout<ValhallaResponse>(
      VALHALLA_URL,
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          accept: 'application/json',
        },
        signal,
        body: JSON.stringify({
          locations: points.map((p) => ({ lat: p.latitude, lon: p.longitude })),
          costing,
          costing_options: costingOptions,
          ...(opts.alternates ? { alternates: opts.alternates } : {}),
          directions_type: 'none',
        }),
      },
      VALHALLA_TIMEOUT_MS,
    );
    if (!response.ok || !payload) return [];
    const candidates: RouteCandidate[] = [];
    const primary = normaliseValhallaTrip(
      payload.trip,
      `${opts.idPrefix}-1`,
      'Quiet corridor route',
    );
    if (primary) candidates.push(primary);
    for (const [idx, alt] of (payload.alternates ?? []).entries()) {
      const parsed = normaliseValhallaTrip(
        alt?.trip,
        `${opts.idPrefix}-${idx + 2}`,
        `Quiet alternative ${idx + 1}`,
      );
      if (parsed) candidates.push(parsed);
    }
    return candidates;
  } catch {
    return [];
  }
}
