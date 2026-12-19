import type {
  MapDataCoordinate,
  MapDataCoverage,
  MapDataSample,
  MapDataSegment,
  MapDataSegmentRating,
  MapDataSegmentSummary,
  MapDataSourceMix,
  RouteMapData,
} from './types';

export const MAP_DATA_SCHEMA_VERSION = 1 as const;
export const MAP_DATA_ALGORITHM_VERSION = 'route-samples-v1';

export interface RouteMapDataInput {
  readonly routeId: string;
  readonly geometry: readonly MapDataCoordinate[];
  readonly samples: readonly MapDataSample[];
  readonly generatedAt: string;
  readonly expiresAt: string;
  readonly uncertaintyLevel: RouteMapData['uncertainty']['level'];
  readonly algorithmVersion?: string;
}

function copyCoordinate([
  longitude,
  latitude,
]: MapDataCoordinate): MapDataCoordinate {
  return [longitude, latitude];
}

function sameCoordinate(
  [leftLongitude, leftLatitude]: MapDataCoordinate,
  [rightLongitude, rightLatitude]: MapDataCoordinate,
): boolean {
  return leftLongitude === rightLongitude && leftLatitude === rightLatitude;
}

// This is only used to retain the provider's coordinate polyline. It intentionally
// matches the route sampler's planar distance interpolation; no roads are inferred.
function distance(a: MapDataCoordinate, b: MapDataCoordinate): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

function appendCoordinate(
  coordinates: MapDataCoordinate[],
  coordinate: MapDataCoordinate,
): void {
  if (!coordinates.at(-1) || !sameCoordinate(coordinates.at(-1)!, coordinate))
    coordinates.push(copyCoordinate(coordinate));
}

export function routeDistances(geometry: readonly MapDataCoordinate[]): {
  readonly cumulative: Float64Array;
  readonly total: number;
} {
  const n = geometry.length;
  const cumulative = new Float64Array(n);
  for (let index = 1; index < n; index += 1) {
    cumulative[index] =
      cumulative[index - 1] + distance(geometry[index - 1], geometry[index]);
  }
  return { cumulative, total: n > 0 ? cumulative[n - 1] : 0 };
}

function edgeAtDistance(
  cumulative: ArrayLike<number>,
  length: number,
  travelledDistance: number,
  startEdge: number,
): number {
  let edge = startEdge;
  while (edge < length - 1 && cumulative[edge] < travelledDistance) edge += 1;
  return edge;
}

function interpolateOnEdge(
  geometry: readonly MapDataCoordinate[],
  cumulative: ArrayLike<number>,
  edge: number,
  travelledDistance: number,
): MapDataCoordinate {
  const start = geometry[edge - 1];
  const end = geometry[edge];
  const span = cumulative[edge] - cumulative[edge - 1];
  const ratio =
    span === 0 ? 0 : (travelledDistance - cumulative[edge - 1]) / span;
  return [
    start[0] + (end[0] - start[0]) * ratio,
    start[1] + (end[1] - start[1]) * ratio,
  ];
}

export function coordinateAtDistance(
  geometry: readonly MapDataCoordinate[],
  cumulative: ArrayLike<number>,
  travelledDistance: number,
  hintEdge = 1,
): MapDataCoordinate {
  if (travelledDistance <= 0) return copyCoordinate(geometry[0]);
  const total = cumulative[geometry.length - 1] ?? 0;
  if (travelledDistance >= total) return copyCoordinate(geometry.at(-1)!);
  const edge = edgeAtDistance(
    cumulative,
    geometry.length,
    travelledDistance,
    hintEdge,
  );
  return interpolateOnEdge(geometry, cumulative, edge, travelledDistance);
}

/** Returns the point on the supplied provider polyline at travelled-distance progress. */
export function routeCoordinateAtProgress(
  geometry: readonly MapDataCoordinate[],
  progress: number,
): MapDataCoordinate | null {
  if (geometry.length === 0 || !Number.isFinite(progress)) return null;
  if (geometry.length === 1) return copyCoordinate(geometry[0]);
  const { cumulative, total } = routeDistances(geometry);
  return coordinateAtDistance(
    geometry,
    cumulative,
    Math.max(0, Math.min(1, progress)) * total,
  );
}

function routeSliceWithCursor(
  geometry: readonly MapDataCoordinate[],
  cumulative: ArrayLike<number>,
  startDistance: number,
  endDistance: number,
  cursor: { edge: number },
): readonly MapDataCoordinate[] {
  const n = geometry.length;
  const total = cumulative[n - 1] ?? 0;
  const coordinates: MapDataCoordinate[] = [];

  if (startDistance <= 0) {
    appendCoordinate(coordinates, geometry[0]);
  } else if (startDistance >= total) {
    appendCoordinate(coordinates, geometry[n - 1]);
  } else {
    cursor.edge = edgeAtDistance(cumulative, n, startDistance, cursor.edge);
    appendCoordinate(
      coordinates,
      interpolateOnEdge(geometry, cumulative, cursor.edge, startDistance),
    );
  }

  let vertex = cursor.edge;
  while (vertex < n - 1 && cumulative[vertex] <= startDistance) vertex += 1;
  while (vertex < n - 1 && cumulative[vertex] < endDistance) {
    appendCoordinate(coordinates, geometry[vertex]);
    vertex += 1;
  }

  if (endDistance <= 0) {
    appendCoordinate(coordinates, geometry[0]);
  } else if (endDistance >= total) {
    appendCoordinate(coordinates, geometry[n - 1]);
  } else {
    cursor.edge = edgeAtDistance(
      cumulative,
      n,
      endDistance,
      Math.max(cursor.edge, vertex),
    );
    appendCoordinate(
      coordinates,
      interpolateOnEdge(geometry, cumulative, cursor.edge, endDistance),
    );
  }
  return coordinates;
}

function selectedPm25(sample: MapDataSample): number | null {
  const evidence = sample.evidence;
  if (evidence.selectedSource === 'observed')
    return evidence.observed?.pm25 ?? null;
  if (evidence.selectedSource === 'modelled')
    return evidence.modelled?.pm25 ?? null;
  return null;
}

function ratingForSegments(
  values: readonly (number | null)[],
): MapDataSegmentRating[] {
  const rated = values.filter((value): value is number => value !== null);
  if (rated.length === 0) return values.map(() => 'unrated');
  const lowest = Math.min(...rated);
  const highest = Math.max(...rated);
  // With no meaningful spread, a segment is neither lower nor higher than peers.
  if (lowest === highest)
    return values.map((value) => (value === null ? 'unrated' : 'moderate'));
  const lowerThreshold = lowest + (highest - lowest) / 3;
  const higherThreshold = highest - (highest - lowest) / 3;
  return values.map((value) => {
    if (value === null) return 'unrated';
    if (value <= lowerThreshold) return 'lowest';
    if (value >= higherThreshold) return 'higher';
    return 'moderate';
  });
}

function newestTimestamp(timestamps: readonly string[]): string | null {
  return timestamps.length === 0
    ? null
    : timestamps.reduce((newest, timestamp) =>
        timestamp > newest ? timestamp : newest,
      );
}

function segmentSummary(
  samples: readonly MapDataSample[],
  estimatedPm25: number | null,
): MapDataSegmentSummary {
  let observedSampleCount = 0;
  let modelledSampleCount = 0;
  let unratedSampleCount = 0;
  const sourceIds = new Set<string>();
  const observedTimestamps: string[] = [];
  const modelledTimestamps: string[] = [];
  for (const sample of samples) {
    const evidence = sample.evidence;
    if (evidence.selectedSource === 'observed' && evidence.observed) {
      observedSampleCount += 1;
      evidence.observed.sourceIds.forEach((sourceId) =>
        sourceIds.add(sourceId),
      );
      observedTimestamps.push(evidence.observed.measuredAt);
    } else if (evidence.selectedSource === 'modelled' && evidence.modelled) {
      modelledSampleCount += 1;
      evidence.modelled.sourceIds.forEach((sourceId) =>
        sourceIds.add(sourceId),
      );
      modelledTimestamps.push(evidence.modelled.timestamp);
    } else {
      unratedSampleCount += 1;
    }
  }
  const sourceMix: MapDataSourceMix =
    observedSampleCount > 0 && modelledSampleCount > 0
      ? 'mixed'
      : observedSampleCount > 0
        ? 'observed'
        : modelledSampleCount > 0
          ? 'modelled'
          : 'unrated';
  const timestamps = {
    observedAt: newestTimestamp(observedTimestamps),
    modelledAt: newestTimestamp(modelledTimestamps),
  };
  return {
    estimatedPm25,
    sourceMix,
    sampleCount: samples.length,
    observedSampleCount,
    modelledSampleCount,
    unratedSampleCount,
    sourceIds: [...sourceIds].sort(),
    timestamps,
    validAt: newestTimestamp(
      [timestamps.observedAt, timestamps.modelledAt].filter(
        (timestamp): timestamp is string => timestamp !== null,
      ),
    ),
  };
}

function coverageFor(samples: readonly MapDataSample[]): MapDataCoverage {
  let observedSamples = 0;
  let modelledSamples = 0;
  let unratedSamples = 0;
  let totalWeight = 0;
  let observedWeight = 0;
  let modelledWeight = 0;
  for (const sample of samples) {
    const weight =
      Number.isFinite(sample.weight) && sample.weight > 0 ? sample.weight : 0;
    totalWeight += weight;
    if (sample.evidence.selectedSource === 'observed') {
      observedSamples += 1;
      observedWeight += weight;
    } else if (sample.evidence.selectedSource === 'modelled') {
      modelledSamples += 1;
      modelledWeight += weight;
    } else {
      unratedSamples += 1;
    }
  }
  const fraction = (weight: number) =>
    totalWeight === 0 ? 0 : weight / totalWeight;
  return {
    totalSamples: samples.length,
    ratedSamples: observedSamples + modelledSamples,
    observedSamples,
    modelledSamples,
    unratedSamples,
    ratedFraction: fraction(observedWeight + modelledWeight),
    observedFraction: fraction(observedWeight),
    modelledFraction: fraction(modelledWeight),
  };
}

/** Rebuilds and deeply freezes map data after a network JSON boundary. */
export function freezeRouteMapData(data: RouteMapData): RouteMapData {
  const samples = Object.freeze(
    data.samples.map((sample) =>
      Object.freeze({
        ...sample,
        coordinate: Object.freeze([...sample.coordinate]) as MapDataCoordinate,
        evidence: Object.freeze({
          ...sample.evidence,
          observed: sample.evidence.observed
            ? Object.freeze({
                ...sample.evidence.observed,
                sourceIds: Object.freeze([
                  ...sample.evidence.observed.sourceIds,
                ]),
              })
            : null,
          modelled: sample.evidence.modelled
            ? Object.freeze({
                ...sample.evidence.modelled,
                sourceIds: Object.freeze([
                  ...sample.evidence.modelled.sourceIds,
                ]),
              })
            : null,
        }),
      }),
    ),
  );
  const segments = Object.freeze(
    data.segments.map((segment) =>
      Object.freeze({
        ...segment,
        geometry: Object.freeze({
          ...segment.geometry,
          coordinates: Object.freeze(
            segment.geometry.coordinates.map(
              (coordinate) =>
                Object.freeze([...coordinate]) as MapDataCoordinate,
            ),
          ),
        }),
        summary: Object.freeze({
          ...segment.summary,
          sourceIds: Object.freeze([...segment.summary.sourceIds]),
          timestamps: Object.freeze({ ...segment.summary.timestamps }),
        }),
      }),
    ),
  );
  return Object.freeze({
    ...data,
    coverage: Object.freeze({ ...data.coverage }),
    uncertainty: Object.freeze({ ...data.uncertainty }),
    samples,
    segments,
  });
}

/** Unfrozen internal builder shared by deriveRouteMapData and validation. */
export function buildRouteMapData(
  input: RouteMapDataInput,
  precomputed?: { readonly cumulative: Float64Array; readonly total: number },
): RouteMapData {
  const samples = input.samples.map((sample) => ({
    ...sample,
    coordinate: copyCoordinate(sample.coordinate),
    evidence: {
      ...sample.evidence,
      observed: sample.evidence.observed && {
        ...sample.evidence.observed,
        sourceIds: [...sample.evidence.observed.sourceIds],
      },
      modelled: sample.evidence.modelled && {
        ...sample.evidence.modelled,
        sourceIds: [...sample.evidence.modelled.sourceIds],
      },
    },
  }));
  const coverage = coverageFor(samples);
  const { cumulative, total } = precomputed ?? routeDistances(input.geometry);
  const rawValues = samples.slice(1).map((sample, index) => {
    const previous = selectedPm25(samples[index]);
    const current = selectedPm25(sample);
    // A full segment is rated only when both bounding samples have evidence.
    // One known endpoint must not paint an otherwise unsupported road slice.
    return previous === null || current === null
      ? null
      : (previous + current) / 2;
  });
  const ratings = ratingForSegments(rawValues);
  const cursor = { edge: 1 };
  const segments: MapDataSegment[] =
    input.geometry.length < 2
      ? []
      : samples.slice(1).map((sample, index) => {
          const previous = samples[index];
          const startDistance = Math.max(
            0,
            Math.min(total, previous.progress * total),
          );
          const endDistance = Math.max(
            startDistance,
            Math.min(total, sample.progress * total),
          );
          return {
            id: `${input.routeId}:segment:${index + 1}`,
            geometry: {
              type: 'LineString',
              coordinates: routeSliceWithCursor(
                input.geometry,
                cumulative,
                startDistance,
                endDistance,
                cursor,
              ),
            },
            startSampleIndex: index,
            endSampleIndex: index + 1,
            rating: ratings[index],
            summary: segmentSummary([samples[index], sample], rawValues[index]),
          };
        });
  return {
    schemaVersion: MAP_DATA_SCHEMA_VERSION,
    algorithmVersion: input.algorithmVersion ?? MAP_DATA_ALGORITHM_VERSION,
    generatedAt: input.generatedAt,
    expiresAt: input.expiresAt,
    coverage,
    uncertainty: {
      level: input.uncertaintyLevel,
      unratedFraction: 1 - coverage.ratedFraction,
    },
    samples,
    segments,
  };
}

/**
 * Builds the map contract from route samples. Segment geometry only slices the
 * supplied road geometry; it cannot reconnect points across a turn or gap.
 */
export function deriveRouteMapData(input: RouteMapDataInput): RouteMapData {
  return freezeRouteMapData(buildRouteMapData(input));
}
