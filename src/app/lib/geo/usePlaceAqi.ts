import { useCallback, useEffect, useMemo, useReducer } from 'react';
import { usePrefs } from '../../hooks/usePrefs';
import { useOnlineStatus } from '../air/connectivity';
import { aqiKey, cachedAqi, loadPlaceAqi, type AqiPoint } from './placeAqi';

/**
 * Live AQI beside places in a list. Returns a lookup: a number, null (no value there) or undefined (not
 * loaded: still loading, offline, failed, or sample data is on, when the list must not show numbers that
 * disagree with the demo readings elsewhere).
 */
export function usePlaceAqi(points: AqiPoint[]): { aqiFor: (p: AqiPoint) => number | null | undefined; loading: boolean } {
  const { prefs } = usePrefs();
  const online = useOnlineStatus();
  const enabled = !prefs.sampleData && online;
  const [version, bump] = useReducer((n: number) => n + 1, 0);
  const signature = useMemo(() => [...new Set(points.map(aqiKey))].sort().join('|'), [points]);
  const loading = useMemo(
    () => enabled && points.some((p) => cachedAqi(p) === undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- version re-checks the cache after a load
    [enabled, signature, version],
  );

  useEffect(() => {
    if (!enabled) return;
    const missing = points.filter((p) => cachedAqi(p) === undefined);
    if (!missing.length) return;
    const controller = new AbortController();
    loadPlaceAqi(missing, { signal: controller.signal })
      .catch(() => undefined)
      .then(() => {
        if (!controller.signal.aborted) bump();
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the signature stands in for the points array
  }, [enabled, signature]);

  const aqiFor = useCallback(
    (p: AqiPoint) => (enabled ? cachedAqi(p) : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- version re-reads the cache after a load
    [enabled, version],
  );
  return { aqiFor, loading };
}
