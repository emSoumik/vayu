import { useCallback, useEffect, useRef, useState } from 'react';
import {
  loadAirQuality,
  useOnlineStatus,
  type AirLocation,
  type AirQualityResult,
} from '../lib/air';
import { getAirReading, type AirReading } from '../components/now/airReading';

export interface UseAirQuality {
  result: AirQualityResult | null;
  /** Display-safe reading with explicit provenance (fresh, stale, offline, demo). */
  reading: AirReading | null;
  loading: boolean;
  online: boolean;
  refresh: () => void;
}

/** Loads current modelled air for a location, aborting stale requests and refreshing when back online. */
export function useAirQuality(location: AirLocation): UseAirQuality {
  const online = useOnlineStatus();
  const [result, setResult] = useState<AirQualityResult | null>(null);
  const [loading, setLoading] = useState(true);
  const controller = useRef<AbortController | null>(null);
  const { latitude, longitude, name, id } = location;

  const refresh = useCallback(() => {
    controller.current?.abort();
    const next = new AbortController();
    controller.current = next;
    setLoading(true);
    void loadAirQuality(
      { latitude, longitude, name, id },
      { signal: next.signal },
    ).then((r) => {
      if (next.signal.aborted) return;
      setResult(r);
      setLoading(false);
    });
  }, [latitude, longitude, name, id]);

  useEffect(() => {
    refresh();
    return () => controller.current?.abort();
  }, [refresh, online]);

  return {
    result,
    reading: result ? getAirReading(result, online) : null,
    loading,
    online,
    refresh,
  };
}
