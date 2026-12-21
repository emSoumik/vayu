/** How a set of routes compares. Titles and the one-line verdict come from this, never from guesses. Pure. */
import type { RouteOption } from '../../lib/routes';
import { isUnrated } from '../lib/routes-view';

export type RouteTitle = 'cleanest' | 'fastest' | 'both' | 'balanced' | null;

/** Exposure = PM2.5 x minutes. Routes within this share of each other are "the same air". */
const DOSE_TOL = 0.1;
/** Below this many percent a difference is not worth a claim. */
const MIN_CLAIM_PCT = 5;

export const minutesOf = (r: RouteOption): number =>
  Math.max(1, Math.round(r.durationMinutes));
export const isRated = (r: RouteOption): boolean =>
  !isUnrated(r) && r.pollution.pm25 !== null;
export const effectivePm25Of = (r: RouteOption): number | null =>
  isRated(r) ? (r.environment?.adjustedPm25 ?? r.pollution.pm25) : null;
export const doseOf = (r: RouteOption): number =>
  (effectivePm25Of(r) as number) * r.durationMinutes;
const eqTime = (a: number, b: number): boolean =>
  Math.abs(a - b) <= Math.max(1, 0.05 * Math.min(a, b));

export interface Comparison {
  compared: boolean;
  cleanest: ReadonlySet<string>;
  fastest: ReadonlySet<string>;
  fastestRoute: RouteOption | null;
  cleanestRoute: RouteOption | null;
  titles: ReadonlyMap<string, RouteTitle>;
}

export function compareRoutes(routes: readonly RouteOption[]): Comparison {
  const compared = routes.length > 1;
  const cleanest = new Set<string>();
  const fastest = new Set<string>();
  const titles = new Map<string, RouteTitle>(routes.map((r) => [r.id, null]));
  const rated = routes.filter(isRated);
  const fastestRoute = routes.length
    ? routes.reduce((a, b) => (b.durationSeconds < a.durationSeconds ? b : a))
    : null;
  const cleanestRoute = rated.length
    ? rated.reduce((a, b) => (doseOf(b) < doseOf(a) ? b : a))
    : null;
  if (!compared)
    return {
      compared,
      cleanest,
      fastest,
      fastestRoute,
      cleanestRoute: null,
      titles,
    };

  if (cleanestRoute && rated.length >= 2) {
    const lo = doseOf(cleanestRoute);
    const hi = Math.max(...rated.map(doseOf));
    if (lo > 0 && (hi - lo) / lo >= DOSE_TOL)
      rated
        .filter((r) => doseOf(r) <= lo * (1 + DOSE_TOL))
        .forEach((r) => cleanest.add(r.id));
  }
  if (fastestRoute) {
    const lo = minutesOf(fastestRoute);
    if (routes.some((r) => !eqTime(minutesOf(r), lo)))
      routes
        .filter((r) => eqTime(minutesOf(r), lo))
        .forEach((r) => fastest.add(r.id));
  }
  const cleanOnly = routes.filter(
    (r) => cleanest.has(r.id) && !fastest.has(r.id),
  );
  const fastOnly = routes.filter(
    (r) => fastest.has(r.id) && !cleanest.has(r.id),
  );
  for (const r of routes) {
    const c = cleanest.has(r.id);
    const f = fastest.has(r.id);
    if (c && f) titles.set(r.id, 'both');
    else if (c) titles.set(r.id, 'cleanest');
    else if (f) titles.set(r.id, 'fastest');
    else if (
      cleanOnly.length &&
      fastOnly.length &&
      isRated(r) &&
      minutesOf(r) < Math.min(...cleanOnly.map(minutesOf)) &&
      doseOf(r) < Math.min(...fastOnly.filter(isRated).map(doseOf))
    )
      titles.set(r.id, 'balanced');
  }
  return { compared, cleanest, fastest, fastestRoute, cleanestRoute, titles };
}

/** What a row is called: a title earned from the data, or its position when no title is left for it. */
export type RouteName =
  { kind: Exclude<RouteTitle, null> } | { kind: 'ordinal'; n: number };

/**
 * One distinct name per route. A title goes to the route that best earns it
 * (lowest exposure for Cleanest, shortest time for Fastest); other routes that were merely "about as good"
 * fall back to "Route n" (their position), so two rows never share a title. A route that is both
 * cleanest and fastest outright leaves the single-word titles unused. Street names are not in the data.
 */
export function nameRoutes(
  routes: readonly RouteOption[],
  cmp: Comparison,
): Map<string, RouteName> {
  const names = new Map<string, RouteName>();
  const index = (r: RouteOption) => routes.indexOf(r);
  const byDose = (a: RouteOption, b: RouteOption) =>
    (isRated(a) && isRated(b) ? doseOf(a) - doseOf(b) : 0) ||
    a.durationSeconds - b.durationSeconds ||
    index(a) - index(b);
  const byTime = (a: RouteOption, b: RouteOption) =>
    a.durationSeconds - b.durationSeconds ||
    (isRated(a) && isRated(b) ? doseOf(a) - doseOf(b) : 0) ||
    index(a) - index(b);
  const order: [
    Exclude<RouteTitle, null>,
    (a: RouteOption, b: RouteOption) => number,
  ][] = [
    ['both', byDose],
    ['cleanest', byDose],
    ['fastest', byTime],
    ['balanced', byDose],
  ];
  const hasBoth = routes.some((r) => cmp.titles.get(r.id) === 'both');
  for (const [title, better] of order) {
    if (hasBoth && (title === 'cleanest' || title === 'fastest')) continue;
    const winner = routes
      .filter((r) => cmp.titles.get(r.id) === title)
      .sort(better)[0];
    if (winner) names.set(winner.id, { kind: title });
  }
  routes.forEach((r, i) => {
    if (!names.has(r.id)) names.set(r.id, { kind: 'ordinal', n: i + 1 });
  });
  return names;
}

export type AirClaim =
  { kind: 'less' | 'more' | 'moreVsClean'; pct: number } | { kind: 'similar' };
export type TimeClaim = { kind: 'slower' | 'saves'; min: number };
export type Verdict =
  | { kind: 'best' | 'allSame' | 'sameAir' }
  | { kind: 'tradeoff'; time: TimeClaim | null; air: AirClaim | null };

const pctLess = (mine: RouteOption, ref: RouteOption) =>
  Math.round((1 - doseOf(mine) / doseOf(ref)) * 100);
const pctMore = (mine: RouteOption, ref: RouteOption) =>
  Math.round((doseOf(mine) / doseOf(ref) - 1) * 100);

/** One honest sentence for the selected route; null when there is nothing true to add (single or unrated route). */
export function verdictFor(
  route: RouteOption,
  cmp: Comparison,
): Verdict | null {
  if (!cmp.compared || !isRated(route)) return null;
  if (!cmp.cleanest.size && !cmp.fastest.size) return { kind: 'allSame' };
  const c = cmp.cleanest.has(route.id);
  const f = cmp.fastest.has(route.id);
  if (c && f) return { kind: 'best' };
  const fr = cmp.fastestRoute;
  const cr = cmp.cleanestRoute;
  // Against the fastest route: how much slower, and what that buys (or costs) in air.
  const vsFastest = (): Verdict => {
    const slower = fr ? minutesOf(route) - minutesOf(fr) : 0;
    const time: TimeClaim | null =
      slower >= 1 ? { kind: 'slower', min: slower } : null;
    if (!fr || !isRated(fr)) return { kind: 'tradeoff', time, air: null };
    const less = pctLess(route, fr);
    const more = pctMore(route, fr);
    return {
      kind: 'tradeoff',
      time,
      air:
        less >= MIN_CLAIM_PCT
          ? { kind: 'less', pct: less }
          : more >= MIN_CLAIM_PCT
            ? { kind: 'more', pct: more }
            : { kind: 'similar' },
    };
  };
  if (c) return vsFastest();
  if (f) {
    if (!cr || !cmp.cleanest.size) return { kind: 'sameAir' };
    const more = pctMore(route, cr);
    if (more < MIN_CLAIM_PCT) return { kind: 'sameAir' };
    const saved = minutesOf(cr) - minutesOf(route);
    return {
      kind: 'tradeoff',
      time: saved >= 1 ? { kind: 'saves', min: saved } : null,
      air: { kind: 'moreVsClean', pct: more },
    };
  }
  if (cmp.fastest.size) return vsFastest();
  return {
    kind: 'tradeoff',
    time: null,
    air: cr
      ? {
          kind: 'moreVsClean',
          pct: Math.max(MIN_CLAIM_PCT, pctMore(route, cr)),
        }
      : null,
  };
}
