import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import {
  FRESH_MS,
  buildSampleHistory,
  loadAirHistory,
  readCachedAirHistory,
  readFreshAirHistory,
  registerAirCacheResetHook,
  type AirHistory,
  type AirLocation,
} from '../lib/air';
import { usePrefs } from './usePrefs';

export type AirHistoryState =
  | { status: 'loading' }
  | { status: 'available'; history: AirHistory; fetching?: boolean }
  | { status: 'error'; message: string };

interface PlaceStore {
  key: string;
  location: AirLocation;
  state: AirHistoryState;
  listeners: Set<() => void>;
  controller: AbortController | null;
  timer: number | null;
  started: boolean;
}

const MAX_IDLE_STORES = 16;
const stores = new Map<string, PlaceStore>();

const placeKey = ({ latitude, longitude, timeZone }: AirLocation) =>
  `${latitude},${longitude},${timeZone ?? ''}`;

function cachedState(location: AirLocation): AirHistoryState {
  // Fetched minutes ago (a reload, a remount, a place switched back to): it is live data, so nothing is pending.
  const fresh = readFreshAirHistory(location);
  if (fresh) return { status: 'available', history: fresh, fetching: false };
  const cached = readCachedAirHistory(location);
  return cached
    ? { status: 'available', history: cached, fetching: true }
    : { status: 'loading' };
}

function clearTimers(store: PlaceStore): void {
  if (store.timer !== null) {
    window.clearTimeout(store.timer);
    store.timer = null;
  }
}

function notifyStore(store: PlaceStore): void {
  store.listeners.forEach((fn) => fn());
}

function scheduleExpiry(store: PlaceStore, fetchedAt: string): void {
  clearTimers(store);
  const at = Date.parse(fetchedAt);
  if (!Number.isFinite(at)) return;
  const due = Math.min(
    at + FRESH_MS,
    (Math.floor(at / 3_600_000) + 1) * 3_600_000,
  );
  store.timer = window.setTimeout(
    () => {
      store.timer = null;
      if (store.listeners.size > 0) startFetch(store, false);
    },
    Math.max(1000, due - Date.now() + 500),
  );
}

function startFetch(store: PlaceStore, force: boolean): void {
  store.controller?.abort();
  clearTimers(store);
  if (!force) {
    const fresh = readFreshAirHistory(store.location);
    if (fresh) {
      store.state = { status: 'available', history: fresh, fetching: false };
      scheduleExpiry(store, fresh.fetchedAt);
      notifyStore(store);
      return;
    }
  }
  const controller = new AbortController();
  store.controller = controller;
  void loadAirHistory(store.location, {
    signal: controller.signal,
    force,
  }).then((result) => {
    if (controller.signal.aborted || store.controller !== controller) return;
    store.controller = null;
    store.state =
      result.status === 'available' ? { ...result, fetching: false } : result;
    if (result.status === 'available' && result.history.source === 'live') {
      scheduleExpiry(store, result.history.fetchedAt);
    }
    notifyStore(store);
  });
}

function pruneIdleStores(): void {
  let idleCount = 0;
  for (const s of stores.values()) if (s.listeners.size === 0) idleCount++;
  if (idleCount <= MAX_IDLE_STORES) return;
  for (const [k, s] of stores) {
    if (s.listeners.size === 0) {
      clearTimers(s);
      s.controller?.abort();
      stores.delete(k);
      if (--idleCount <= MAX_IDLE_STORES) break;
    }
  }
}

function getOrCreateStore(location: AirLocation): PlaceStore {
  const key = placeKey(location);
  const existing = stores.get(key);
  if (existing) return existing;
  const store: PlaceStore = {
    key,
    location: {
      latitude: location.latitude,
      longitude: location.longitude,
      timeZone: location.timeZone,
    },
    state: cachedState(location),
    listeners: new Set(),
    controller: null,
    timer: null,
    started: false,
  };
  stores.set(key, store);
  pruneIdleStores();
  return store;
}

export function resetAirHistoryStore(): void {
  for (const store of stores.values()) {
    clearTimers(store);
    store.controller?.abort();
    store.controller = null;
    store.started = false;
  }
  stores.clear();
}

registerAirCacheResetHook(resetAirHistoryStore);

/** Pull to refresh: every screen showing this place asks the network again, past the fresh window. */
export function refreshAirHistory() {
  for (const store of stores.values()) {
    if (store.listeners.size > 0) startFetch(store, true);
  }
}

const LOADING_STATE: AirHistoryState = { status: 'loading' };

/**
 * About nine days of hourly modelled AQI (six back, today, two ahead) in the place's own timezone.
 * With sample data on it returns a deterministic illustrative history and makes no request.
 * All hooks on the screen share one reactive store, one parsed history object, and one network request.
 */
export function useAirHistory(location: AirLocation): AirHistoryState {
  const { prefs } = usePrefs();
  const sample = prefs.sampleData;
  const { latitude, longitude, timeZone } = location;
  const key = placeKey({ latitude, longitude, timeZone });

  const store = useMemo(
    () => (sample ? null : getOrCreateStore({ latitude, longitude, timeZone })),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed by coordinate + timeZone string
    [sample, key],
  );

  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      if (!store) return () => {};
      store.listeners.add(onStoreChange);
      return () => {
        store.listeners.delete(onStoreChange);
        if (store.listeners.size === 0) {
          queueMicrotask(() => {
            if (store.listeners.size === 0) {
              clearTimers(store);
              store.controller?.abort();
              store.controller = null;
              store.started = false;
              pruneIdleStores();
            }
          });
        }
      };
    },
    [store],
  );

  const getSnapshot = useCallback(
    () => (store ? store.state : LOADING_STATE),
    [store],
  );

  const liveState = useSyncExternalStore(
    subscribe,
    getSnapshot,
    () => LOADING_STATE,
  );

  useEffect(() => {
    if (sample || !store || store.started) return;
    store.started = true;
    startFetch(store, false);
  }, [sample, store]);

  const sampleState = useMemo<AirHistoryState | null>(
    () =>
      sample
        ? {
            status: 'available',
            history: buildSampleHistory({ latitude, longitude, timeZone }),
          }
        : null,
    [sample, latitude, longitude, timeZone],
  );

  return sampleState ?? liveState;
}
