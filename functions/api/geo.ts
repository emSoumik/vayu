/** Cloudflare Pages Function: approximate visitor location from the edge (no third-party API, no permission prompt). */
interface CfGeo {
  city?: string;
  region?: string;
  country?: string;
  timezone?: string;
  latitude?: string;
  longitude?: string;
}

interface PagesContext {
  request: Request & { cf?: CfGeo };
}

export const onRequestGet = ({ request }: PagesContext): Response => {
  const cf = request.cf ?? {};
  const latitude = Number(cf.latitude);
  const longitude = Number(cf.longitude);
  const hasCoords =
    cf.latitude != null &&
    cf.longitude != null &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude);
  const body =
    cf.city && hasCoords
      ? {
          city: cf.city,
          region: cf.region ?? null,
          country: cf.country ?? null,
          timezone: cf.timezone ?? null,
          latitude,
          longitude,
        }
      : null;
  return new Response(JSON.stringify(body), {
    headers: {
      'content-type': 'application/json',
      // Per-visitor answer: never share between users.
      'cache-control': 'private, max-age=3600',
    },
  });
};
