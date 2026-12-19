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

/** Samples a route at evenly-spaced travelled distances, never exceeding maxSamples. */
export function sampleRouteEvenly(
  geometry: readonly RouteCoordinate[],
  maxSamples = 12,
): RouteSample[] {
  const n = geometry.length;
  if (n === 0 || maxSamples < 1) return [];
  const count = Math.min(maxSamples, Math.max(2, n));
  if (n === 1) {
    const w = 1 / (count - 1);
    return Array.from({ length: count }, (_, index) => ({
      coordinate: geometry[0],
      progress: index / (count - 1),
      weight: index === 0 || index === count - 1 ? w / 2 : w,
    }));
  }

  const cumulative = new Float64Array(n);
  for (let index = 1; index < n; index += 1) {
    cumulative[index] =
      cumulative[index - 1] + distance(geometry[index - 1], geometry[index]);
  }
  const total = cumulative[n - 1];
  const segmentWeight = 1 / (count - 1);
  const samples: RouteSample[] = new Array(count);

  let edge = 1;
  for (let index = 0; index < count; index += 1) {
    const progress = index / (count - 1);
    const weight =
      index === 0 || index === count - 1 ? segmentWeight / 2 : segmentWeight;
    if (total === 0) {
      samples[index] = { coordinate: geometry[0], progress, weight };
      continue;
    }
    const target = total * progress;
    while (edge < n - 1 && cumulative[edge] < target) edge += 1;
    const prevDist = cumulative[edge - 1];
    const length = cumulative[edge] - prevDist;
    const ratio = length === 0 ? 0 : (target - prevDist) / length;
    const start = geometry[edge - 1];
    const end = geometry[edge];
    samples[index] = {
      coordinate: [
        start[0] + (end[0] - start[0]) * ratio,
        start[1] + (end[1] - start[1]) * ratio,
      ],
      progress,
      weight,
    };
  }
  return samples;
}
