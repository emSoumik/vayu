import type { RoutePriority } from '../data/navigation';

export interface RoutableSummary {
  durationMinutes: number;
  pollution: { pm25: number | null };
}

export function formatTravelTime(minutes: number): string {
  return `${Math.max(1, Math.round(minutes))} min`;
}

export function formatDistance(kilometres: number): string {
  return `${kilometres.toFixed(kilometres < 10 ? 1 : 0)} km`;
}

export function formatPm25(pm25: number | null): string {
  return pm25 === null
    ? 'Air rating unavailable'
    : `Mean PM2.5 ${Math.round(pm25)} µg/m³`;
}

export function routeScore(
  route: RoutableSummary,
  priority: RoutePriority,
): number {
  if (priority === 'fastest') return route.durationMinutes;
  if (priority === 'lower-exposure')
    return route.pollution.pm25 ?? Number.POSITIVE_INFINITY;
  const pm25 = route.pollution.pm25;
  return pm25 === null
    ? Number.POSITIVE_INFINITY
    : pm25 * 0.55 + route.durationMinutes * 0.45;
}

function compareRoutesForPriority<T extends RoutableSummary>(
  left: T,
  right: T,
  priority: RoutePriority,
): number {
  if (priority === 'lower-exposure') {
    const exposureDifference =
      routeScore(left, priority) - routeScore(right, priority);
    return exposureDifference || left.durationMinutes - right.durationMinutes;
  }
  return routeScore(left, priority) - routeScore(right, priority);
}

/** An unrated option is never selected as a clean or balanced recommendation. */
export function selectRecommendedRoute<T extends RoutableSummary>(
  routes: readonly T[],
  priority: RoutePriority,
): T | undefined {
  return [...routes].sort((left, right) =>
    compareRoutesForPriority(left, right, priority),
  )[0];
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

export function hasClearRouteWinner<T extends RoutableSummary>(
  routes: readonly T[],
  priority: RoutePriority,
): boolean {
  if (routes.length < 2) return false;
  const sorted = [...routes].sort((left, right) =>
    compareRoutesForPriority(left, right, priority),
  );
  const [first, second] = sorted;
  if (
    !first ||
    !second ||
    !Number.isFinite(routeScore(first, priority)) ||
    !Number.isFinite(routeScore(second, priority))
  )
    return false;
  const difference = routeScore(second, priority) - routeScore(first, priority);
  const threshold =
    priority === 'fastest' ? 3 : priority === 'lower-exposure' ? 6 : 4;
  return difference >= threshold;
}

export function sourceMixLabel(
  mix: 'observed' | 'modelled' | 'mixed' | 'unrated',
): string {
  switch (mix) {
    case 'observed':
      return 'Observed monitor readings';
    case 'modelled':
      return 'Modelled along route';
    case 'mixed':
      return 'Observed + modelled';
    case 'unrated':
      return 'No route air rating';
  }
}
