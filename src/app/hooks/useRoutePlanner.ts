import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRoutes } from './useRoutes';
import { useOnlineStatus } from '../lib/air/connectivity';
import type { RouteOption, RouteTravelMode } from '../lib/routes';
import { usePlaces } from '../context/PlacesContext';
import { useI18n } from '../i18n/useI18n';
import { reverseLocality } from '../lib/geo/places';
import { currentPosition, isApproximate } from '../lib/geo/position';
import { isGeolocationInsecure } from '../lib/geo/useGeolocation';
import {
  PRESET_LOCATIONS,
  isWithinBengaluruDemoBounds,
  type LocationPoint,
} from '../data/navigation';
import {
  locationFromPlace,
  describeRouteError,
  pinnedLocation,
  rankRoutes,
  routeCoverageGap,
  sameLocation,
  statusFromError,
  toRoutePoint,
  OUT_OF_BOUNDS_MESSAGE,
  ROUTES_COVERAGE_BODY,
  ROUTES_COVERAGE_TITLE,
  type RouteErrorView,
  type StatusKind,
} from '../mobile/lib/routes-view';

export type RoutePlannerState = 'loading' | 'available' | 'error';
export type Notice = { id: number; text: string } | null;

export interface RouteFailure {
  title: string;
  message: string;
  retryable: boolean;
  kind: RouteErrorView['kind'] | 'offline' | 'coverage';
  /** Variant for the status card. */
  cardKind: StatusKind;
}

const IDLE_STATE: ReturnType<typeof useRoutes> = { status: 'idle' };

/** About 1.5 km of latitude. */
const NEARBY_OFFSET_DEG = 0.0135;

/**
 * Bengaluru keeps the preset list; anywhere else gets a point about 1.5 km
 * north of the origin, so the first request is always a real journey.
 */
export function defaultDestination(origin: LocationPoint): LocationPoint {
  if (isWithinBengaluruDemoBounds(origin)) {
    const pick =
      PRESET_LOCATIONS.find((p) => !sameLocation(p, origin)) ??
      PRESET_LOCATIONS[0];
    return { name: pick.name, lat: pick.lat, lng: pick.lng };
  }
  return {
    name: 'Nearby',
    lat: origin.lat + NEARBY_OFFSET_DEG,
    lng: origin.lng,
  };
}

export function useRoutePlanner(opts: { paused?: boolean } = {}) {
  const { paused = false } = opts;
  const online = useOnlineStatus();
  const { activePlace } = usePlaces();
  const { lang } = useI18n();

  // Origin follows the active place until the person chooses another point.
  const [originOverride, setOriginOverride] = useState<LocationPoint | null>(
    null,
  );
  const origin = useMemo(
    () => originOverride ?? locationFromPlace(activePlace),
    [originOverride, activePlace],
  );
  const [destinationOverride, setDestinationOverride] =
    useState<LocationPoint | null>(null);
  const destination = useMemo(
    () => destinationOverride ?? defaultDestination(origin),
    [destinationOverride, origin],
  );

  const [mode, setModeState] = useState<RouteTravelMode>('walk');
  const [notice, setNotice] = useState<Notice>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [retryPause, setRetryPause] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);

  // Retry = one pause/resume cycle plus a cache-busting nonce.
  useEffect(() => {
    if (retryPause) setRetryPause(false);
  }, [retryPause]);

  // Routes cover India only: a trip with an end elsewhere is not requested.
  const coverageGap = useMemo(
    () => routeCoverageGap(origin, destination),
    [origin, destination],
  );
  const liveState = useRoutes(
    toRoutePoint(origin),
    toRoutePoint(destination),
    mode,
    !paused && !retryPause && coverageGap === null,
    retryNonce,
  );
  // Routes found for an earlier trip must not linger on the map once an end moves outside coverage.
  const routesState = coverageGap === null ? liveState : IDLE_STATE;
  const routes = useMemo<RouteOption[]>(
    () =>
      routesState.status === 'available' ? rankRoutes(routesState.routes) : [],
    [routesState],
  );
  const selected = routes.find((r) => r.id === selectedId) ?? routes[0];

  const noticeCounter = useRef(0);
  const showNotice = useCallback((text: string) => {
    noticeCounter.current += 1;
    setNotice({ id: noticeCounter.current, text });
  }, []);
  const clearNotice = useCallback(() => setNotice(null), []);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  /** Swaps a placeholder name ("My location", "Pinned location") for the nearest locality once it is known, if that end hasn't moved on. */
  const nameWhenKnown = useCallback(
    (target: 'start' | 'end', point: LocationPoint, prefix?: string) => {
      void reverseLocality(point.lat, point.lng, { lang }).then((here) => {
        if (!here || !mountedRef.current) return;
        const named = {
          ...point,
          name: prefix ? `${prefix} · ${here.name}` : here.name,
        };
        const same = (cur: LocationPoint | null) =>
          cur && cur.lat === point.lat && cur.lng === point.lng ? named : cur;
        if (target === 'start') setOriginOverride(same);
        else setDestinationOverride(same);
      });
    },
    [lang],
  );

  const setOrigin = useCallback((loc: LocationPoint) => {
    setOriginOverride(loc);
    setSelectedId(null);
    setNotice(null);
  }, []);
  const setDestination = useCallback((loc: LocationPoint) => {
    setDestinationOverride(loc);
    setSelectedId(null);
    setNotice(null);
  }, []);
  const setMode = useCallback((next: RouteTravelMode) => {
    setModeState(next);
    setSelectedId(null);
  }, []);
  const select = useCallback((id: string) => setSelectedId(id), []);

  /** Applies a map tap to the target; returns false (with a notice) if refused. */
  const pinPoint = useCallback(
    (target: 'start' | 'end', lat: number, lng: number): boolean => {
      const result = pinnedLocation(lat, lng);
      if (!result.ok) {
        showNotice(result.message);
        return false;
      }
      if (target === 'start') setOrigin(result.point);
      else setDestination(result.point);
      nameWhenKnown(target, result.point);
      return true;
    },
    [setOrigin, setDestination, showNotice, nameWhenKnown],
  );

  const locate = useCallback(() => {
    if (isGeolocationInsecure()) {
      showNotice(
        'Location needs a secure HTTPS connection. Open Vayu over HTTPS, or pick a start point from the list.',
      );
      return;
    }
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      showNotice(
        'Location is not available on this device. Pick a start point from the list instead.',
      );
      return;
    }
    void currentPosition().then((found) => {
      if (!mountedRef.current) return;
      if (!found.ok) {
        showNotice(
          isGeolocationInsecure(found.error)
            ? 'Location needs a secure HTTPS connection. Open Vayu over HTTPS, or pick a start point from the list.'
            : 'Could not get your location. Allow location access, or pick a start point from the list.',
        );
        return;
      }
      const result = pinnedLocation(found.fix.latitude, found.fix.longitude);
      if (!result.ok) {
        showNotice(OUT_OF_BOUNDS_MESSAGE);
        return;
      }
      const here = { ...result.point, name: 'My location' };
      setOrigin(here);
      nameWhenKnown('start', here, 'My location');
      if (isApproximate(found.fix))
        showNotice(
          'Your location is approximate, so check the start point before you go.',
        );
    });
  }, [showNotice, setOrigin, nameWhenKnown]);

  const swap = useCallback(() => {
    setOriginOverride(destination);
    setDestinationOverride(origin);
    setSelectedId(null);
  }, [origin, destination]);

  const retry = useCallback(() => {
    setRetryNonce((n) => n + 1);
    setRetryPause(true);
  }, []);

  const state: RoutePlannerState =
    coverageGap !== null || routesState.status === 'error'
      ? 'error'
      : routesState.status === 'available'
        ? 'available'
        : 'loading';

  const failure = useMemo<RouteFailure | null>(() => {
    if (coverageGap !== null)
      return {
        title: ROUTES_COVERAGE_TITLE,
        message: ROUTES_COVERAGE_BODY,
        retryable: false,
        kind: 'coverage',
        cardKind: 'empty',
      };
    if (routesState.status !== 'error') return null;
    const view = describeRouteError(routesState.message);
    const card = statusFromError(view, online);
    return {
      title: card.title,
      message: card.body,
      retryable: view.retryable || !online,
      kind: card.kind === 'offline' ? 'offline' : view.kind,
      cardKind: card.kind,
    };
  }, [coverageGap, routesState, online]);

  return {
    origin,
    destination,
    setOrigin,
    setDestination,
    swap,
    mode,
    setMode,
    state,
    routes,
    selected,
    selectedId: selected?.id ?? null,
    select,
    failure,
    retry,
    notice,
    clearNotice,
    showNotice,
    pinPoint,
    locate,
    online,
    coverageGap,
    fetchedAt:
      routesState.status === 'idle' || routesState.status === 'loading'
        ? null
        : routesState.fetchedAt,
    attribution:
      routesState.status === 'available' ? routesState.attribution : null,
    alternativesWarning:
      routesState.status === 'available'
        ? routesState.alternatives?.warning
        : undefined,
  };
}
