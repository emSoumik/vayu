import {
  classifyRouteOptions,
  computeRouteEnvironment,
  deriveRouteMapData,
  sampleCorridorTiles,
  sampleRouteEvenly,
  scoreRoutePollution,
  selectDiverseCandidates,
  type CorridorTileMetrics,
  type MapDataSample,
  type RouteCoordinate,
  type RouteOption,
  type RoutePoint,
  type RouteTravelMode,
} from '../app/lib/routes';
import type { AirMonitor } from '../app/lib/air/monitors';
import { getObservedAirMonitors } from '../../functions/api/air-monitors';
import { haversineKm, isFiniteNumber, nonEmptyString } from './http';
import {
  clearOpenMeteoGridCache,
  loadModelledCells,
  mergeAirContext,
  prefetchOpenMeteoCells,
  type OpenMeteoCell,
} from './openMeteoGrid';
import {
  clearCorridorTileCache,
  loadCorridorTiles,
  type TileBundle,
} from './corridorTiles';
import type { RouteCandidate } from './routeProviders';

export { loadCorridorTiles, prefetchOpenMeteoCells };
export type { OpenMeteoCell, TileBundle };

export interface SelectedCandidate {
  candidate: RouteCandidate;
  tileMetrics: CorridorTileMetrics | null;
}

interface FreshMonitor {
  id: string;
  latitude: number;
  longitude: number;
  pm25: number;
  measuredAt: string;
  freshnessWeight: number;
}

const OBSERVED_RADIUS_KM = 15;
const OBSERVED_LAT_DELTA = OBSERVED_RADIUS_KM / 111.0;
const OBSERVED_FRESHNESS_MS = 90 * 60 * 1000;
const MAX_ROUTE_SAMPLES = 12;
const MAP_DATA_TTL_MS = 15 * 60 * 1000;

export function clearEnrichmentCache(): void {
  clearOpenMeteoGridCache();
  clearCorridorTileCache();
}

export async function loadObservedMonitors(
  center: RoutePoint,
  signal: AbortSignal,
  apiKey?: string,
): Promise<AirMonitor[]> {
  if (!apiKey) return [];
  try {
    return await getObservedAirMonitors({
      latitude: center.latitude,
      longitude: center.longitude,
      radiusKm: 100,
      apiKey,
      signal,
    });
  } catch {
    return [];
  }
}

function prepareFreshMonitors(
  monitors: readonly AirMonitor[],
  now: number,
): FreshMonitor[] {
  const fresh: FreshMonitor[] = [];
  for (const monitor of monitors) {
    if (monitor.stale) continue;
    const measurement = monitor.pollutants['PM2.5'] ?? monitor.pollutants.pm2_5;
    const measuredAt = monitor.measuredAt;
    if (
      !measurement ||
      !isFiniteNumber(measurement.concentration) ||
      measurement.concentration < 0 ||
      !nonEmptyString(measuredAt)
    ) {
      continue;
    }
    const measuredAtMs = Date.parse(measuredAt);
    const ageMs = now - measuredAtMs;
    if (
      !Number.isFinite(measuredAtMs) ||
      ageMs < 0 ||
      ageMs > OBSERVED_FRESHNESS_MS
    ) {
      continue;
    }
    fresh.push({
      id: monitor.id,
      latitude: monitor.latitude,
      longitude: monitor.longitude,
      pm25: measurement.concentration,
      measuredAt,
      freshnessWeight: 1 / (1 + ageMs / 3_600_000 / 3),
    });
  }
  return fresh;
}

function observedFor(
  point: RouteCoordinate,
  monitors: readonly FreshMonitor[],
): { pm25: number; measuredAt: string; monitorIds: string[] } | null {
  if (monitors.length === 0) return null;
  const lngDelta =
    OBSERVED_RADIUS_KM /
    (111.32 * Math.max(0.01, Math.cos((point[1] * Math.PI) / 180)));
  let totalWeight = 0;
  let weightedPm25 = 0;
  let newestMeasuredAt = '';
  const monitorIds: string[] = [];

  for (const monitor of monitors) {
    if (
      Math.abs(monitor.latitude - point[1]) > OBSERVED_LAT_DELTA ||
      Math.abs(monitor.longitude - point[0]) > lngDelta
    ) {
      continue;
    }
    const distance = haversineKm(
      point[1],
      point[0],
      monitor.latitude,
      monitor.longitude,
    );
    if (distance > OBSERVED_RADIUS_KM) continue;
    const weight = (1 / (1 + distance) ** 2) * monitor.freshnessWeight;
    totalWeight += weight;
    weightedPm25 += monitor.pm25 * weight;
    if (monitor.measuredAt > newestMeasuredAt)
      newestMeasuredAt = monitor.measuredAt;
    monitorIds.push(monitor.id);
  }
  if (totalWeight <= 0 || monitorIds.length === 0) return null;
  return {
    pm25: weightedPm25 / totalWeight,
    measuredAt: newestMeasuredAt,
    monitorIds,
  };
}

function sampleTilesFor(
  candidate: RouteCandidate,
  tileData: TileBundle,
): CorridorTileMetrics | null {
  return tileData.tiles.size > 0
    ? sampleCorridorTiles(candidate.geometry, tileData.tiles, tileData.z)
    : null;
}

/**
 * Picks up to `maxCount` distinct routes, keeping the greenest/lowest-highway
 * option and the fastest option, and attaches pre-sampled corridor tile metrics
 * so enrichment never samples the tile raster twice.
 */
export function pickBestDiverseRoutes(
  candidates: readonly RouteCandidate[],
  maxCount: number,
  tileData: TileBundle,
  mode: RouteTravelMode,
): SelectedCandidate[] {
  const deduped = selectDiverseCandidates(candidates, candidates.length);
  const attach = (candidate: RouteCandidate): SelectedCandidate => ({
    candidate,
    tileMetrics: sampleTilesFor(candidate, tileData),
  });
  if (deduped.length <= maxCount) return deduped.map(attach);
  if (maxCount === 1) return [attach(deduped[0])];

  const scored = deduped.map((candidate) => {
    const tileMetrics = sampleTilesFor(candidate, tileData);
    const env = computeRouteEnvironment({
      ambientPm25: null,
      tileMetrics,
      roadProfile: candidate.roadProfile,
      airContext: null,
      mode,
    });
    return { candidate, tileMetrics, greenScore: env?.greenScore ?? 50 };
  });

  const chosen: SelectedCandidate[] = [];
  const add = (item: SelectedCandidate) => {
    if (!chosen.some((c) => c.candidate === item.candidate)) {
      chosen.push({ candidate: item.candidate, tileMetrics: item.tileMetrics });
    }
  };

  const greenest = scored.reduce((best, cur) =>
    cur.greenScore > best.greenScore ||
    (cur.greenScore === best.greenScore &&
      cur.candidate.durationSeconds < best.candidate.durationSeconds)
      ? cur
      : best,
  );
  const fastest = scored.reduce((best, cur) =>
    cur.candidate.durationSeconds < best.candidate.durationSeconds ? cur : best,
  );
  add(greenest);
  add(fastest);

  const byGreen = [...scored].sort(
    (a, b) =>
      b.greenScore - a.greenScore ||
      a.candidate.durationSeconds - b.candidate.durationSeconds,
  );
  for (const item of byGreen) {
    if (chosen.length >= maxCount) break;
    add(item);
  }
  return chosen;
}

function baseRouteOption(candidate: RouteCandidate): RouteOption {
  return {
    id: candidate.id,
    name: candidate.name,
    geometry: candidate.geometry,
    durationSeconds: candidate.durationSeconds,
    distanceMeters: candidate.distanceMeters,
    durationMinutes: Math.max(1, Math.round(candidate.durationSeconds / 60)),
    distanceKm: Math.round((candidate.distanceMeters / 1000) * 10) / 10,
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
    attribution: candidate.attribution,
  };
}

export async function enrichCandidates(
  selected: readonly SelectedCandidate[],
  mode: RouteTravelMode,
  signal: AbortSignal,
  monitorsPromise: Promise<AirMonitor[]>,
  prefetchedOpenMeteo?: ReadonlyMap<string, OpenMeteoCell | null>,
): Promise<RouteOption[]> {
  const samples = selected.map(({ candidate }) =>
    sampleRouteEvenly(candidate.geometry, MAX_ROUTE_SAMPLES),
  );
  const allPoints = samples.flatMap((routeSamples) =>
    routeSamples.map((sample) => sample.coordinate),
  );
  const [monitors, modelledCells] = await Promise.all([
    monitorsPromise,
    loadModelledCells(allPoints, signal, prefetchedOpenMeteo),
  ]);

  const now = Date.now();
  const freshMonitors = prepareFreshMonitors(monitors, now);
  const generatedAtIso = new Date(now).toISOString();
  const expiresAt = new Date(now + MAP_DATA_TTL_MS).toISOString();

  let modelIndex = 0;
  const scored = selected.map(({ candidate, tileMetrics }, routeIndex) => {
    const route = baseRouteOption(candidate);
    const routeSamples = samples[routeIndex];
    const routeCells: Array<OpenMeteoCell | null> = [];
    const sampleInputs = routeSamples.map((sample) => {
      const observed = observedFor(sample.coordinate, freshMonitors);
      const cell = modelledCells[modelIndex++] ?? null;
      routeCells.push(cell);
      return {
        weight: route.durationSeconds * sample.weight,
        observed,
        modelled: cell ? { pm25: cell.pm25, timestamp: cell.timestamp } : null,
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
    const environment = computeRouteEnvironment({
      ambientPm25: pollution.pm25,
      tileMetrics,
      roadProfile: candidate.roadProfile,
      airContext: mergeAirContext(routeCells),
      mode,
    });
    return {
      ...route,
      pollution,
      mapData,
      ...(environment ? { environment } : {}),
    };
  });
  return classifyRouteOptions(scored);
}
