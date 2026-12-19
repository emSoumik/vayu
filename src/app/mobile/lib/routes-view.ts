import type { RouteOption } from '../../lib/routes';
import { isWithinIndiaBounds, type LocationPoint } from '../../data/navigation';
import type { SavedPlace } from '../../data/profile';
import { SYS, TEXT, type Hue } from '../pigments';
import { sourceMixLabel } from '../../utils/routes';

/** 'slate' is the neutral "no rating" tone; it is deliberately not a pollution hue. */
export type ChipTone = Hue | 'slate';

/** Neutral slate for "no rating". Never a pollution hue, so it cannot read as clean or dirty. */
export const SLATE = { fill: '#6E7191', text: '#52556F' } as const;
export const toneFill = (tone: ChipTone): string =>
  tone === 'slate' ? SLATE.fill : SYS[tone];
export const toneText = (tone: ChipTone): string =>
  tone === 'slate' ? SLATE.text : TEXT[tone];

export interface RouteBadge {
  id: 'lowest-pm25' | 'fastest' | 'direct';
  label: string;
  tone: Hue;
}

export interface RouteChip {
  label: string;
  tone: ChipTone;
}

export interface RouteErrorView {
  kind: 'not-configured' | 'same-place' | 'unavailable' | 'service-unavailable';
  title: string;
  body: string;
  retryable: boolean;
}

/**
 * Rated routes first, lowest PM2.5 first (faster wins a tie). Unrated routes
 * follow by duration, so an unrated route is never listed ahead of a rated one.
 */
export function rankRoutes(routes: readonly RouteOption[]): RouteOption[] {
  const effectivePm25 = (route: RouteOption) =>
    route.environment?.adjustedPm25 ?? (route.pollution.pm25 as number);
  return [...routes].sort((a, b) => {
    const aRated = a.pollution.pm25 !== null;
    const bRated = b.pollution.pm25 !== null;
    if (aRated !== bRated) return aRated ? -1 : 1;
    if (aRated && bRated) {
      const diff = effectivePm25(a) - effectivePm25(b);
      if (diff) return diff;
      const greenDiff =
        (b.environment?.greenScore ?? 0) - (a.environment?.greenScore ?? 0);
      if (greenDiff) return greenDiff;
    }
    return a.durationMinutes - b.durationMinutes;
  });
}

export function fastestMinutes(routes: readonly RouteOption[]): number | null {
  return routes.length
    ? Math.min(...routes.map((route) => route.durationMinutes))
    : null;
}

/** Whole minutes this route takes over the fastest returned alternative (never negative). */
export function detourMinutes(
  route: RouteOption,
  routes: readonly RouteOption[],
): number {
  const fastest = fastestMinutes(routes);
  if (fastest === null) return 0;
  return Math.max(0, Math.round(route.durationMinutes - fastest));
}

export function detourLabel(
  route: RouteOption,
  routes: readonly RouteOption[],
): string {
  if (routes.length < 2) return 'Only route returned';
  const detour = detourMinutes(route, routes);
  return detour === 0 ? 'Fastest' : `+${detour} min vs fastest`;
}

/**
 * Badges come from the server flags. "Lowest PM2.5" only ever means the lowest
 * rated alternative among those returned: never shown for an unrated route, and
 * not shown for fastest/lowest when there is nothing to compare against.
 */
export function routeBadges(
  route: RouteOption,
  routes: readonly RouteOption[],
): RouteBadge[] {
  const badges: RouteBadge[] = [];
  const compared = routes.length > 1;
  if (compared && route.flags.cleanest && route.pollution.pm25 !== null)
    badges.push({ id: 'lowest-pm25', label: 'Lowest PM2.5', tone: 'green' });
  if (compared && route.flags.fastest)
    badges.push({ id: 'fastest', label: 'Fastest', tone: 'blue' });
  if (route.flags.direct)
    badges.push({ id: 'direct', label: 'Direct', tone: 'orange' });
  return badges;
}

export function isUnrated(route: RouteOption): boolean {
  return (
    route.pollution.pm25 === null || route.pollution.sourceMix === 'unrated'
  );
}

const CONFIDENCE_LABEL = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  unrated: 'Unrated',
} as const;

/** Evidence chip: where the route number comes from and how much to trust it. */
export function evidenceChip(route: RouteOption): RouteChip {
  const { sourceMix, confidence } = route.pollution;
  if (isUnrated(route))
    return { label: 'Unrated · no air data along route', tone: 'slate' };
  const tone: ChipTone =
    confidence === 'high'
      ? 'green'
      : confidence === 'medium'
        ? 'yellow'
        : 'orange';
  return {
    label: `${sourceMixLabel(sourceMix)} · ${CONFIDENCE_LABEL[confidence]} confidence`,
    tone,
  };
}

/** CPCB PM2.5 24-hour bands: 0-30 good, 31-60 satisfactory, 61-90 moderate, above poor. */
export function pm25Tone(pm25: number | null): ChipTone {
  if (pm25 === null) return 'slate';
  if (pm25 <= 30) return 'green';
  if (pm25 <= 60) return 'yellow';
  if (pm25 <= 90) return 'orange';
  return 'red';
}

/** Tile colour for a route row; the role comes from the server, not from invention. Matches the map line. */
export function routeTileHue(route: RouteOption): ChipTone {
  switch (route.visualRole) {
    case 'cleanest':
      return 'green';
    case 'fastest':
      return 'blue';
    case 'direct':
      return 'orange';
    case 'unrated':
      return 'slate';
    default:
      return 'purple';
  }
}

/** How a failed route request should be explained. A 503 means routing is not configured server-side. */
export function describeRouteError(message: string): RouteErrorView {
  // In development a 404 on /api/routes means the Pages Functions are not running.
  if (import.meta.env.DEV && /\(404\)/.test(message)) {
    return {
      kind: 'service-unavailable',
      title: "Route service isn't running",
      body: "Route service isn't running. In development start it with: npm run dev:api (needs OPENROUTESERVICE_API_KEY in .dev.vars).",
      retryable: true,
    };
  }
  if (/\(503\)/.test(message)) {
    return {
      kind: 'not-configured',
      title: import.meta.env.DEV
        ? 'Routing is not set up on this server'
        : 'Route comparison is temporarily unavailable',
      body: import.meta.env.DEV
        ? 'The route service needs OPENROUTESERVICE_API_KEY as a server-side secret (Cloudflare Pages environment variable, or a Pages-compatible local runtime). It must never go in a VITE_ variable. See README, "Local setup" and "Cloudflare Pages deployment".'
        : 'Route comparison is temporarily unavailable. Check back shortly and try again.',
      retryable: true,
    };
  }
  if (/same place|must be different/i.test(message)) {
    return {
      kind: 'same-place',
      title: 'Pick two different places',
      body: 'The start and the destination are the same place. Change one of them to see routes.',
      retryable: false,
    };
  }
  return {
    kind: 'unavailable',
    title: 'Routes could not be loaded',
    body: `${message} Check your connection and try again.`,
    retryable: true,
  };
}

export type PickResult =
  { ok: true; point: LocationPoint } | { ok: false; message: string };

export const OUT_OF_BOUNDS_MESSAGE =
  'That point is outside India, and routes cover Indian cities for now. Tap somewhere inside India, or pick from the list.';

/** Turns a map tap into a place, only if it lies inside India. The name is plain ("Pinned location"): the planner swaps in the nearest locality once it is known, and coordinates are never shown. */
export function pinnedLocation(lat: number, lng: number): PickResult {
  const point: LocationPoint = {
    name: 'Pinned location',
    lat,
    lng,
  };
  return isWithinIndiaBounds(point)
    ? { ok: true, point }
    : { ok: false, message: OUT_OF_BOUNDS_MESSAGE };
}

/** Routes rate air along the road with CPCB monitors, so they cover India only. Searching places and reading their air works worldwide. */
export type RouteCoverageGap = 'origin' | 'destination' | 'both';

/** English text for a trip with an end outside route coverage (the screens bring translated copy of their own). */
export const ROUTES_COVERAGE_TITLE = 'Routes cover Indian cities for now';
export const ROUTES_COVERAGE_BODY =
  'Places and air quality work anywhere. Choose a start and a destination in India to compare routes.';

/** Which end of a trip falls outside route coverage, or null when both ends are inside. */
export function routeCoverageGap(
  origin: Pick<LocationPoint, 'lat' | 'lng'>,
  destination: Pick<LocationPoint, 'lat' | 'lng'>,
): RouteCoverageGap | null {
  const o = isWithinIndiaBounds(origin);
  const d = isWithinIndiaBounds(destination);
  if (o && d) return null;
  return !o && !d ? 'both' : !o ? 'origin' : 'destination';
}

export function locationFromPlace(
  place: Pick<SavedPlace, 'name' | 'latitude' | 'longitude'>,
): LocationPoint {
  return { name: place.name, lat: place.latitude, lng: place.longitude };
}

export function toRoutePoint(location: LocationPoint): {
  latitude: number;
  longitude: number;
} {
  return { latitude: location.lat, longitude: location.lng };
}

export function sameLocation(a: LocationPoint, b: LocationPoint): boolean {
  return a.lat === b.lat && a.lng === b.lng;
}

export type StatusKind = 'error' | 'empty' | 'offline';

/** Picks the status-card variant for a failed request. */
export function statusFromError(
  view: RouteErrorView,
  online: boolean,
): { kind: StatusKind; title: string; body: string } {
  if (!online && view.kind === 'unavailable')
    return {
      kind: 'offline',
      title: 'You are offline',
      body: 'Routes need a connection to be rated. Reconnect and try again.',
    };
  return {
    kind: view.kind === 'same-place' ? 'empty' : 'error',
    title: view.title,
    body: view.body,
  };
}
