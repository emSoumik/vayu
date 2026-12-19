/** Cloudflare Pages Function: name the popular area a point is in. Proxies Photon (OpenStreetMap) so the browser only talks to this origin. */
import { localityFromPhoton } from '../../src/app/lib/geo/photon';
import { coord, json, photon, photonLang } from './places';

interface Ctx { request: Request }

/** The second call: the areas, towns and stations around, so a well-known area can beat the ward that holds the point. */
/** The context call is a bonus: past this it is dropped, so "My location" still gets a name inside its 2.5 s budget. */
const CONTEXT_TIMEOUT_MS = 1800;
const CONTEXT_TAGS = ['place:suburb', 'place:quarter', 'place:town', 'place:city', 'railway:station', 'public_transport:station', 'amenity:bus_station'];

/** GET /api/reverse?lat=12.978&lng=77.641&lang=en -> { locality: { name, area, street? } | null } */
export const onRequestGet = async ({ request }: Ctx): Promise<Response> => {
  const params = new URL(request.url).searchParams;
  const lat = coord(params.get('lat'), 90);
  const lng = coord(params.get('lng'), 180);
  if (lat == null || lng == null) return json({ error: 'lat and lng must be valid coordinates.' }, 400);
  // 4 decimals is about 11 m: plenty to name a locality, and it is what gets cached.
  const point = { lat: lat.toFixed(4), lon: lng.toFixed(4), lang: photonLang(params.get('lang')) };
  // Two Photon calls in parallel (see localityName.ts): ten features within 3 km vote for the area they are in, and
  // the suburbs, towns and stations within 5 km add areas and the station names that show which ones are well known.
  const [near, around] = await Promise.allSettled([
    photon('/reverse', { ...point, limit: '10', radius: '3' }, request.signal),
    photon('/reverse', { ...point, limit: '20', radius: '5', osm_tag: CONTEXT_TAGS }, request.signal, CONTEXT_TIMEOUT_MS),
  ]);
  if (near.status === 'rejected') return json({ error: 'Place lookup is temporarily unavailable.' }, 502);
  const context = around.status === 'fulfilled' ? around.value : undefined;
  const locality = localityFromPhoton(near.value, context, { lat: Number(point.lat), lon: Number(point.lon) });
  // Without the context the name can be the ward rather than the well-known area: cache that only briefly.
  return json({ locality }, 200, context ? 'public, max-age=86400' : 'public, max-age=300');
};
