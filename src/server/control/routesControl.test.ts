import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearOrsCache, onRequestPost } from '../../../functions/api/routes';
import { DEFAULT_SETTINGS, parseSettings } from '../../shared/control';
import type { Env } from './db';
import { clearSettingsCache, saveSettings } from './settings';
import { resetOrsGate } from './orsGate';
import { fakeDb } from './testDb';
import { clearPendingCounts, readUsage } from './usage';

const KEY = 'ors-secret-key-123';
let counter = 0;
const body = (extra: Record<string, unknown> = {}) => ({
  origin: { latitude: 12.9716, longitude: 77.5946 },
  // A new destination each time, so the answer cache never helps unless a test wants it to.
  destination: {
    latitude: 12.9763,
    longitude: 77.5929 + (counter += 1) * 0.0007,
  },
  mode: 'walk',
  maxAlternatives: 3,
  ...extra,
});
const ask = (b: unknown, env: Env, ip = '203.0.113.1') =>
  onRequestPost({
    request: new Request('https://vayu.test/api/routes', {
      method: 'POST',
      headers: { 'cf-connecting-ip': ip },
      body: JSON.stringify(b),
    }),
    env,
  });

const orsFeature = {
  geometry: {
    type: 'LineString',
    coordinates: [
      [77.5946, 12.9716],
      [77.5929, 12.9763],
    ],
  },
  properties: { summary: { duration: 600, distance: 1200 } },
};
// Polyline6 for two nearby points in Bengaluru.
function encode6(points: Array<[number, number]>): string {
  let last: [number, number] = [0, 0];
  let out = '';
  const put = (value: number) => {
    let v = value < 0 ? ~(value << 1) : value << 1;
    while (v >= 0x20) {
      out += String.fromCharCode((0x20 | (v & 0x1f)) + 63);
      v >>= 5;
    }
    out += String.fromCharCode(v + 63);
  };
  for (const [lat, lng] of points) {
    const a = Math.round(lat * 1e6);
    const b = Math.round(lng * 1e6);
    put(a - last[0]);
    put(b - last[1]);
    last = [a, b];
  }
  return out;
}
const valhallaTrip = () => ({
  summary: { time: 700, length: 1.3 },
  legs: [
    {
      shape: encode6([
        [12.9716, 77.5946],
        [12.9763, 77.5929],
      ]),
    },
  ],
});

interface Upstream {
  ors?: () => Response | Promise<Response>;
  valhalla?: () => Response;
}
function stub(up: Upstream) {
  const calls = { ors: 0, valhalla: 0 };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('heigit')) {
        calls.ors += 1;
        return up.ors ? up.ors() : Response.json({ features: [orsFeature] });
      }
      if (url.includes('valhalla')) {
        calls.valhalla += 1;
        return up.valhalla
          ? up.valhalla()
          : Response.json({
              trip: valhallaTrip(),
              alternates: [{ trip: valhallaTrip() }],
            });
      }
      if (url.includes('open-meteo'))
        return Response.json([
          { current: { pm2_5: 40, time: '2026-08-13T10:00:00Z' } },
        ]);
      return new Response('', { status: 503 });
    }),
  );
  return calls;
}

let env: Env;
beforeEach(() => {
  clearOrsCache();
  clearSettingsCache();
  clearPendingCounts();
  resetOrsGate();
  env = { DB: fakeDb(), OPENROUTESERVICE_API_KEY: KEY };
});
afterEach(() => vi.unstubAllGlobals());

const setSettings = (patch: object) =>
  saveSettings(env, parseSettings(patch, DEFAULT_SETTINGS)).then(
    clearSettingsCache,
  );

describe('ORS fallback', () => {
  for (const [name, status] of [
    ['rate limited', 429],
    ['refused', 401],
    ['forbidden', 403],
    ['broken', 500],
  ] as const) {
    it(`uses Valhalla for the whole answer when ORS is ${name}`, async () => {
      const calls = stub({ ors: () => new Response('{}', { status }) });
      const res = await ask(body(), env);
      expect(res.status).toBe(200);
      const json = (await res.json()) as { attribution: string };
      expect(json.attribution).toBe('Valhalla');
      expect(JSON.stringify(json)).not.toContain(KEY);
      expect(calls.valhalla).toBeGreaterThan(0);
    });
  }

  it('skips ORS for a while after it says 429 or refuses the key', async () => {
    const calls = stub({ ors: () => new Response('{}', { status: 429 }) });
    await ask(body(), env);
    const before = calls.ors;
    await ask(body(), env);
    expect(calls.ors).toBe(before);
  });

  it('uses Valhalla with no key at all, and says 503 busy only when both fail', async () => {
    stub({});
    expect((await ask(body(), { DB: env.DB })).status).toBe(200);
    stub({
      ors: () => new Response('{}', { status: 500 }),
      valhalla: () => new Response('{}', { status: 500 }),
    });
    const res = await ask(body(), env);
    expect(res.status).toBe(503);
    expect(res.headers.get('retry-after')).toBe('30');
    expect(await res.json()).toMatchObject({ code: 'busy' });
  });

  it('names only the providers whose routes it returns', async () => {
    stub({});
    const json = (await (
      await ask(body({ maxAlternatives: 1 }), env)
    ).json()) as {
      attribution: string;
    };
    expect(json.attribution).not.toContain('Valhalla');
  });
});

describe('caps', () => {
  it('never lets concurrent requests spend more than the daily cap', async () => {
    await setSettings({
      routes: { dailyCap: 3, minuteCap: 60, personPerMinute: 60 },
    });
    const calls = stub({});
    const results = await Promise.all(
      Array.from({ length: 12 }, (_, i) =>
        ask(body({ maxAlternatives: 1 }), env, `203.0.113.${i + 1}`),
      ),
    );
    expect(results.every((r) => r.status === 200)).toBe(true);
    expect(calls.ors).toBeLessThanOrEqual(3);
    const today = (await readUsage(env.DB!, 1))[0].counts;
    expect(today.ors).toBe(3);
    expect(today.backup).toBeGreaterThanOrEqual(9);
  });

  it('a cache hit costs no ORS slot', async () => {
    await setSettings({ routes: { dailyCap: 1, personPerMinute: 60 } });
    const calls = stub({});
    const same = body({ maxAlternatives: 1 });
    await ask(same, env);
    await ask(same, env);
    await ask(same, env);
    expect(calls.ors).toBe(1);
    // Written at most once per 20 seconds, so a flood of repeats can't use up the database.
    expect((await readUsage(env.DB!, 1))[0].counts.cached).toBe(1);
  });
});

describe('visitor limits', () => {
  it('says limited with retry-after, and open house lifts it', async () => {
    await setSettings({ routes: { personPerMinute: 2 } });
    stub({});
    const statuses: number[] = [];
    let limited: Response | null = null;
    for (let i = 0; i < 4; i += 1) {
      const res = await ask(body({ maxAlternatives: 1 }), env, '198.51.100.20');
      statuses.push(res.status);
      if (res.status === 429) limited = res;
    }
    expect(statuses).toEqual([200, 200, 429, 429]);
    expect(await limited!.json()).toMatchObject({ code: 'limited' });
    expect(Number(limited!.headers.get('retry-after'))).toBeGreaterThan(0);
    await setSettings({ routes: { personPerMinute: 2 }, openHouse: 'on' });
    expect(
      (await ask(body({ maxAlternatives: 1 }), env, '198.51.100.20')).status,
    ).toBe(200);
  });

  it('works with no database at all', async () => {
    stub({});
    const res = await ask(body({ maxAlternatives: 1 }), {
      OPENROUTESERVICE_API_KEY: KEY,
    });
    expect(res.status).toBe(200);
  });

  it('holds the in-memory limit when the database is down', async () => {
    let down = false;
    const flaky: Env = {
      DB: fakeDb({ failing: () => down }),
      OPENROUTESERVICE_API_KEY: KEY,
    };
    down = true;
    stub({});
    const results = await Promise.all(
      Array.from({ length: 30 }, () =>
        ask(body({ maxAlternatives: 1 }), flaky, '198.51.100.30'),
      ),
    );
    expect(results.filter((r) => r.status === 429).length).toBeGreaterThan(0);
    expect(results.filter((r) => r.status === 200).length).toBeGreaterThan(0);
  });
});

describe('guards', () => {
  it('refuses trips outside India or over 150 km before any provider', async () => {
    const calls = stub({});
    const outside = await ask(
      body({ origin: { latitude: 51.5, longitude: -0.12 } }),
      env,
    );
    const far = await ask(
      body({ destination: { latitude: 19.07, longitude: 72.87 } }),
      env,
    );
    expect([outside.status, far.status]).toEqual([400, 400]);
    expect(calls.ors + calls.valhalla).toBe(0);
  });

  it('says off when the owner switched routes off', async () => {
    await setSettings({ routes: { enabled: false } });
    const res = await ask(body(), env);
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ code: 'off' });
  });
});

describe('holes the review found', () => {
  it('spends no ORS call when the database is there but failing', async () => {
    let down = false;
    env = {
      DB: fakeDb({ failing: () => down }),
      OPENROUTESERVICE_API_KEY: KEY,
    };
    const calls = stub({});
    down = true;
    const res = await ask(body(), env);
    expect(res.status).toBe(200);
    expect(calls.ors).toBe(0);
  });

  it('keeps the first backup routes when asking for more fails', async () => {
    let n = 0;
    stub({
      ors: () => new Response('{}', { status: 500 }),
      valhalla: () =>
        (n += 1) === 1
          ? Response.json({ trip: valhallaTrip() })
          : new Response('{}', { status: 500 }),
    });
    expect((await ask(body(), env)).status).toBe(200);
  });

  it('spends one ORS call, not two, on a point with no road near it', async () => {
    const calls = stub({ ors: () => new Response('{}', { status: 404 }) });
    await ask(body(), env);
    expect(calls.ors).toBe(1);
  });
});
