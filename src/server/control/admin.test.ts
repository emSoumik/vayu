import { beforeEach, describe, expect, it } from 'vitest';
import { onRequest as guard } from '../../../functions/api/admin/_middleware';
import { onRequestPost as login } from '../../../functions/api/admin/login';
import { onRequestGet as session } from '../../../functions/api/admin/session';
import { onRequestGet as state } from '../../../functions/api/admin/state';
import { onRequestPut as putSettings } from '../../../functions/api/admin/settings';
import { onRequestPost as logoutAll } from '../../../functions/api/admin/logout-all';
import { onRequestPost as check } from '../../../functions/api/admin/check';
import { onRequestGet as config } from '../../../functions/api/config';
import { onRequest as apiGuard } from '../../../functions/api/_middleware';
import { makeSession, COOKIE } from './adminAuth';
import { openDoor } from './adminDoor';
import { onRequest as adminPage } from '../../../functions/admin/[[path]]';
import { onRequest as unknownApi } from '../../../functions/api/[[path]]';
import { clearLimitMemory } from './limits';
import { clearSettingsCache } from './settings';
import { fakeDb } from './testDb';
import type { Env } from './db';

const PASSWORD = 'correct horse battery staple';
const ADDRESS = 'quiet-river-stone-42';
const ORIGIN = 'https://vayu.test';
const call = (path: string, init: RequestInit = {}) =>
  new Request(`${ORIGIN}${path}`, {
    ...init,
    headers: {
      origin: ORIGIN,
      'cf-connecting-ip': '198.51.100.7',
      ...(init.headers as Record<string, string>),
    },
  });
const post = (path: string, body: unknown, headers = {}) =>
  call(path, { method: 'POST', body: JSON.stringify(body), headers });
const cookieOf = (res: Response) =>
  (res.headers.get('set-cookie') ?? '').split(';')[0];

let env: Env;
beforeEach(() => {
  clearLimitMemory();
  clearSettingsCache();
  env = {
    DB: fakeDb(),
    ADMIN_PASSWORD: PASSWORD,
    ADMIN_PATH: ADDRESS,
    OPENROUTESERVICE_API_KEY: 'ors-secret-key',
  };
});

const door = async () =>
  (await openDoor(env, `/admin/${ADDRESS}`))!.split(';')[0];

const signIn = async () => {
  const res = await login({
    request: post('/api/admin/login', { password: PASSWORD }),
    env,
  });
  expect(res.status).toBe(200);
  return cookieOf(res);
};
const guarded = (request: Request, e = env) =>
  guard({ request, env: e, next: async () => Response.json({ ok: true }) });

describe('admin sign-in', () => {
  it('sets a hardened cookie and opens the guard', async () => {
    const res = await login({
      request: post('/api/admin/login', { password: PASSWORD }),
      env,
    });
    const header = res.headers.get('set-cookie') ?? '';
    expect(header).toMatch(/^__Host-vayu_admin=\d+\.[0-9a-f]{24}\./);
    for (const part of [
      'HttpOnly',
      'Secure',
      'SameSite=Strict',
      'Path=/',
      'Max-Age=43200',
    ])
      expect(header).toContain(part);
    const ok = await guarded(
      call('/api/admin/state', { headers: { cookie: cookieOf(res) } }),
    );
    expect(ok.status).toBe(200);
  });

  it('refuses without a cookie, with forged, expired and old-epoch cookies', async () => {
    const cookie = await signIn();
    expect((await guarded(call('/api/admin/state'))).status).toBe(401);
    expect(
      (
        await guarded(
          call('/api/admin/state', { headers: { cookie: `${COOKIE}=1.2.3` } }),
        )
      ).status,
    ).toBe(401);
    const [expiry, nonce, sig] = cookie.split('=')[1].split('.');
    const forged = `${COOKIE}=${Number(expiry) + 5}.${nonce}.${sig}`;
    expect(
      (await guarded(call('/api/admin/state', { headers: { cookie: forged } })))
        .status,
    ).toBe(401);
    const expired = await makeSession(env, 'x', Date.now() - 13 * 3600_000);
    expect(
      (
        await guarded(
          call('/api/admin/state', {
            headers: { cookie: `${COOKIE}=${expired}` },
          }),
        )
      ).status,
    ).toBe(401);
    // Sign out everywhere: the old cookie dies.
    await logoutAll({ request: post('/api/admin/logout-all', {}), env });
    expect(
      (await guarded(call('/api/admin/state', { headers: { cookie } }))).status,
    ).toBe(401);
  });

  it('locks a network out after five wrong passwords, even in parallel', async () => {
    const tries = await Promise.all(
      Array.from({ length: 12 }, () =>
        login({
          request: post('/api/admin/login', { password: 'wrong' }),
          env,
        }),
      ),
    );
    const statuses = tries.map((t) => t.status);
    expect(statuses.filter((s) => s === 401)).toHaveLength(5);
    expect(statuses.filter((s) => s === 429)).toHaveLength(7);
    expect(
      tries[11].headers.get('retry-after') ??
        tries.find((t) => t.status === 429)!.headers.get('retry-after'),
    ).toBeTruthy();
    const right = await login({
      request: post('/api/admin/login', { password: PASSWORD }),
      env,
    });
    expect(right.status).toBe(429);
  });

  it('gives one generic error for every failure', async () => {
    const bodies = await Promise.all(
      [{ password: 'nope' }, { password: 5 }, {}, 'junk'].map(async (b) =>
        (await login({ request: post('/api/admin/login', b), env })).json(),
      ),
    );
    expect(new Set(bodies.map((b) => JSON.stringify(b))).size).toBe(1);
  });
});

describe('admin fails closed', () => {
  it('no password, short password, or no database', async () => {
    for (const bad of [
      { ...env, ADMIN_PASSWORD: undefined },
      { ...env, ADMIN_PASSWORD: 'short' },
      { ...env, DB: undefined },
    ]) {
      expect((await guarded(call('/api/admin/state'), bad)).status).toBe(503);
      const res = await login({
        request: post('/api/admin/login', { password: PASSWORD }),
        env: bad,
      });
      expect(res.status).toBe(503);
      expect(res.headers.get('set-cookie')).toBeNull();
    }
    const s = await session({
      request: call('/api/admin/session'),
      env: { ...env, DB: undefined },
    });
    expect(await s.json()).toEqual({ auth: 'no-database' });
    expect(
      await (
        await session({ request: call('/api/admin/session'), env })
      ).json(),
    ).toEqual({ auth: 'signed-out' });
  });
});

describe('settings', () => {
  it('merges a partial body inside the hard limits and logs it in plain words', async () => {
    const cookie = await signIn();
    const res = await putSettings({
      request: call('/api/admin/settings', {
        method: 'PUT',
        headers: { cookie },
        body: JSON.stringify({
          routes: { dailyCap: 1500, personPerMinute: 9999 },
          map: { cartoKey: 'abc' },
        }),
      }),
      env,
    });
    const body = (await res.json()) as {
      settings: {
        routes: {
          dailyCap: number;
          personPerMinute: number;
          minuteCap: number;
        };
      };
      log: { what: string }[];
    };
    expect(body.settings.routes.dailyCap).toBe(1500);
    expect(body.settings.routes.personPerMinute).toBe(60);
    expect(body.settings.routes.minuteCap).toBe(35);
    expect(body.log.map((l) => l.what)).toContain(
      'Daily route limit 1800 to 1500',
    );
    const pub = await (
      await config({ request: call('/api/config'), env })
    ).json();
    expect(JSON.stringify(pub)).not.toContain('dailyCap');
  });

  it('never puts a secret in any admin response', async () => {
    const cookie = await signIn();
    const withKeys = { ...env, DATA_GOV_IN_API_KEY: 'datagov-secret-key' };
    for (const res of [
      await state({
        request: call('/api/admin/state', { headers: { cookie } }),
        env: withKeys,
      }),
      await check({
        request: post('/api/admin/check', { target: 'nope' }, { cookie }),
        env: withKeys,
      }),
      await session({
        request: call('/api/admin/session', { headers: { cookie } }),
        env: withKeys,
      }),
    ]) {
      const text = await res.text();
      expect(text).not.toContain('secret-key');
      expect(text).not.toContain(PASSWORD);
      expect(text).not.toContain('198.51.100.7');
    }
  });
});

describe('api middleware', () => {
  const run = (request: Request, e: Env = env) =>
    apiGuard({
      request,
      env: e,
      next: async () => Response.json({ ok: true }),
    });

  it('refuses a cross-site PUT and a PUT outside admin', async () => {
    const cross = await run(
      new Request(`${ORIGIN}/api/admin/settings`, {
        method: 'PUT',
        headers: { origin: 'https://evil.test', cookie: await door() },
        body: '{}',
      }),
    );
    expect(cross.status).toBe(403);
    const noOrigin = await run(
      new Request(`${ORIGIN}/api/admin/settings`, {
        method: 'PUT',
        headers: { cookie: await door() },
        body: '{}',
      }),
    );
    expect(noOrigin.status).toBe(403);
    expect(
      (await run(call('/api/routes', { method: 'PUT', body: '{}' }))).status,
    ).toBe(405);
    expect(
      (
        await run(
          call('/api/admin/settings', {
            method: 'PUT',
            body: '{}',
            headers: { cookie: await door() },
          }),
        )
      ).status,
    ).toBe(200);
  });

  it('keeps the in-memory budget and only lifts it tenfold in open house', async () => {
    const hit = () =>
      run(
        call('/api/routes', {
          method: 'POST',
          body: '{}',
          headers: { 'cf-connecting-ip': '192.0.2.99' },
        }),
      );
    const first = await Promise.all(Array.from({ length: 25 }, hit));
    expect(first.filter((r) => r.status === 429).length).toBe(5);
    await putSettingsDirect(env, { openHouse: 'on' });
    const more = await Promise.all(Array.from({ length: 30 }, hit));
    expect(more.every((r) => r.status === 200)).toBe(true);
    const flood = await Promise.all(Array.from({ length: 200 }, hit));
    expect(flood.some((r) => r.status === 429)).toBe(true);
  });

  it('gives sign-in its own strict budget even in open house', async () => {
    await putSettingsDirect(env, { openHouse: 'on' });
    const cookie = await door();
    const attempt = () =>
      run(
        post(
          '/api/admin/login',
          { password: 'x' },
          { 'cf-connecting-ip': '192.0.2.50', cookie },
        ),
      );
    const results = await Promise.all(Array.from({ length: 15 }, attempt));
    expect(results.filter((r) => r.status === 429).length).toBe(5);
  });
});

async function putSettingsDirect(e: Env, patch: object) {
  const { saveSettings, readSettingsRow } = await import('./settings');
  const { parseSettings } = await import('../../shared/control');
  const row = await readSettingsRow(e.DB!);
  await saveSettings(e, parseSettings(patch, row.settings));
}

describe('holes the review found', () => {
  it('a settings save racing "sign out everywhere" does not bring old sessions back', async () => {
    const cookie = await signIn();
    const { saveSettings, readSettingsRow } = await import('./settings');
    const before = await readSettingsRow(env.DB!);
    await logoutAll({ request: post('/api/admin/logout-all', {}), env });
    await saveSettings(env, before.settings);
    const res = await guarded(
      call('/api/admin/state', { headers: { cookie } }),
    );
    expect(res.status).toBe(401);
  });

  it('counts path variants and one IPv6 /64 against the same budget', async () => {
    const hit = (path: string, ip: string) =>
      apiGuard({
        request: post(path, {}, { 'cf-connecting-ip': ip }),
        env,
        next: async () => Response.json({ ok: true }),
      });
    const paths = ['/api/routes', '/api/routes/', '/api/ROUTES'];
    const statuses: number[] = [];
    for (let i = 0; i < 24; i += 1)
      statuses.push(
        (await hit(paths[i % 3], `2001:db8:9:9::${(i + 1).toString(16)}`))
          .status,
      );
    expect(statuses.filter((s) => s === 200)).toHaveLength(20);
    expect(statuses.slice(20).every((s) => s === 429)).toBe(true);
  });
});

describe('the private address', () => {
  const run = (request: Request, next: () => Promise<Response>) =>
    apiGuard({ request, env, next });
  const page = (path: string, e: Env = env) =>
    adminPage({
      request: call(path),
      env: {
        ...e,
        ASSETS: {
          fetch: async () => new Response('<html><head></head></html>'),
        },
      },
      next: async () => new Response('the app'),
    });

  it('answers every admin route exactly like one that does not exist', async () => {
    const seen = async (path: string) => {
      const res = await run(post(path, { password: PASSWORD }), async () =>
        unknownApi(),
      );
      return [res.status, await res.text(), JSON.stringify([...res.headers])];
    };
    const nowhere = await seen('/api/nothing-here');
    expect(nowhere[0]).toBe(404);
    for (const path of ['login', 'session', 'state', 'settings'])
      expect(await seen(`/api/admin/${path}`)).toEqual(nowhere);
    expect(await seen('/API/Admin/login/')).toEqual(nowhere);
  });

  it('serves the page only at the address, and opens the routes for that browser', async () => {
    for (const path of [
      '/admin',
      '/admin/',
      '/admin/wrong',
      `/admin/${ADDRESS}x`,
    ])
      expect(await (await page(path)).text()).toBe('the app');
    const res = await page(`/admin/${ADDRESS}`);
    expect(await res.text()).toContain('vayu-page');
    expect(res.headers.get('x-robots-tag')).toContain('noindex');
    expect(res.headers.get('cache-control')).toBe('no-store');
    const reached = await run(
      post('/api/admin/login', {}, { cookie: cookieOf(res) }),
      async () => Response.json({ ok: true }),
    );
    expect(reached.status).toBe(200);
  });

  it('stays shut with no address, a short one, or no password', async () => {
    for (const e of [
      { ...env, ADMIN_PATH: undefined },
      { ...env, ADMIN_PATH: 'short' },
      { ...env, ADMIN_PASSWORD: undefined },
    ])
      expect(
        await (await page(`/admin/${e.ADMIN_PATH ?? ADDRESS}`, e)).text(),
      ).toBe('the app');
  });
});
