/** Guards every /api route: only this site's own pages may call it, only the methods each route serves, small bodies, and a per-IP request budget. Keeps the OpenRouteService and data.gov.in keys from being spent by other sites or scripts. */

interface Ctx {
  request: Request;
  next: () => Promise<Response>;
}

const WINDOW_MS = 60_000;
/** Requests per IP per minute, per edge isolate. Generous for a person, tight for a script. */
const BUDGET: Record<string, number> = {
  '/api/routes': 20,
  '/api/translate': 40,
  default: 120,
};
const MAX_BODY = 16 * 1024;
const hits = new Map<string, { n: number; reset: number }>();

const deny = (
  status: number,
  error: string,
  extra: Record<string, string> = {},
) =>
  new Response(JSON.stringify({ error }), {
    status,
    headers: {
      'content-type': 'application/json',
      'cache-control': 'no-store',
      ...extra,
    },
  });

/** Same-origin only. Browsers send Sec-Fetch-Site and, on POST, Origin; a request from another site fails here. */
function crossSite(request: Request, url: URL): boolean {
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin' && site !== 'none') return true;
  const origin = request.headers.get('origin');
  if (origin && origin !== url.origin) return true;
  // Writes must prove they come from a page: a POST with no Origin is a script.
  return request.method === 'POST' && !origin;
}

const MAX_HIT_ENTRIES = 5000;
let lastPruneAt = 0;

function overBudget(ip: string, path: string, now: number): number {
  const limit = BUDGET[path] ?? BUDGET.default;
  const key = `${ip}|${path in BUDGET ? path : 'default'}`;
  const slot = hits.get(key);
  if (!slot || now >= slot.reset) {
    if (hits.size >= MAX_HIT_ENTRIES && !hits.has(key)) {
      if (now - lastPruneAt >= WINDOW_MS / 2) {
        lastPruneAt = now;
        for (const [k, v] of hits) if (now >= v.reset) hits.delete(k);
      }
      if (hits.size >= MAX_HIT_ENTRIES) {
        const oldest = hits.keys().next().value;
        if (oldest !== undefined) hits.delete(oldest);
      }
    }
    hits.set(key, { n: 1, reset: now + WINDOW_MS });
    return 0;
  }
  slot.n += 1;
  return slot.n > limit ? Math.ceil((slot.reset - now) / 1000) : 0;
}

export const onRequest = async ({ request, next }: Ctx): Promise<Response> => {
  const url = new URL(request.url);
  if (
    request.method !== 'GET' &&
    request.method !== 'POST' &&
    request.method !== 'HEAD'
  )
    return deny(405, 'Method not allowed', { allow: 'GET, POST' });
  if (crossSite(request, url)) return deny(403, 'Forbidden');
  const rawLen = request.headers.get('content-length');
  if (rawLen !== null) {
    const length = Number(rawLen);
    if (!Number.isFinite(length) || length < 0 || length > MAX_BODY)
      return deny(413, 'Request too large');
  }

  const ip = request.headers.get('cf-connecting-ip') ?? 'local';
  const wait = overBudget(ip, url.pathname, Date.now());
  if (wait)
    return deny(429, 'Too many requests', { 'retry-after': String(wait) });

  const res = await next();
  const out = new Response(res.body, res);
  out.headers.set('x-content-type-options', 'nosniff');
  out.headers.set('cross-origin-resource-policy', 'same-origin');
  return out;
};
