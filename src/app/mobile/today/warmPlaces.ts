/** Loads the air for every saved place in the background once Today has settled, so switching places paints at once from cache instead of
 * showing skeletons. One combined history+current request per place (it seeds the live cache Today reads first), one place at a time so the
 * active place's own request always goes first; repeats are deduped by the loader. Skipped with sample data, offline and on Save-Data. */
import { useEffect, useRef } from 'react';
import { loadAirHistory } from '../../lib/air';
import { usePrefs } from '../../hooks/usePrefs';
import type { SavedPlace } from '../../data/profile';

/** Fresh enough: the loader's own cache keeps a place for about this long, so warming again sooner is wasted. */
const REWARM_MS = 10 * 60_000;

const MAX_WARMED = 64;

export function useWarmPlaces(places: SavedPlace[], activeId: string) {
  const { prefs } = usePrefs();
  const warmed = useRef(new Map<string, number>());
  const active = useRef(activeId);
  active.current = activeId;
  const key = places
    .map((p) => `${p.id}@${p.latitude},${p.longitude}`)
    .join('|');

  useEffect(() => {
    if (prefs.sampleData || !navigator.onLine) return;
    if (
      (navigator as Navigator & { connection?: { saveData?: boolean } })
        .connection?.saveData
    )
      return;
    const ctrl = new AbortController();
    const timer = window.setTimeout(async () => {
      for (const p of places) {
        if (ctrl.signal.aborted) return;
        const k = `${p.id}@${p.latitude},${p.longitude}`;
        const at = warmed.current.get(k) ?? 0;
        if (p.id === active.current || Date.now() - at < REWARM_MS) continue;
        if (warmed.current.size >= MAX_WARMED && !warmed.current.has(k)) {
          const oldest = warmed.current.keys().next().value;
          if (oldest !== undefined) warmed.current.delete(oldest);
        }
        warmed.current.set(k, Date.now());
        await loadAirHistory(
          {
            id: p.id,
            name: p.name,
            latitude: p.latitude,
            longitude: p.longitude,
          },
          { signal: ctrl.signal },
        ).catch(() => undefined);
      }
    }, 1500);
    return () => {
      ctrl.abort();
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, prefs.sampleData]);
}
