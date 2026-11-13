import type { RouteCoordinate } from './types';

export interface RouteSample {
  coordinate: RouteCoordinate;
  /** Relative route progress, inclusive of the endpoints. */
  progress: number;
  /** Fraction of overall journey time represented by this point. */
  weight: number;
}

function distance(a: RouteCoordinate, b: RouteCoordinate): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

function pointAtProgress(
  geometry: readonly RouteCoordinate[],
  progress: number,
): RouteCoordinate {
  if (geometry.length === 1) return geometry[0];
  const segmentLengths = geometry
    .slice(1)
    .map((point, index) => distance(geometry[index], point));
  const total = segmentLengths.reduce((sum, length) => sum + length, 0);
  if (total === 0) return geometry[0];
  let target = total * progress;
  for (let index = 0; index < segmentLengths.length; index += 1) {
    const length = segmentLengths[index];
    if (target <= length || index === segmentLengths.length - 1) {
      const start = geometry[index];
      const end = geometry[index + 1];
      const ratio = length === 0 ? 0 : target / length;
      return [
        start[0] + (end[0] - start[0]) * ratio,
        start[1] + (end[1] - start[1]) * ratio,
      ];
    }
    target -= length;
  }
  return geometry.at(-1) ?? geometry[0];
}

/** Samples a route at evenly-spaced travelled distances, never exceeding maxSamples. */
export function sampleRouteEvenly(
  geometry: readonly RouteCoordinate[],
  maxSamples = 12,
): RouteSample[] {
  if (geometry.length === 0 || maxSamples < 1) return [];
  const count = Math.min(maxSamples, Math.max(2, geometry.length));
  const segmentWeight = 1 / (count - 1);
  return Array.from({ length: count }, (_, index) => ({
    coordinate: pointAtProgress(geometry, index / (count - 1)),
    progress: index / (count - 1),
    // Endpoint samples cover one half segment; interiors cover a full segment.
    weight:
      index === 0 || index === count - 1 ? segmentWeight / 2 : segmentWeight,
  }));
}
