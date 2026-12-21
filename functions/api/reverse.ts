/** Cloudflare Pages Function: name the popular area a point is in. Proxies Photon (OpenStreetMap) so the browser only talks to this origin. */
import { localityFromPhoton } from '../../src/app/lib/geo/photon';
import { coord, json, photon, photonLang } from './places';

interface Ctx {
  request: Request;
  waitUntil?: (p: Promise<unknown>) => void;
}

/** The context call is a bonus: past this it is dropped, so "My location" still gets a name inside its 2.5 s budget. */
const CONTEXT_TIMEOUT_MS = 1800;
const RETRY_TIMEOUT_MS = 2500;
const CONTEXT_TAGS = [
  'place:suburb',
  'place:quarter',
  'place:town',
  'place:city',
  'railway:station',
  'public_transport:station',
  'amenity:bus_station',
];

function defaultCache(): Cache | null {
  if (typeof caches === 'undefined' || !('default' in caches)) return null;
  return (caches as unknown as { default: Cache }).default;
}

async function retryNear(
  point: { lat: string; lon: string; lang: string },
  signal: AbortSignal,
): Promise<unknown | undefined> {
  if (signal.aborted) return undefined;
  try {
    return await photon(
      '/reverse',
      { ...point, limit: '10', radius: '3' },
      signal,
      RETRY_TIMEOUT_MS,
    );
  } catch {
    return undefined;
  }
}

/** GET /api/reverse?lat=12.978&lng=77.641&lang=en -> { locality: { name, area, street? } | null } */
export const onRequestGet = async ({
  request,
  waitUntil,
}: Ctx): Promise<Response> => {
  const url = new URL(request.url);
  const params = url.searchParams;
  const lat = coord(params.get('lat'), 90);
  const lng = coord(params.get('lng'), 180);
  if (lat == null || lng == null)
    return json({ error: 'lat and lng must be valid coordinates.' }, 400);
  // 4 decimals is about 11 m: plenty to name a locality, and it is what gets cached.
  const point = {
    lat: lat.toFixed(4),
    lon: lng.toFixed(4),
    lang: photonLang(params.get('lang')),
  };
  const cache = defaultCache();
  const cacheKey = new Request(
    `${url.origin}/api/reverse?lat=${point.lat}&lng=${point.lon}&lang=${point.lang}`,
  );
  const cached = await cache?.match(cacheKey);
  if (cached) return cached;

  // Two Photon calls in parallel (see localityName.ts): ten features within 3 km vote for the area they are in, and
  // the suburbs, towns and stations within 5 km add areas and the station names that show which ones are well known.
  const [near, around] = await Promise.allSettled([
    photon('/reverse', { ...point, limit: '10', radius: '3' }, request.signal),
    photon(
      '/reverse',
      { ...point, limit: '20', radius: '5', osm_tag: CONTEXT_TAGS },
      request.signal,
      CONTEXT_TIMEOUT_MS,
    ),
  ]);

  let nearValue = near.status === 'fulfilled' ? near.value : undefined;
  let context = around.status === 'fulfilled' ? around.value : undefined;
  let hasFullContext = nearValue !== undefined && context !== undefined;

  if (nearValue === undefined) {
    nearValue = await retryNear(point, request.signal);
    if (nearValue !== undefined) {
      hasFullContext = context !== undefined;
    } else if (context !== undefined) {
      nearValue = context;
      context = undefined;
      hasFullContext = false;
    } else {
      return json({ error: 'Place lookup is temporarily unavailable.' }, 502);
    }
  }

  const locality = localityFromPhoton(nearValue, context, {
    lat: Number(point.lat),
    lon: Number(point.lon),
  });
  // Without the context the name can be the ward rather than the well-known area: cache that only briefly.
  const response = json(
    { locality },
    200,
    hasFullContext ? 'public, max-age=86400' : 'public, max-age=300',
  );
  if (cache) {
    const putPromise = cache
      .put(cacheKey, response.clone())
      .catch(() => undefined);
    waitUntil?.(putPromise);
  }
  return response;
};
