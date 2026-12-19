import { useEffect, useMemo, useRef, useState } from 'react';
import {
  buildSampleHistory,
  loadAirHistory,
  readCachedAirHistory,
  readFreshAirHistory,
  FRESH_MS,
  type AirHistory,
  type AirLocation,
} from '../lib/air';
import { usePrefs } from './usePrefs';

export type AirHistoryState =
  | { status: 'loading' }
  | { status: 'available'; history: AirHistory; fetching?: boolean }
  | { status: 'error'; message: string };

const placeKey = ({ latitude, longitude, timeZone }: AirLocation) => `${latitude},${longitude},${timeZone ?? ''}`;

/** Pull to refresh: every screen showing this place asks the network again, past the fresh window. */
const forced = new Set<() => void>();
export function refreshAirHistory() {
  forced.forEach((fn) => fn());
}

function cachedState(location: AirLocation): AirHistoryState {
  // Fetched minutes ago (a reload, a remount, a place switched back to): it is live data, so nothing is pending.
  const fresh = readFreshAirHistory(location);
  if (fresh) return { status: 'available', history: fresh, fetching: false };
  const cached = readCachedAirHistory(location);
  return cached ? { status: 'available', history: cached, fetching: true } : { status: 'loading' };
}

/**
 * About nine days of hourly modelled AQI (six back, today, two ahead) in the place's own timezone.
 * With sample data on it returns a deterministic illustrative history and makes no request.
 * Screens calling this for the same place share one network request.
 */
export function useAirHistory(location: AirLocation): AirHistoryState {
  const { prefs } = usePrefs();
  const sample = prefs.sampleData;
  const { latitude, longitude, timeZone } = location;
  // Stale-while-revalidate: the last saved copy for the place paints at once; the fetch below replaces it.
  const [state, setState] = useState<AirHistoryState>(() => (sample ? { status: 'loading' } : cachedState(location)));
  const seededFor = useRef(sample ? '' : placeKey(location));

  // Bumped when a fresh copy expires while the screen stays open, so the data keeps up without a reload.
  const [tick, setTick] = useState(0);
  const force = useRef(false);
  useEffect(() => {
    const fn = () => {
      force.current = true;
      setTick((n) => n + 1);
    };
    forced.add(fn);
    return () => void forced.delete(fn);
  }, []);

  useEffect(() => {
    if (sample) return;
    const controller = new AbortController();
    const key = placeKey({ latitude, longitude, timeZone });
    if (seededFor.current !== key) setState(cachedState({ latitude, longitude, timeZone }));
    seededFor.current = '';
    const forceNow = force.current;
    force.current = false;
    const fresh = forceNow ? null : readFreshAirHistory({ latitude, longitude, timeZone });
    if (fresh) {
      // Already live: no request. Come back when it stops being fresh (FRESH_MS after it was fetched, or the next clock hour if sooner).
      const at = Date.parse(fresh.fetchedAt);
      const due = Math.min(at + FRESH_MS, (Math.floor(at / 3_600_000) + 1) * 3_600_000);
      const id = window.setTimeout(() => setTick((n) => n + 1), Math.max(1000, due - Date.now() + 500));
      return () => window.clearTimeout(id);
    }
    void loadAirHistory(
      { latitude, longitude, timeZone },
      { signal: controller.signal, force: forceNow },
    ).then((result) => {
      if (!controller.signal.aborted) {
        setState(
          result.status === 'available'
            ? { ...result, fetching: false }
            : result,
        );
      }
    });
    return () => controller.abort();
  }, [latitude, longitude, timeZone, sample, tick]);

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

  return sampleState ?? state;
}
