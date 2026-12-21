/** Browser side of /api/places (any place: stations, restaurants, streets, areas) and /api/reverse (name for a point). */
import type { Lang } from '../../i18n/strings';
import { meetsMinQuery, type GeoPlace } from './search';
import type { Locality, PlaceHit } from './photon';

export type { Locality, PlaceCategory, PlaceHit } from './photon';

export const PLACES_URL = '/api/places';
export const REVERSE_URL = '/api/reverse';
const PHOTON_REVERSE_URL = 'https://photon.komoot.io/reverse';
const PHOTON_LANGS = new Set(['en', 'de', 'fr', 'it']);
const directPhotonLang = (lang: Lang) =>
  PHOTON_LANGS.has(lang) ? lang : 'default';

/** Searches any kind of place. `near` only ranks nearby places first. Throws when the service is unavailable. */
export async function searchPlaceHits(
  query: string,
  opts: {
    signal?: AbortSignal;
    lang?: Lang;
    near?: { latitude: number; longitude: number } | null;
    fetch?: typeof fetch;
  } = {},
): Promise<GeoPlace[]> {
  const q = query.trim();
  if (!meetsMinQuery(q)) return [];
  const url = new URL(PLACES_URL, window.location.origin);
  url.searchParams.set('q', q);
  url.searchParams.set('lang', opts.lang ?? 'en');
  if (opts.near) {
    // Three decimals (about 100 m) so "nearest first" is in true order; the server hands Photon only two.
    url.searchParams.set('lat', opts.near.latitude.toFixed(3));
    url.searchParams.set('lng', opts.near.longitude.toFixed(3));
  }
  const res = await (opts.fetch ?? fetch)(url, { signal: opts.signal });
  if (!res.ok) throw new Error('Place search is unavailable.');
  const body = (await res.json()) as { results?: PlaceHit[] };
  return (body.results ?? []).map((h) => ({
    id: h.id,
    name: h.name,
    area: h.area,
    latitude: h.latitude,
    longitude: h.longitude,
    kind: h.category,
    category: h.category,
    country: h.country,
    countryCode: h.countryCode,
  }));
}

const MAX_RESOLVED_CACHE = 128;
const resolved = new Map<string, Locality | null>();
function cacheResolved(k: string, value: Locality | null): void {
  if (resolved.has(k)) resolved.delete(k);
  else if (resolved.size >= MAX_RESOLVED_CACHE) {
    const oldest = resolved.keys().next().value;
    if (oldest !== undefined) resolved.delete(oldest);
  }
  resolved.set(k, value);
}
const inflight = new Map<string, Promise<Locality | null>>();
const key = (lat: number, lng: number, lang: Lang) =>
  `${lang}|${lat.toFixed(4)},${lng.toFixed(4)}`;
/** Bumped when the naming rules change, so day-long HTTP caches don't keep serving the old names. */
const NAMING_VERSION = '3';

async function fetchJsonWithTimeout(
  url: URL,
  timeoutMs: number,
  fetchFn: typeof fetch,
): Promise<{ ok: true; data: unknown } | { ok: false }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchFn(url, { signal: controller.signal });
    if (!res.ok) return { ok: false };
    return { ok: true, data: await res.json() };
  } catch {
    return { ok: false };
  } finally {
    clearTimeout(timer);
  }
}

async function fallbackPhotonLocality(
  latitude: number,
  longitude: number,
  lang: Lang,
  timeoutMs: number,
  fetchFn: typeof fetch,
): Promise<Locality | null> {
  const url = new URL(PHOTON_REVERSE_URL);
  url.searchParams.set('lat', latitude.toFixed(4));
  url.searchParams.set('lon', longitude.toFixed(4));
  url.searchParams.set('lang', directPhotonLang(lang));
  url.searchParams.set('limit', '10');
  url.searchParams.set('radius', '3');
  const res = await fetchJsonWithTimeout(url, timeoutMs, fetchFn);
  if (!res.ok) return null;
  const { localityFromPhoton } = await import('./photon');
  return localityFromPhoton(res.data, undefined, {
    lat: latitude,
    lon: longitude,
  });
}

/**
 * The popular area a point is in ("Indiranagar" + "Bengaluru, Karnataka"), or null when it can't be
 * named in time (offline, service down, open water). Falls back directly to Photon when /api/reverse
 * is unreachable or hung. Never throws; answers are cached for the session.
 */
export function reverseLocality(
  latitude: number,
  longitude: number,
  opts: { lang?: Lang; timeoutMs?: number; fetch?: typeof fetch } = {},
): Promise<Locality | null> {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude))
    return Promise.resolve(null);
  const lang = opts.lang ?? 'en';
  const fetchFn = opts.fetch ?? fetch;
  const k = key(latitude, longitude, lang);
  if (resolved.has(k)) return Promise.resolve(resolved.get(k) ?? null);
  let request = inflight.get(k);
  if (!request) {
    const budget = opts.timeoutMs ?? 4000;
    const primaryMs = Math.min(budget, 2000);
    const url = new URL(REVERSE_URL, window.location.origin);
    url.searchParams.set('lat', latitude.toFixed(4));
    url.searchParams.set('lng', longitude.toFixed(4));
    url.searchParams.set('lang', lang);
    url.searchParams.set('v', NAMING_VERSION);
    request = fetchJsonWithTimeout(url, primaryMs, fetchFn)
      .then(async (primary) => {
        if (primary.ok) {
          const body = primary.data as { locality?: Locality | null };
          const locality = body.locality ?? null;
          cacheResolved(k, locality);
          return locality;
        }
        const fallback = await fallbackPhotonLocality(
          latitude,
          longitude,
          lang,
          Math.max(2000, budget),
          fetchFn,
        );
        if (fallback) cacheResolved(k, fallback);
        return fallback;
      })
      .finally(() => {
        inflight.delete(k);
      });
    inflight.set(k, request);
  }
  return request;
}

/**
 * A name and "City, State" for the device's own position: the popular area when it can be found in time, else `fallback`.
 * Never throws.
 */
export async function nameCurrentSpot(
  latitude: number,
  longitude: number,
  fallback: { name: string; area: string },
  opts: {
    lang?: Lang;
    timeoutMs?: number;
    reverse?: typeof reverseLocality;
  } = {},
): Promise<{ name: string; area: string; named: boolean }> {
  const here = await (opts.reverse ?? reverseLocality)(latitude, longitude, {
    lang: opts.lang,
    timeoutMs: opts.timeoutMs ?? 2500,
  }).catch(() => null);
  if (!here?.name) return { ...fallback, named: false };
  return { name: here.name, area: here.area || fallback.area, named: true };
}

/** Test hook: forget every cached name. */
export function clearLocalityCache(): void {
  resolved.clear();
  inflight.clear();
}
