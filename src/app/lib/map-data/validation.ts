import {
  buildRouteMapData,
  coordinateAtDistance,
  MAP_DATA_ALGORITHM_VERSION,
  routeDistances,
} from './route-segments';
import type { MapDataCoordinate, RouteMapData } from './types';

const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const finite = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);
const fraction = (value: unknown): value is number =>
  finite(value) && value >= 0 && value <= 1;
const timestamp = (value: unknown): value is string =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value));
const nullableTimestamp = (value: unknown): value is string | null =>
  value === null || timestamp(value);
const sourceIds = (value: unknown): value is string[] =>
  Array.isArray(value) &&
  value.every((id) => typeof id === 'string' && id.trim().length > 0);
const coordinate = (value: unknown): boolean =>
  Array.isArray(value) &&
  value.length === 2 &&
  finite(value[0]) &&
  value[0] >= -180 &&
  value[0] <= 180 &&
  finite(value[1]) &&
  value[1] >= -90 &&
  value[1] <= 90;

function validEvidence(value: unknown): boolean {
  if (!object(value)) return false;
  const selected = value.selectedSource;
  if (!['observed', 'modelled', 'unrated'].includes(String(selected)))
    return false;
  const observed = value.observed;
  const modelled = value.modelled;
  const validObserved =
    observed === null ||
    (object(observed) &&
      observed.kind === 'observed' &&
      finite(observed.pm25) &&
      observed.pm25 >= 0 &&
      timestamp(observed.measuredAt) &&
      sourceIds(observed.sourceIds));
  const validModelled =
    modelled === null ||
    (object(modelled) &&
      modelled.kind === 'modelled' &&
      finite(modelled.pm25) &&
      modelled.pm25 >= 0 &&
      timestamp(modelled.timestamp) &&
      sourceIds(modelled.sourceIds));
  return (
    validObserved &&
    validModelled &&
    (observed !== null
      ? selected === 'observed'
      : modelled !== null
        ? selected === 'modelled'
        : selected === 'unrated')
  );
}

function validSample(value: unknown): boolean {
  if (!object(value)) return false;
  return (
    coordinate(value.coordinate) &&
    fraction(value.progress) &&
    finite(value.weight) &&
    value.weight > 0 &&
    validEvidence(value.evidence)
  );
}

function validSummary(value: unknown): boolean {
  if (!object(value) || !object(value.timestamps)) return false;
  return (
    (value.estimatedPm25 === null ||
      (finite(value.estimatedPm25) && value.estimatedPm25 >= 0)) &&
    ['observed', 'modelled', 'mixed', 'unrated'].includes(
      String(value.sourceMix),
    ) &&
    [
      'sampleCount',
      'observedSampleCount',
      'modelledSampleCount',
      'unratedSampleCount',
    ].every(
      (key) =>
        Number.isInteger(value[key]) && finite(value[key]) && value[key] >= 0,
    ) &&
    sourceIds(value.sourceIds) &&
    nullableTimestamp(value.timestamps.observedAt) &&
    nullableTimestamp(value.timestamps.modelledAt) &&
    nullableTimestamp(value.validAt)
  );
}

function validSegment(value: unknown): boolean {
  if (!object(value) || !object(value.geometry)) return false;
  return (
    typeof value.id === 'string' &&
    value.id.trim().length > 0 &&
    value.geometry.type === 'LineString' &&
    Array.isArray(value.geometry.coordinates) &&
    value.geometry.coordinates.length >= 2 &&
    value.geometry.coordinates.every(coordinate) &&
    Number.isInteger(value.startSampleIndex) &&
    finite(value.startSampleIndex) &&
    value.startSampleIndex >= 0 &&
    Number.isInteger(value.endSampleIndex) &&
    finite(value.endSampleIndex) &&
    value.endSampleIndex > value.startSampleIndex &&
    ['lowest', 'moderate', 'higher', 'unrated'].includes(
      String(value.rating),
    ) &&
    validSummary(value.summary)
  );
}

/** Strict browser-boundary validation for the optional versioned map overlay. */
export function isRouteMapData(value: unknown): value is RouteMapData {
  if (!object(value) || !object(value.coverage) || !object(value.uncertainty))
    return false;
  const coverage = value.coverage;
  const valid =
    value.schemaVersion === 1 &&
    typeof value.algorithmVersion === 'string' &&
    value.algorithmVersion.trim().length > 0 &&
    timestamp(value.generatedAt) &&
    timestamp(value.expiresAt) &&
    [
      'totalSamples',
      'ratedSamples',
      'observedSamples',
      'modelledSamples',
      'unratedSamples',
    ].every(
      (key) =>
        Number.isInteger(coverage[key]) &&
        finite(coverage[key]) &&
        coverage[key] >= 0,
    ) &&
    fraction(coverage.ratedFraction) &&
    fraction(coverage.observedFraction) &&
    fraction(coverage.modelledFraction) &&
    ['high', 'medium', 'low', 'unrated'].includes(
      String(value.uncertainty.level),
    ) &&
    fraction(value.uncertainty.unratedFraction) &&
    Array.isArray(value.samples) &&
    value.samples.every(validSample) &&
    Array.isArray(value.segments) &&
    value.segments.every(validSegment);
  if (!valid) return false;
  const samples = value.samples as unknown[];
  const segments = value.segments as Array<Record<string, unknown>>;
  const totalSamples = coverage.totalSamples as number;
  const ratedSamples = coverage.ratedSamples as number;
  const observedSamples = coverage.observedSamples as number;
  const modelledSamples = coverage.modelledSamples as number;
  const unratedSamples = coverage.unratedSamples as number;
  return (
    totalSamples === samples.length &&
    ratedSamples === observedSamples + modelledSamples &&
    totalSamples === ratedSamples + unratedSamples &&
    segments.length === Math.max(0, samples.length - 1) &&
    segments.every(
      (segment, index) =>
        segment.startSampleIndex === index &&
        segment.endSampleIndex === index + 1,
    )
  );
}

function sameStringArray(
  left: readonly string[],
  right: readonly string[],
): boolean {
  if (left.length !== right.length) return false;
  for (let i = 0; i < left.length; i += 1) {
    if (left[i] !== right[i]) return false;
  }
  return true;
}

function sameCoordinates(
  left: readonly MapDataCoordinate[],
  right: readonly MapDataCoordinate[],
): boolean {
  if (left.length !== right.length) return false;
  for (let i = 0; i < left.length; i += 1) {
    if (left[i][0] !== right[i][0] || left[i][1] !== right[i][1]) return false;
  }
  return true;
}

function sameDerivedMapData(
  left: RouteMapData,
  right: RouteMapData,
): boolean {
  if (
    left.schemaVersion !== right.schemaVersion ||
    left.algorithmVersion !== right.algorithmVersion ||
    left.generatedAt !== right.generatedAt ||
    left.expiresAt !== right.expiresAt ||
    left.uncertainty.level !== right.uncertainty.level ||
    left.uncertainty.unratedFraction !== right.uncertainty.unratedFraction ||
    left.coverage.totalSamples !== right.coverage.totalSamples ||
    left.coverage.ratedSamples !== right.coverage.ratedSamples ||
    left.coverage.observedSamples !== right.coverage.observedSamples ||
    left.coverage.modelledSamples !== right.coverage.modelledSamples ||
    left.coverage.unratedSamples !== right.coverage.unratedSamples ||
    left.coverage.ratedFraction !== right.coverage.ratedFraction ||
    left.coverage.observedFraction !== right.coverage.observedFraction ||
    left.coverage.modelledFraction !== right.coverage.modelledFraction ||
    left.segments.length !== right.segments.length
  ) {
    return false;
  }
  for (let i = 0; i < left.segments.length; i += 1) {
    const a = left.segments[i];
    const b = right.segments[i];
    if (
      a.id !== b.id ||
      a.startSampleIndex !== b.startSampleIndex ||
      a.endSampleIndex !== b.endSampleIndex ||
      a.rating !== b.rating ||
      a.geometry.type !== b.geometry.type ||
      a.summary.estimatedPm25 !== b.summary.estimatedPm25 ||
      a.summary.sourceMix !== b.summary.sourceMix ||
      a.summary.sampleCount !== b.summary.sampleCount ||
      a.summary.observedSampleCount !== b.summary.observedSampleCount ||
      a.summary.modelledSampleCount !== b.summary.modelledSampleCount ||
      a.summary.unratedSampleCount !== b.summary.unratedSampleCount ||
      a.summary.timestamps.observedAt !== b.summary.timestamps.observedAt ||
      a.summary.timestamps.modelledAt !== b.summary.timestamps.modelledAt ||
      a.summary.validAt !== b.summary.validAt ||
      !sameStringArray(a.summary.sourceIds, b.summary.sourceIds) ||
      !sameCoordinates(a.geometry.coordinates, b.geometry.coordinates)
    ) {
      return false;
    }
  }
  return true;
}

function samplesFollowRoute(
  samples: RouteMapData['samples'],
  geometry: readonly MapDataCoordinate[],
  cumulative: Float64Array,
  total: number,
): boolean {
  if (samples.length < 2 || geometry.length < 2) return false;
  const tolerance = 1e-8;
  let edge = 1;
  for (let index = 0; index < samples.length; index += 1) {
    const sample = samples[index];
    if (
      (index === 0 && sample.progress !== 0) ||
      (index === samples.length - 1 && sample.progress !== 1) ||
      (index > 0 && sample.progress <= samples[index - 1].progress)
    )
      return false;
    const dist = Math.max(0, Math.min(1, sample.progress)) * total;
    while (edge < geometry.length - 1 && cumulative[edge] < dist) edge += 1;
    const expected = coordinateAtDistance(geometry, cumulative, dist, edge);
    if (
      Math.abs(expected[0] - sample.coordinate[0]) > tolerance ||
      Math.abs(expected[1] - sample.coordinate[1]) > tolerance
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Validates that a supported overlay is the deterministic derivation of the
 * parent provider route. This prevents accepted JSON from drawing new geometry.
 */
export function isRouteMapDataForRoute(
  value: unknown,
  routeId: string,
  geometry: readonly MapDataCoordinate[],
): value is RouteMapData {
  if (
    !isRouteMapData(value) ||
    value.algorithmVersion !== MAP_DATA_ALGORITHM_VERSION
  )
    return false;
  const distances = routeDistances(geometry);
  if (
    !samplesFollowRoute(
      value.samples,
      geometry,
      distances.cumulative,
      distances.total,
    )
  )
    return false;
  const expected = buildRouteMapData(
    {
      routeId,
      geometry,
      samples: value.samples,
      generatedAt: value.generatedAt,
      expiresAt: value.expiresAt,
      uncertaintyLevel: value.uncertainty.level,
      algorithmVersion: value.algorithmVersion,
    },
    distances,
  );
  return sameDerivedMapData(value, expected);
}
