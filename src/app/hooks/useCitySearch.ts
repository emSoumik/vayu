import { useCallback, useEffect, useState } from 'react';
import type { Lang } from '../i18n/strings';
import { searchPlaceHits } from '../lib/geo/places';
import { meetsMinQuery, searchPlaces, type GeoPlace } from '../lib/geo/search';

export const CITY_SEARCH_DEBOUNCE_MS = 200;

interface Settled {
  key: string;
  results: GeoPlace[];
  error: string | null;
}

/**
 * Worldwide search as you type: cities by default, or with `scope: 'any'` every kind of place (stations, restaurants,
 * streets, areas), ranked near `near`; if that service is down it falls back to cities. `results` / `loading` / `error` describe the current query only.
 * `previous` holds the last answer that arrived for an earlier query (null when there was none yet), so a
 * list can stay on screen, dimmed, while the next keystroke is answered instead of flashing empty.
 */
export function useCitySearch(
  query: string,
  opts: {
    lang?: Lang;
    home?: string;
    /** false = idle (offline, or search not shown) */
    enabled?: boolean;
    scope?: 'city' | 'any';
    /** Ranking bias for scope 'any'. */
    near?: { latitude: number; longitude: number } | null;
  } = {},
): {
  results: GeoPlace[];
  loading: boolean;
  error: string | null;
  previous: GeoPlace[] | null;
  retry: () => void;
} {
  const { lang = 'en', home, enabled = true, scope = 'city', near } = opts;
  const nearLat = near ? Math.round(near.latitude * 1000) / 1000 : null;
  const nearLng = near ? Math.round(near.longitude * 1000) / 1000 : null;
  const q = query.trim();
  const active = enabled && meetsMinQuery(q);
  const key = `${scope}|${lang}|${q}`;
  const [state, setState] = useState<Settled | null>(null);
  const [lastOk, setLastOk] = useState<GeoPlace[] | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      const cities = () =>
        searchPlaces(q, { signal: controller.signal, lang, home });
      const request =
        scope === 'any'
          ? searchPlaceHits(q, {
              signal: controller.signal,
              lang,
              near:
                nearLat != null && nearLng != null
                  ? { latitude: nearLat, longitude: nearLng }
                  : null,
            }).catch((e: unknown) => {
              if (controller.signal.aborted) throw e;
              return cities();
            })
          : cities();
      request
        .then((results) => {
          if (controller.signal.aborted) return;
          setState({ key, results, error: null });
          setLastOk(results);
        })
        .catch((e: unknown) => {
          if (controller.signal.aborted) return;
          setState({
            key,
            results: [],
            error: e instanceof Error ? e.message : 'City search failed.',
          });
        });
    }, CITY_SEARCH_DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, lang, home, active, key, attempt, scope, nearLat, nearLng]);

  const retry = useCallback(() => {
    setState(null);
    setAttempt((n) => n + 1);
  }, []);

  if (!active)
    return {
      results: [],
      loading: false,
      error: null,
      previous: lastOk,
      retry,
    };
  const current = state?.key === key ? state : null;
  return {
    results: current?.results ?? [],
    loading: !current,
    error: current?.error ?? null,
    previous: current ? null : lastOk,
    retry,
  };
}
