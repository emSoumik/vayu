import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRoutes } from './useRoutes';
import { useOnlineStatus } from '../lib/air/connectivity';
import type { RouteOption, RouteTravelMode } from '../lib/routes';
import { usePlaces } from '../context/PlacesContext';
import { useI18n } from '../i18n/useI18n';
import { reverseLocality } from '../lib/geo/places';
import {
  currentPosition,
  isApproximate,
  nameForFix,
} from '../lib/geo/position';
import { isGpsPlace, isMyLocationName } from '../lib/geo/gpsPlace';
import { rememberFix } from '../lib/geo/lastFix';
import { isGeolocationInsecure } from '../lib/geo/useGeolocation';
import type { LocationPoint } from '../data/navigation';
import type { SavedPlace } from '../data/profile';
import {
  describeRouteError,
  rankRoutes,
  routeCoverageGap,
  statusFromError,
  toRoutePoint,
  ROUTES_COVERAGE_BODY,
  ROUTES_COVERAGE_TITLE,
  type RouteErrorView,
  type StatusKind,
} from '../mobile/lib/routes-view';

/** 'setup': the trip still needs a start or a destination, so nothing is requested. */
type RoutePlannerState = 'setup' | 'loading' | 'available' | 'error';
/** A fresh `id` for each failed "use my location", so the note shows again. */
type Notice = { id: number } | null;

/** One end of a trip. `approximate`: the device only gave a rough position, so the screen says to check it. */
export type TripPoint = LocationPoint & { approximate?: boolean };

interface RouteFailure {
  title: string;
  message: string;
  retryable: boolean;
  kind: RouteErrorView['kind'] | 'offline' | 'coverage';
  /** Variant for the status card. */
  cardKind: StatusKind;
}

/** Stands in for a missing end; no request is made with it. */
const NOWHERE = { latitude: 0, longitude: 0 };
const IDLE_STATE: ReturnType<typeof useRoutes> = { status: 'idle' };

/** "My location · Indiranagar", or just "My location" until the area has a name. */
const myLocationLabel = (label: string, area?: string): string =>
  area && !isMyLocationName(area) ? `${label} · ${area}` : label;

/**
 * Where a trip starts: the point the person chose, else where the device is, else the place Today saved from their own position.
 * Never a searched city or the city guessed from the network: its centre is not where anyone is standing.
 */
export function tripStart(
  chosen: TripPoint | null,
  device: TripPoint | null,
  active: SavedPlace,
  label: string,
): TripPoint | null {
  if (chosen) return chosen;
  if (device) return device;
  if (!isGpsPlace(active)) return null;
  return {
    name: myLocationLabel(label, active.name),
    lat: active.latitude,
    lng: active.longitude,
    ...(active.approximate ? { approximate: true } : {}),
  };
}

export function useRoutePlanner(
  opts: { paused?: boolean; active?: boolean } = {},
) {
  const { paused = false, active = true } = opts;
  const online = useOnlineStatus();
  const { activePlace } = usePlaces();
  const { lang, s } = useI18n();
  const myLocation = s('myLocation');

  const [originOverride, setOriginOverride] = useState<TripPoint | null>(null);
  const [device, setDevice] = useState<TripPoint | null>(null);
  const origin = useMemo(
    () => tripStart(originOverride, device, activePlace, myLocation),
    [originOverride, device, activePlace, myLocation],
  );
  // The destination is always the person's own choice: there is no default trip.
  const [destination, setDestinationOverride] = useState<TripPoint | null>(
    null,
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

  const ready = origin !== null && destination !== null;
  // Routes cover India only: a trip with an end elsewhere is not requested.
  const coverageGap = useMemo(
    () =>
      origin && destination ? routeCoverageGap(origin, destination) : null,
    [origin, destination],
  );
  const liveState = useRoutes(
    origin ? toRoutePoint(origin) : NOWHERE,
    destination ? toRoutePoint(destination) : NOWHERE,
    mode,
    ready && !paused && !retryPause && coverageGap === null,
    retryNonce,
  );
  // Routes found for an earlier trip must not linger on the map once an end moves outside coverage.
  const routesState = ready && coverageGap === null ? liveState : IDLE_STATE;
  const routes = useMemo<RouteOption[]>(
    () =>
      routesState.status === 'available' ? rankRoutes(routesState.routes) : [],
    [routesState],
  );
  const selected = routes.find((r) => r.id === selectedId) ?? routes[0];

  const noticeCounter = useRef(0);
  const showLocateFail = useCallback(() => {
    noticeCounter.current += 1;
    setNotice({ id: noticeCounter.current });
  }, []);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const setOrigin = useCallback((loc: TripPoint) => {
    setOriginOverride(loc);
    setSelectedId(null);
    setNotice(null);
  }, []);
  const setDestination = useCallback((loc: TripPoint) => {
    setDestinationOverride(loc);
    setSelectedId(null);
    setNotice(null);
  }, []);
  const setMode = useCallback((next: RouteTravelMode) => {
    setModeState(next);
    setSelectedId(null);
  }, []);
  const select = useCallback((id: string) => setSelectedId(id), []);

  /** Reads the device's position into `device`; resolves to it, or to null when the device would not say. */
  const readDevice = useCallback(async (): Promise<TripPoint | null> => {
    const found = await currentPosition();
    if (!found.ok || !mountedRef.current) return null;
    const { latitude: lat, longitude: lng } = found.fix;
    const approximate = isApproximate(found.fix);
    rememberFix({ latitude: lat, longitude: lng });
    const here: TripPoint = {
      name: myLocation,
      lat,
      lng,
      ...(approximate ? { approximate } : {}),
    };
    setDevice(here);
    void reverseLocality(lat, lng, { lang }).then((area) => {
      if (!area || !mountedRef.current) return;
      const name = myLocationLabel(
        myLocation,
        nameForFix(area, approximate).name,
      );
      setDevice((cur) =>
        cur && cur.lat === lat && cur.lng === lng ? { ...cur, name } : cur,
      );
    });
    return here;
  }, [lang, myLocation]);

  // Location already allowed: start from where they are, without a prompt.
  const looked = useRef(false);
  useEffect(() => {
    if (!active || looked.current) return;
    looked.current = true;
    if (typeof navigator === 'undefined' || !navigator.permissions?.query)
      return;
    navigator.permissions
      .query({ name: 'geolocation' as PermissionName })
      .then((status) => (status.state === 'granted' ? readDevice() : undefined))
      .catch(() => undefined);
  }, [active, readDevice]);

  const [locating, setLocating] = useState(false);
  /** "Use my location": may show the permission prompt. */
  const locate = useCallback(() => {
    if (isGeolocationInsecure()) {
      showLocateFail();
      return;
    }
    setLocating(true);
    setNotice(null);
    void readDevice().then((here) => {
      if (!mountedRef.current) return;
      setLocating(false);
      if (here) setOriginOverride(null);
      else showLocateFail();
    });
  }, [readDevice, showLocateFail]);

  const swap = useCallback(() => {
    if (!origin || !destination) return;
    setOriginOverride(destination);
    setDestinationOverride(origin);
    setSelectedId(null);
  }, [origin, destination]);

  const retry = useCallback(() => {
    setRetryNonce((n) => n + 1);
    setRetryPause(true);
  }, []);

  const state: RoutePlannerState = !ready
    ? 'setup'
    : coverageGap !== null || routesState.status === 'error'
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
    select,
    failure,
    retry,
    notice,
    locate,
    locating,
    online,
    coverageGap,
    attribution:
      routesState.status === 'available' ? routesState.attribution : null,
  };
}
