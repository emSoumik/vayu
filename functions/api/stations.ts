/** Cloudflare Pages Function: the nearest official CPCB station's reading for a point, as `{ station }` (null whenever there is nothing honest to show). */
import { isValidLatLng, jsonResponse } from '../../src/server/http';
import { stationNear } from '../../src/server/stations';
import type { PagesContext } from '../../src/server/control/db';

export const onRequestGet = async (
  context: PagesContext,
): Promise<Response> => {
  const { request, env } = context;
  const url = new URL(request.url);
  const lat = Number(url.searchParams.get('lat'));
  const lng = Number(url.searchParams.get('lng'));
  if (
    !url.searchParams.get('lat') ||
    !url.searchParams.get('lng') ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    !isValidLatLng(lat, lng)
  )
    return jsonResponse({ error: 'Invalid coordinates.' }, 400);
  // Two decimals is about a kilometre: the answer, the cache and the distance all use the rounded point.
  const station = await stationNear(
    env,
    Math.round(lat * 100) / 100,
    Math.round(lng * 100) / 100,
    (promise) => context.waitUntil?.(promise),
  );
  return jsonResponse(
    { station },
    200,
    station ? 'public, max-age=900' : 'public, max-age=300',
  );
};
