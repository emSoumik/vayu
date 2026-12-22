/** Guards every /api route: only this site's own pages may call it, only the methods each route serves, small bodies, and a per-IP request budget kept in memory (so a flood never reaches the database). Keeps the OpenRouteService key from being spent by other sites or scripts. */

import { isOpenHouse } from '../../src/shared/control';
import { throughDoor } from '../../src/server/control/adminDoor';
import type { Env } from '../../src/server/control/db';
import { maybePrune } from '../../src/server/control/limits';
import { networkOf } from '../../src/server/control/person';
import { getSettings } from '../../src/server/control/settings';
import { notFound } from '../../src/server/http';

interface Ctx {
  request: Request;
  env: Env;
  next: () => Promise<Response>;
  waitUntil?: (promise: Promise<unknown>) => void;
}

const WINDOW_MS = 60_000;
/** Requests per IP per minute, per edge isolate. Generous for a person, tight for a script. */
const BUDGET: Record<string, number> = {
  '/api/routes': 20,
  '/api/translate': 40,
  // The admin panel: sign-in is strict, the rest is for one person.
  '/api/admin/login': 10,
  admin: 60,
  default: 120,
};
/** While open house is on, the budgets grow this much. Never removed. */
const OPEN_HOUSE_FACTOR = 10;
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
  // Writes must prove they come from a page: a POST or PUT with no Origin is a script.
  return request.method !== 'GET' && request.method !== 'HEAD' && !origin;
}

const MAX_HIT_ENTRIES = 5000;
let lastPruneAt = 0;

/** Which budget a path draws from. */
function budgetName(path: string): string {
  if (path in BUDGET) return path;
  return path.startsWith('/api/admin/') ? 'admin' : 'default';
}

/** Counts a request. Returns its place in this minute and when the minute ends. */
function countHit(
  ip: string,
  name: string,
  now: number,
): { n: number; reset: number } {
  const key = `${ip}|${name}`;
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
    const fresh = { n: 1, reset: now + WINDOW_MS };
    hits.set(key, fresh);
    return fresh;
  }
  slot.n += 1;
  return slot;
}

export const onRequest = async ({
  request,
  env,
  next,
  waitUntil,
}: Ctx): Promise<Response> => {
  const url = new URL(request.url);
  // Pages matches paths in any case and with a trailing slash, so the budgets must too.
  const path = url.pathname.toLowerCase().replace(/\/+$/, '');
  const adminPath = path === '/api/admin' || path.startsWith('/api/admin/');
  // To anyone who has not opened the private address, the admin routes do not exist.
  const admin = adminPath && (await throughDoor(request, env));
  const hidden = adminPath && !admin;
  if (
    request.method !== 'GET' &&
    request.method !== 'POST' &&
    request.method !== 'HEAD' &&
    !(admin && request.method === 'PUT')
  )
    return deny(405, 'Method not allowed', {
      allow: admin ? 'GET, POST, PUT' : 'GET, POST',
    });
  if (crossSite(request, url)) return deny(403, 'Forbidden');
  const rawLen = request.headers.get('content-length');
  if (rawLen !== null) {
    const length = Number(rawLen);
    if (!Number.isFinite(length) || length < 0 || length > MAX_BODY)
      return deny(413, 'Request too large');
  }

  const ip = networkOf(request.headers.get('cf-connecting-ip') ?? 'local');
  const now = Date.now();
  const name = hidden ? 'default' : budgetName(path);
  const limit = BUDGET[name];
  const slot = countHit(ip, name, now);
  if (slot.n > limit) {
    // Only a request already over budget asks whether open house is on, so a flood never reaches D1.
    const lifted =
      name !== '/api/admin/login' &&
      name !== 'admin' &&
      slot.n <= limit * OPEN_HOUSE_FACTOR &&
      isOpenHouse(await getSettings(env), now);
    if (!lifted)
      return deny(429, 'Too many requests', {
        'retry-after': String(Math.ceil((slot.reset - now) / 1000)),
      });
  }

  await maybePrune(env, waitUntil);
  const res = hidden ? notFound() : await next();
  const out = new Response(res.body, res);
  out.headers.set('x-content-type-options', 'nosniff');
  out.headers.set('cross-origin-resource-policy', 'same-origin');
  return out;
};
