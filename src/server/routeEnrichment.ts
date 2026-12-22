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
  type RouteOption,
  type RouteTravelMode,
} from '../app/lib/routes';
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

const MAX_ROUTE_SAMPLES = 12;
const MAP_DATA_TTL_MS = 15 * 60 * 1000;

export function clearEnrichmentCache(): void {
  clearOpenMeteoGridCache();
  clearCorridorTileCache();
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
      modelledSampleCount: 0,
      unratedSampleCount: 0,
      timestamps: { modelledAt: null },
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
  prefetchedOpenMeteo?: ReadonlyMap<string, OpenMeteoCell | null>,
): Promise<RouteOption[]> {
  const samples = selected.map(({ candidate }) =>
    sampleRouteEvenly(candidate.geometry, MAX_ROUTE_SAMPLES),
  );
  const allPoints = samples.flatMap((routeSamples) =>
    routeSamples.map((sample) => sample.coordinate),
  );
  const modelledCells = await loadModelledCells(
    allPoints,
    signal,
    prefetchedOpenMeteo,
  );

  const now = Date.now();
  const generatedAtIso = new Date(now).toISOString();
  const expiresAt = new Date(now + MAP_DATA_TTL_MS).toISOString();

  let modelIndex = 0;
  const scored = selected.map(({ candidate, tileMetrics }, routeIndex) => {
    const route = baseRouteOption(candidate);
    const routeSamples = samples[routeIndex];
    const routeCells: Array<OpenMeteoCell | null> = [];
    const sampleInputs = routeSamples.map((sample) => {
      const cell = modelledCells[modelIndex++] ?? null;
      routeCells.push(cell);
      return {
        weight: route.durationSeconds * sample.weight,
        modelled: cell ? { pm25: cell.pm25, timestamp: cell.timestamp } : null,
      };
    });
    const pollution = scoreRoutePollution(sampleInputs);
    const mapSamples: MapDataSample[] = routeSamples.map((sample, index) => {
      const { modelled: model } = sampleInputs[index];
      return {
        coordinate: sample.coordinate,
        progress: sample.progress,
        weight: sample.weight,
        evidence: {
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
