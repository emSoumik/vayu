interface RoutableSummary {
  durationMinutes: number;
  pollution: { pm25: number | null };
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
