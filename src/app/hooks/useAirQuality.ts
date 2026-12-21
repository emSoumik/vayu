import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  clearAirQualityCache,
  createSampleAir,
  deviceTimeZone,
  loadAirQuality,
  peekLiveAir,
  readCachedAir,
  useOnlineStatus,
  type AirLocation,
  type AirQualityResult,
} from '../lib/air';
import {
  refreshAirHistory,
  useAirHistory,
  type AirHistoryState,
} from './useAirHistory';
import { usePrefs } from './usePrefs';
import { getAirReading, type AirReading } from '../components/now/airReading';

export interface UseAirQuality {
  result: AirQualityResult | null;
  /** Display-safe reading with explicit provenance (fresh, stale, offline, demo). */
  reading: AirReading | null;
  loading: boolean;
  online: boolean;
  /** The place's IANA zone (the device's until the place's is known): use it, not the device clock, to find "now". Always set by the hook; optional so test fixtures need not supply it. */
  timeZone?: string;
  refresh: () => void;
}

const isAt = (
  r: AirQualityResult | null,
  latitude: number,
  longitude: number,
) =>
  !!r &&
  Math.abs(r.reading.location.latitude - latitude) < 1e-6 &&
  Math.abs(r.reading.location.longitude - longitude) < 1e-6;

function cachedResult(location: AirLocation): AirQualityResult | null {
  const fresh = peekLiveAir(location);
  if (fresh) return { reading: fresh, status: 'Live air data' };
  const reading = readCachedAir(location);
  return reading ? { reading, status: 'Last known air data' } : null;
}

function liveFromHistoryOrCache(
  location: AirLocation,
  historyState: AirHistoryState,
): AirQualityResult | null {
  const fresh = peekLiveAir(location);
  if (fresh) return { reading: fresh, status: 'Live air data' };
  if (
    historyState.status === 'available' &&
    !historyState.fetching &&
    historyState.history.source === 'live' &&
    historyState.history.current
  ) {
    return {
      reading: { ...historyState.history.current, location },
      status: 'Live air data',
    };
  }
  return null;
}

/**
 * Loads current modelled air for a location, reusing the combined Open-Meteo history+current
 * fetch so Today and Trends share a single network request per place.
 * With sample data on it returns the demo reading synchronously and makes no request.
 */
export function useAirQuality(location: AirLocation): UseAirQuality {
  const online = useOnlineStatus();
  const { prefs } = usePrefs();
  const sample = prefs.sampleData;
  const historyState = useAirHistory(location);
  const { latitude, longitude, name, id, timeZone: placeZone } = location;

  const [state, setState] = useState<{
    result: AirQualityResult | null;
    loading: boolean;
  }>(() => ({
    result: sample ? null : cachedResult(location),
    loading: !sample && !peekLiveAir(location),
  }));
  const controller = useRef<AbortController | null>(null);

  const fetchStandalone = useCallback(
    (bypassCache: boolean) => {
      controller.current?.abort();
      if (sample) return;
      const loc: AirLocation = {
        latitude,
        longitude,
        name,
        id,
        timeZone: placeZone,
      };
      if (bypassCache) clearAirQualityCache(loc);
      const next = new AbortController();
      controller.current = next;
      setState((prev) => ({
        result: isAt(prev.result, latitude, longitude)
          ? prev.result
          : (cachedResult(loc) ?? prev.result),
        loading: true,
      }));
      void loadAirQuality(loc, { signal: next.signal, bypassCache }).then(
        (r) => {
          if (next.signal.aborted) return;
          setState({ result: r, loading: false });
        },
      );
    },
    [latitude, longitude, name, id, placeZone, sample],
  );

  const refresh = useCallback(() => {
    if (sample) return;
    clearAirQualityCache({
      latitude,
      longitude,
      name,
      id,
      timeZone: placeZone,
    });
    setState((prev) => ({ ...prev, loading: true }));
    refreshAirHistory();
  }, [latitude, longitude, name, id, placeZone, sample]);

  useEffect(() => {
    if (sample) {
      controller.current?.abort();
      return;
    }
    const loc: AirLocation = {
      latitude,
      longitude,
      name,
      id,
      timeZone: placeZone,
    };
    const ready = liveFromHistoryOrCache(loc, historyState);
    if (ready) {
      setState({ result: ready, loading: false });
      return;
    }
    const settledWithoutLiveCurrent =
      historyState.status === 'error' ||
      (historyState.status === 'available' && !historyState.fetching);
    if (settledWithoutLiveCurrent) {
      fetchStandalone(false);
      return () => controller.current?.abort();
    }
    setState((prev) => ({
      result: isAt(prev.result, latitude, longitude)
        ? prev.result
        : (cachedResult(loc) ?? prev.result),
      loading: true,
    }));
    return () => controller.current?.abort();
  }, [
    sample,
    latitude,
    longitude,
    name,
    id,
    placeZone,
    online,
    historyState,
    fetchStandalone,
  ]);

  const sampleResult = useMemo<AirQualityResult | null>(
    () =>
      sample
        ? createSampleAir({
            latitude,
            longitude,
            name,
            id,
            timeZone: placeZone,
          })
        : null,
    [sample, latitude, longitude, name, id, placeZone],
  );

  const result = sample ? sampleResult : state.result;
  const loading = sample ? false : state.loading;
  const history =
    historyState.status === 'available' ? historyState.history : null;

  const reading = useMemo<AirReading | null>(
    () => (result ? getAirReading(result, online || sample, history) : null),
    [result, online, sample, history],
  );

  return {
    result,
    reading,
    loading,
    online,
    timeZone: history?.timeZone ?? placeZone ?? deviceTimeZone(),
    refresh,
  };
}
