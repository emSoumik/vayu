export interface RoutableSummary {
  durationMinutes: number;
  pollution: { pm25: number | null };
}

export function formatDistance(kilometres: number): string {
  return `${kilometres.toFixed(kilometres < 10 ? 1 : 0)} km`;
}

export function fastestRoute<T extends RoutableSummary>(
  routes: readonly T[],
): T | undefined {
  return [...routes].sort(
    (left, right) => left.durationMinutes - right.durationMinutes,
  )[0];
}

export function cleanestRoute<T extends RoutableSummary>(
  routes: readonly T[],
): T | undefined {
  return routes
    .filter((route) => route.pollution.pm25 !== null)
    .sort(
      (left, right) =>
        (left.pollution.pm25 ?? Infinity) - (right.pollution.pm25 ?? Infinity),
    )[0];
}
