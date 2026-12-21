/** Cloudflare Pages Function: search places, stations, restaurants, streets and areas. Proxies Photon (OpenStreetMap) so the browser only talks to this origin. */
import { parsePhoton } from '../../src/app/lib/geo/photon';
import { nextMetroCity, parseQuery } from '../../src/app/lib/geo/placeIntent';
import { rankPlaceHits } from '../../src/app/lib/geo/placeRank';
import { meetsMinQuery } from '../../src/app/lib/geo/search';

const PHOTON_URL = 'https://photon.komoot.io';
const TIMEOUT_MS = 5000;
/** The second lookup of a category query is a bonus: it may not hold the answer up for long. */
const EXTRA_TIMEOUT_MS = 3000;
/** Photon's /reverse with a tag filter lists the nearest places of that kind, nearest first. */
const NEAREST_LIMIT = '20';
const NEXT_CITY_LIMIT = '8';
const NEXT_CITY_RADIUS_KM = '15';

export const json = (
  body: unknown,
  status = 200,
  cache = 'no-store',
): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': cache },
  });

/** One Photon request. A list value repeats the parameter (`osm_tag` filters are OR-ed). */
export async function photon(
  path: string,
  params: Record<string, string | readonly string[]>,
  signal: AbortSignal,
  timeoutMs = TIMEOUT_MS,
): Promise<unknown> {
  const url = new URL(path, PHOTON_URL);
  for (const [k, v] of Object.entries(params)) {
    if (typeof v === 'string') url.searchParams.set(k, v);
    else for (const item of v) url.searchParams.append(k, item);
  }
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), timeoutMs);
  const onAbort = () => timeout.abort();
  if (signal.aborted) onAbort();
  else signal.addEventListener('abort', onAbort, { once: true });
  try {
    const res = await fetch(url, {
      signal: timeout.signal,
      headers: {
        'user-agent': 'Vayu/0.1 (air-aware routes)',
        accept: 'application/json',
      },
    });
    if (!res.ok) throw new Error(`photon ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', onAbort);
  }
}

export const coord = (v: string | null, max: number): number | null => {
  if (v == null || v.trim() === '') return null;
  const n = Number(v);
  return Number.isFinite(n) && Math.abs(n) <= max ? n : null;
};
const PHOTON_LANGS = new Set(['en', 'de', 'fr', 'it']);
/** Photon natively serves en, de, fr, it; all other languages (ja, zh, hi, kn, ta, etc.) get 'default' (local native script). */
export const photonLang = (lang: string | null) =>
  lang && PHOTON_LANGS.has(lang) ? lang : 'default';

interface Ctx {
  request: Request;
}

/**
 * GET /api/places?q=indiranagar metro&lat=12.97&lng=77.59&lang=en -> { results: PlaceHit[] } (lat/lng only rank).
 * At most two Photon requests, in parallel:
 * - a bare category word near a point ("metro", "atm near me"): the nearest of that kind (/reverse with osm_tag
 *   filters), plus the next metro city's stations for "metro", or a text search for the category's own words;
 * - a category and a name ("metro indiranagar"): the text search, plus the name alone filtered to that category;
 * - anything else: the text search.
 * Ranked by placeRank.rankPlaceHits. A 502 only when every request failed.
 */
export const onRequestGet = async ({ request }: Ctx): Promise<Response> => {
  const params = new URL(request.url).searchParams;
  const q = (params.get('q') ?? '').trim();
  if (!meetsMinQuery(q) || q.length > 100) return json({ results: [] });
  const lat = coord(params.get('lat'), 90);
  const lng = coord(params.get('lng'), 180);
  const lang = photonLang(params.get('lang'));
  // About 100 m, so rows come back in true nearest-first order; only about 1 km (two decimals) is passed on to Photon.
  const here =
    lat != null && lng != null
      ? { latitude: Number(lat.toFixed(3)), longitude: Number(lng.toFixed(3)) }
      : null;
  const bias: Record<string, string> = here
    ? {
        lat: here.latitude.toFixed(2),
        lon: here.longitude.toFixed(2),
        location_bias_scale: '0.3',
      }
    : {};
  const signal = request.signal;
  const { intent, rest } = parseQuery(q);
  const calls: Promise<unknown>[] = [];
  if (intent && here && !rest.length) {
    const nearest = (
      p: { latitude: number; longitude: number },
      limit: string,
      radius: string,
      timeout?: number,
    ) =>
      photon(
        '/reverse',
        {
          lat: p.latitude.toFixed(2),
          lon: p.longitude.toFixed(2),
          limit,
          radius,
          osm_tag: intent.tags,
          lang,
        },
        signal,
        timeout,
      );
    calls.push(nearest(here, NEAREST_LIMIT, String(intent.radiusKm)));
    const next = intent.nextCity ? nextMetroCity(here) : null;
    calls.push(
      next
        ? nearest(next, NEXT_CITY_LIMIT, NEXT_CITY_RADIUS_KM, EXTRA_TIMEOUT_MS)
        : photon(
            '/api/',
            { q: intent.text, limit: '25', lang, ...bias },
            signal,
            EXTRA_TIMEOUT_MS,
          ),
    );
  } else {
    calls.push(photon('/api/', { q, limit: '25', lang, ...bias }, signal));
    // A one- or two-letter name ("metro i" while typing) is not worth a second request.
    if (intent && rest.join('').length >= 3) {
      // OSM often maps a metro station twice: the station node and its building.
      const tags = intent.categories.includes('station')
        ? [...intent.tags, 'building:train_station']
        : intent.tags;
      calls.push(
        photon(
          '/api/',
          { q: rest.join(' '), limit: '10', lang, ...bias, osm_tag: tags },
          signal,
          EXTRA_TIMEOUT_MS,
        ),
      );
    }
  }
  const settled = await Promise.allSettled(calls);
  if (settled.every((s) => s.status === 'rejected'))
    return json({ error: 'Place search is temporarily unavailable.' }, 502);
  const rows = settled.flatMap((s) =>
    s.status === 'fulfilled' ? parsePhoton(s.value) : [],
  );
  // A partial answer is only cached briefly, so the full one replaces it soon.
  const cache = settled.some((s) => s.status === 'rejected')
    ? 'public, max-age=60'
    : 'public, max-age=300';
  return json({ results: rankPlaceHits(rows, q, here, 8) }, 200, cache);
};
