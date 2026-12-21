import { approxMeters, type CorridorTileMetrics } from './corridorMvt';
import { sampleRouteEvenly } from './sampling';
import type {
  RouteAirContext,
  RouteCoordinate,
  RouteEnvironment,
  RouteEnvironmentSource,
  RouteHighlight,
  RouteTravelMode,
} from './types';

export interface OrsSummaryItem {
  readonly value?: unknown;
  readonly distance?: unknown;
  readonly amount?: unknown;
}

export interface OrsExtras {
  readonly waytype?: { readonly summary?: readonly OrsSummaryItem[] };
  readonly waycategory?: { readonly summary?: readonly OrsSummaryItem[] };
  readonly surface?: { readonly summary?: readonly OrsSummaryItem[] };
  readonly steepness?: { readonly summary?: readonly OrsSummaryItem[] };
}

export interface OrsRoadProfile {
  readonly highwayRatio: number;
  readonly quietWayRatio: number;
  readonly dedicatedPathRatio: number;
  readonly unpavedRatio: number;
  readonly steepRatio: number;
  readonly ascentMeters: number | null;
}

const HIGHWAY_WAYTYPES = new Set([1, 2]);
const DEDICATED_PATH_WAYTYPES = new Set([4, 5, 6, 7]);
const QUIET_WAYTYPES = new Set([3, 4, 5, 6, 7]);
const UNPAVED_SURFACES = new Set([5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 16]);

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const round2 = (value: number): number => Math.round(value * 100) / 100;
const round1 = (value: number): number => Math.round(value * 10) / 10;

function ratioFromSummary(
  items: readonly OrsSummaryItem[] | undefined,
  totalDistance: number,
  match: (value: number) => boolean,
): number {
  if (!Array.isArray(items) || items.length === 0) return 0;
  let matchedDistance = 0;
  let matchedAmount = 0;
  let hasDistance = false;
  for (const item of items) {
    if (typeof item?.value !== 'number' || !Number.isFinite(item.value))
      continue;
    if (!match(item.value)) continue;
    if (typeof item.distance === 'number' && Number.isFinite(item.distance)) {
      matchedDistance += item.distance;
      hasDistance = true;
    } else if (
      typeof item.amount === 'number' &&
      Number.isFinite(item.amount)
    ) {
      matchedAmount += item.amount;
    }
  }
  if (hasDistance && totalDistance > 0) {
    return clamp(matchedDistance / totalDistance, 0, 1);
  }
  return clamp(matchedAmount / 100, 0, 1);
}

/** Extracts road-class, surface dust, and uphill steepness ratios from ORS `extra_info`. */
export function parseOrsRoadProfile(
  extras: OrsExtras | undefined,
  distanceMeters: number,
  ascentMeters?: unknown,
): OrsRoadProfile | null {
  const hasAny =
    Array.isArray(extras?.waytype?.summary) ||
    Array.isArray(extras?.surface?.summary) ||
    Array.isArray(extras?.waycategory?.summary) ||
    Array.isArray(extras?.steepness?.summary) ||
    (typeof ascentMeters === 'number' && Number.isFinite(ascentMeters));
  if (!hasAny) return null;

  const waytypeHighway = ratioFromSummary(
    extras?.waytype?.summary,
    distanceMeters,
    (v) => HIGHWAY_WAYTYPES.has(v),
  );
  const waycatHighway = ratioFromSummary(
    extras?.waycategory?.summary,
    distanceMeters,
    (v) => (v & 1) !== 0,
  );
  const dedicatedPathRatio = ratioFromSummary(
    extras?.waytype?.summary,
    distanceMeters,
    (v) => DEDICATED_PATH_WAYTYPES.has(v),
  );
  const quietWayRatio = ratioFromSummary(
    extras?.waytype?.summary,
    distanceMeters,
    (v) => QUIET_WAYTYPES.has(v),
  );
  const surfaceUnpaved = ratioFromSummary(
    extras?.surface?.summary,
    distanceMeters,
    (v) => UNPAVED_SURFACES.has(v),
  );
  const waycatUnpaved = ratioFromSummary(
    extras?.waycategory?.summary,
    distanceMeters,
    (v) => (v & 8) !== 0,
  );
  const constructionRatio = ratioFromSummary(
    extras?.waytype?.summary,
    distanceMeters,
    (v) => v === 10,
  );
  const steepRatio = ratioFromSummary(
    extras?.steepness?.summary,
    distanceMeters,
    (v) => v >= 2,
  );

  return {
    highwayRatio: clamp(Math.max(waytypeHighway, waycatHighway), 0, 1),
    quietWayRatio,
    dedicatedPathRatio,
    unpavedRatio: clamp(
      Math.max(surfaceUnpaved, waycatUnpaved) + constructionRatio,
      0,
      1,
    ),
    steepRatio,
    ascentMeters:
      typeof ascentMeters === 'number' &&
      Number.isFinite(ascentMeters) &&
      ascentMeters >= 0
        ? Math.round(ascentMeters)
        : null,
  };
}

export interface RouteEnvironmentInput {
  readonly ambientPm25: number | null;
  readonly tileMetrics: CorridorTileMetrics | null;
  readonly roadProfile: OrsRoadProfile | null;
  readonly airContext: RouteAirContext | null;
  readonly mode: RouteTravelMode;
}

function buildHighlights(metrics: {
  hasTileData: boolean;
  hasRoadData: boolean;
  greenCoverRatio: number;
  treeCanopyRatio: number;
  highwayRatio: number;
  quietWayRatio: number;
  waterRatio: number;
  unpavedRatio: number;
  ascentMeters: number | null;
  steepRatio: number;
  uvIndex: number | null;
}): RouteHighlight[] {
  const highlights: RouteHighlight[] = [];
  if (metrics.hasTileData) {
    if (metrics.treeCanopyRatio >= 0.14) highlights.push('trees');
    else if (metrics.greenCoverRatio >= 0.22) highlights.push('parks');
    if (
      metrics.uvIndex !== null &&
      metrics.uvIndex >= 6 &&
      metrics.greenCoverRatio >= 0.25
    ) {
      highlights.push('high-uv-shade');
    }
  }
  if (metrics.hasRoadData) {
    if (metrics.highwayRatio <= 0.15) highlights.push('avoids-highways');
    else if (metrics.highwayRatio >= 0.42) highlights.push('busy-roads');
    if (
      metrics.quietWayRatio >= 0.55 &&
      !highlights.includes('avoids-highways')
    ) {
      highlights.push('quiet-paths');
    }
  }
  if (metrics.hasTileData && metrics.waterRatio >= 0.12)
    highlights.push('waterfront');
  if (metrics.unpavedRatio >= 0.18) highlights.push('unpaved-dust');
  if (
    metrics.steepRatio >= 0.15 ||
    (metrics.ascentMeters !== null && metrics.ascentMeters >= 80)
  ) {
    highlights.push('steep-climb');
  } else if (
    metrics.ascentMeters !== null &&
    metrics.ascentMeters <= 20 &&
    metrics.steepRatio < 0.05
  ) {
    highlights.push('flat');
  }
  return highlights.slice(0, 3);
}

/**
 * Combines real OSM vector-tile corridor layers, ORS waytype/surface/steepness,
 * and Open-Meteo multi-pollutant context into a transparent exposure profile.
 */
export function computeRouteEnvironment(
  input: RouteEnvironmentInput,
): RouteEnvironment | null {
  const { ambientPm25, tileMetrics, roadProfile, airContext, mode } = input;
  const sources: RouteEnvironmentSource[] = [];
  if (tileMetrics) sources.push('osm-tiles');
  if (roadProfile) sources.push('ors-waytype');
  const hasContext =
    airContext !== null &&
    (airContext.pm10 !== null ||
      airContext.no2 !== null ||
      airContext.ozone !== null ||
      airContext.uvIndex !== null);
  if (hasContext) sources.push('open-meteo-context');
  if (sources.length === 0) return null;

  const greenCoverRatio = round2(tileMetrics?.greenCoverRatio ?? 0);
  const treeCanopyRatio = round2(tileMetrics?.treeCanopyRatio ?? 0);
  const waterRatio = round2(tileMetrics?.waterRatio ?? 0);
  const hotspotRatio = round2(tileMetrics?.hotspotRatio ?? 0);
  const highwayRatio = round2(
    tileMetrics && roadProfile
      ? Math.max(tileMetrics.highwayRatio, roadProfile.highwayRatio)
      : (tileMetrics?.highwayRatio ?? roadProfile?.highwayRatio ?? 0),
  );
  const rawQuiet =
    tileMetrics && roadProfile
      ? Math.max(tileMetrics.quietWayRatio, roadProfile.quietWayRatio)
      : (roadProfile?.quietWayRatio ?? tileMetrics?.quietWayRatio ?? 0);
  // A sidewalk directly along a multi-lane arterial is not a quiet corridor.
  const quietWayRatio = round2(clamp(rawQuiet - highwayRatio * 0.85, 0, 1));
  const unpavedRatio = round2(roadProfile?.unpavedRatio ?? 0);
  const steepRatio = round2(roadProfile?.steepRatio ?? 0);
  const ascentMeters = roadProfile?.ascentMeters ?? null;

  const no2Multiplier =
    airContext?.no2 !== null && airContext !== null && airContext.no2 > 30
      ? 1.2
      : 1;
  const dustMultiplier =
    airContext?.pm10 !== null && airContext !== null && airContext.pm10 > 50
      ? 1.25
      : 1;
  const climbWeight = mode === 'cycle' ? 0.08 : 0.05;

  const highwayPenalty = highwayRatio * 0.16 * no2Multiplier;
  const hotspotPenalty = hotspotRatio * 0.1;
  const dustPenalty = unpavedRatio * 0.08 * dustMultiplier;
  const climbPenalty =
    steepRatio * climbWeight +
    (ascentMeters !== null && ascentMeters > 20
      ? clamp((ascentMeters - 20) / 350, 0, 0.05)
      : 0);

  const greenBonus = Math.min(
    0.14,
    greenCoverRatio * 0.1 + treeCanopyRatio * 0.08,
  );
  const quietBonus = quietWayRatio * 0.05;
  const waterBonus = waterRatio * 0.03;

  const rawFactor =
    1 +
    highwayPenalty +
    hotspotPenalty +
    dustPenalty +
    climbPenalty -
    greenBonus -
    quietBonus -
    waterBonus;
  const exposureFactor = round2(clamp(rawFactor, 0.78, 1.28));
  const adjustedPm25 =
    ambientPm25 === null ? null : round1(ambientPm25 * exposureFactor);

  const greenScore = Math.round(
    clamp(
      52 +
        greenCoverRatio * 28 +
        treeCanopyRatio * 14 +
        quietWayRatio * 14 +
        waterRatio * 8 -
        highwayRatio * 36 -
        hotspotRatio * 18 -
        unpavedRatio * 14 -
        steepRatio * 10,
      0,
      100,
    ),
  );

  const context: RouteAirContext = airContext ?? {
    pm10: null,
    no2: null,
    ozone: null,
    uvIndex: null,
  };

  return {
    greenScore,
    greenCoverRatio,
    treeCanopyRatio,
    highwayRatio,
    quietWayRatio,
    waterRatio,
    unpavedRatio,
    hotspotRatio,
    ascentMeters,
    steepRatio,
    exposureFactor,
    adjustedPm25,
    context,
    highlights: buildHighlights({
      hasTileData: tileMetrics !== null,
      hasRoadData: tileMetrics !== null || roadProfile !== null,
      greenCoverRatio,
      treeCanopyRatio,
      highwayRatio,
      quietWayRatio,
      waterRatio,
      unpavedRatio,
      ascentMeters,
      steepRatio,
      uvIndex: context.uvIndex,
    }),
    sources,
  };
}

function readPolylineDelta(
  encoded: string,
  cursor: { index: number },
): number | null {
  let shift = 0;
  let result = 0;
  let byte = 0;
  do {
    if (cursor.index >= encoded.length) return null;
    byte = encoded.charCodeAt(cursor.index++) - 63;
    result |= (byte & 0x1f) << shift;
    shift += 5;
  } while (byte >= 0x20);
  return result & 1 ? ~(result >> 1) : result >> 1;
}

/** Decodes a Google/Valhalla encoded polyline string into GeoJSON [lng, lat] coordinates. */
export function decodePolyline(
  encoded: string,
  precision = 6,
): RouteCoordinate[] {
  const factor = 10 ** precision;
  const coords: RouteCoordinate[] = [];
  const cursor = { index: 0 };
  let lat = 0;
  let lng = 0;

  while (cursor.index < encoded.length) {
    const dLat = readPolylineDelta(encoded, cursor);
    if (dLat === null) return coords;
    const dLng = readPolylineDelta(encoded, cursor);
    if (dLng === null) return coords;
    lat += dLat;
    lng += dLng;

    const latitude = lat / factor;
    const longitude = lng / factor;
    if (
      Number.isFinite(latitude) &&
      Number.isFinite(longitude) &&
      latitude >= -90 &&
      latitude <= 90 &&
      longitude >= -180 &&
      longitude <= 180
    ) {
      coords.push([longitude, latitude]);
    }
  }
  return coords;
}

function overlapRatioFromSamples(
  sa: readonly { coordinate: RouteCoordinate }[],
  sb: readonly { coordinate: RouteCoordinate }[],
  thresholdMeters = 85,
): number {
  if (sa.length === 0 || sb.length === 0) return 0;
  let close = 0;
  for (const pa of sa) {
    let minD = Infinity;
    for (const pb of sb) {
      const d = approxMeters(pa.coordinate, pb.coordinate);
      if (d < minD) minD = d;
      if (minD <= thresholdMeters) break;
    }
    if (minD <= thresholdMeters) close += 1;
  }
  return close / sa.length;
}

/** Estimates spatial overlap (0–1) between two routes via 16 evenly-spaced corridor probes. */
export function routeOverlapRatio(
  a: readonly RouteCoordinate[],
  b: readonly RouteCoordinate[],
  thresholdMeters = 85,
): number {
  return overlapRatioFromSamples(
    sampleRouteEvenly(a, 16),
    sampleRouteEvenly(b, 16),
    thresholdMeters,
  );
}

export interface DiverseCandidate {
  readonly geometry: readonly RouteCoordinate[];
  readonly distanceMeters: number;
  readonly durationSeconds: number;
  readonly richness: number;
  readonly provider?: string;
}

/**
 * Deduplicates near-identical corridors and drops unreasonable detours (>1.38× shortest),
 * returning up to `maxCount` distinct road options.
 */
export function selectDiverseCandidates<T extends DiverseCandidate>(
  candidates: readonly T[],
  maxCount: number,
): T[] {
  if (candidates.length <= 1 || maxCount <= 1) {
    return candidates.slice(0, maxCount);
  }
  const minDistance = Math.min(...candidates.map((c) => c.distanceMeters));
  const reasonable = candidates.filter(
    (c) => c.distanceMeters <= minDistance * 1.38,
  );
  const pool = reasonable.length > 0 ? reasonable : [...candidates];
  const samples = new Map<T, readonly { coordinate: RouteCoordinate }[]>();
  for (const candidate of pool) {
    samples.set(candidate, sampleRouteEvenly(candidate.geometry, 16));
  }

  // Keep highest-richness route first when two providers return the same corridor.
  const deduped: T[] = [];
  for (const candidate of pool) {
    const candidateSamples = samples.get(candidate)!;
    const duplicateIndex = deduped.findIndex((existing) => {
      const sameProvider =
        candidate.provider !== undefined &&
        candidate.provider === existing.provider;
      const threshold = sameProvider ? 0.97 : 0.82;
      return (
        overlapRatioFromSamples(candidateSamples, samples.get(existing)!) >=
        threshold
      );
    });
    if (duplicateIndex < 0) {
      deduped.push(candidate);
    } else if (candidate.richness > deduped[duplicateIndex].richness) {
      deduped[duplicateIndex] = candidate;
    }
  }
  return deduped.slice(0, maxCount);
}
