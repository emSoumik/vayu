import { useEffect, useRef, useState } from 'react';
import {
  loadRoutes,
  type RouteLoadResult,
  type RouteTravelMode,
} from '../lib/routes';

export type RoutesState =
  { status: 'idle' } | { status: 'loading' } | RouteLoadResult;

interface Point {
  latitude: number;
  longitude: number;
}

const CLIENT_CACHE_TTL_MS = 3 * 60 * 1000;
const MAX_CLIENT_CACHE_ENTRIES = 24;

type AvailableRouteResult = Extract<RouteLoadResult, { status: 'available' }>;

interface CachedClientEntry {
  result: AvailableRouteResult;
  expiresAt: number;
}

const clientRouteCache = new Map<string, CachedClientEntry>();

function routeCacheKey(
  oLat: number,
  oLng: number,
  dLat: number,
  dLng: number,
  mode: RouteTravelMode,
): string {
  return `${mode}:${oLat.toFixed(4)},${oLng.toFixed(4)}:${dLat.toFixed(4)},${dLng.toFixed(4)}`;
}

function readClientCache(key: string): AvailableRouteResult | null {
  const entry = clientRouteCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    clientRouteCache.delete(key);
    return null;
  }
  return entry.result;
}

function writeClientCache(key: string, result: AvailableRouteResult): void {
  if (
    clientRouteCache.size >= MAX_CLIENT_CACHE_ENTRIES &&
    !clientRouteCache.has(key)
  ) {
    const oldest = clientRouteCache.keys().next().value;
    if (oldest !== undefined) clientRouteCache.delete(oldest);
  }
  clientRouteCache.set(key, {
    result,
    expiresAt: Date.now() + CLIENT_CACHE_TTL_MS,
  });
}

/** Clear in-memory client route cache (for tests or explicit retry). */
export function clearClientRouteCache(): void {
  clientRouteCache.clear();
}

/**
 * Loads road routes with air ratings from /api/routes. Aborts on input change.
 * Pass `enabled=false` to hold the request (e.g. while a picker is open).
 * Increment `refreshNonce` to bypass the short-lived in-memory client cache.
 */
export function useRoutes(
  origin: Point,
  destination: Point,
  mode: RouteTravelMode,
  enabled = true,
  refreshNonce = 0,
): RoutesState {
  const { latitude: oLat, longitude: oLng } = origin;
  const { latitude: dLat, longitude: dLng } = destination;
  const currentKey = routeCacheKey(oLat, oLng, dLat, dLng, mode);
  const requestKey = `${currentKey}#${refreshNonce}`;

  const lastNonceRef = useRef<{ key: string; nonce: number }>({
    key: currentKey,
    nonce: refreshNonce,
  });
  const shouldBypassCache =
    refreshNonce !== lastNonceRef.current.nonce &&
    currentKey === lastNonceRef.current.key;

  const [record, setRecord] = useState<{ key: string; state: RoutesState }>(
    () => {
      if (!enabled || (oLat === dLat && oLng === dLng) || refreshNonce > 0) {
        return { key: requestKey, state: { status: 'idle' } };
      }
      const cached = readClientCache(currentKey);
      return { key: requestKey, state: cached ?? { status: 'idle' } };
    },
  );

  useEffect(() => {
    if (!enabled) return;
    const isExplicitRetry =
      refreshNonce !== lastNonceRef.current.nonce &&
      currentKey === lastNonceRef.current.key;
    lastNonceRef.current = { key: currentKey, nonce: refreshNonce };
    if (oLat === dLat && oLng === dLng) {
      setRecord({
        key: requestKey,
        state: {
          status: 'error',
          routes: [],
          fetchedAt: new Date().toISOString(),
          message: 'Start and destination are the same place.',
        },
      });
      return;
    }
    if (!isExplicitRetry) {
      const cached = readClientCache(currentKey);
      if (cached) {
        setRecord({ key: requestKey, state: cached });
        return;
      }
    }
    const controller = new AbortController();
    setRecord({ key: requestKey, state: { status: 'loading' } });
    void loadRoutes({
      origin: { latitude: oLat, longitude: oLng },
      destination: { latitude: dLat, longitude: dLng },
      mode,
      maxAlternatives: 3,
      signal: controller.signal,
    }).then((result) => {
      if (controller.signal.aborted) return;
      if (
        result.status === 'available' &&
        result.routes.some((r) => r.pollution.pm25 !== null)
      ) {
        writeClientCache(currentKey, result);
      }
      setRecord({ key: requestKey, state: result });
    });
    return () => controller.abort();
  }, [
    oLat,
    oLng,
    dLat,
    dLng,
    mode,
    enabled,
    refreshNonce,
    currentKey,
    requestKey,
  ]);

  if (!enabled) return record.state;
  if (record.key === requestKey) return record.state;
  if (oLat === dLat && oLng === dLng) {
    return {
      status: 'error',
      routes: [],
      fetchedAt: new Date().toISOString(),
      message: 'Start and destination are the same place.',
    };
  }
  if (!shouldBypassCache) {
    const cached = readClientCache(currentKey);
    if (cached) return cached;
  }
  return { status: 'loading' };
}
