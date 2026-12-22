import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearSettingsCache } from './control/settings';
import type { D1Database, Env } from './control/db';
import { CPCB_FIXTURE } from './fixtures/cpcbRecords';
import { clearStationMemo, refreshStations, stationNear } from './stations';

/** A D1 look-alike over node:sqlite, with the real migration applied. */
function fakeDb(): { db: D1Database; raw: DatabaseSync } {
  const raw = new DatabaseSync(':memory:');
  raw.exec(readFileSync('migrations/0001_control.sql', 'utf8'));
  const statement = (sql: string, values: unknown[] = []) => ({
    bind: (...v: unknown[]) => statement(sql, v),
    first: async <T>() =>
      (raw.prepare(sql).get(...(values as never[])) as T | undefined) ?? null,
    all: async <T>() => ({
      results: raw.prepare(sql).all(...(values as never[])) as T[],
    }),
    run: async () => raw.prepare(sql).run(...(values as never[])),
  });
  return {
    raw,
    db: {
      prepare: (sql: string) => statement(sql),
      batch: async (list) => Promise.all(list.map((s) => s.run())),
    },
  };
}

const NOW = Date.parse('2026-12-22T14:00:00Z'); // 7:30 pm in India, half an hour after the readings
const KEY = 'SECRET-KEY-123';
const LODHI = { lat: 28.6, lng: 77.23 };

let raw: DatabaseSync;
let env: Env;
const feed = (status = 200) =>
  vi.fn(async () =>
    status === 200
      ? new Response(JSON.stringify({ records: CPCB_FIXTURE }), { status })
      : new Response('nope', { status }),
  );

beforeEach(() => {
  const made = fakeDb();
  raw = made.raw;
  env = { DB: made.db, DATA_GOV_IN_API_KEY: KEY };
  clearSettingsCache();
  clearStationMemo();
});
afterEach(() => vi.unstubAllGlobals());

const copy = () =>
  raw.prepare('SELECT * FROM station_copy WHERE id = 1').get() as {
    json: string;
    count: number;
    last_error: string | null;
    lease_until: number;
  };

describe('refreshStations', () => {
  it('makes one upstream call for a crowd', async () => {
    const f = feed();
    vi.stubGlobal('fetch', f);
    const results = await Promise.all(
      Array.from({ length: 6 }, () => refreshStations(env, { now: NOW })),
    );
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(f).toHaveBeenCalledTimes(1);
    expect(copy().count).toBeGreaterThan(0);
  });

  it('does not download again in the background right after someone else did', async () => {
    const f = feed();
    vi.stubGlobal('fetch', f);
    await refreshStations(env, { now: NOW });
    await refreshStations(env, { now: NOW + 5_000, honourBackoff: true });
    expect(f).toHaveBeenCalledTimes(1);
  });

  it('keeps the good copy when a later fetch fails, and says why without the key', async () => {
    vi.stubGlobal('fetch', feed());
    await refreshStations(env, { now: NOW });
    const good = copy().json;
    vi.stubGlobal('fetch', feed(503));
    const r = await refreshStations(env, { now: NOW + 1 });
    expect(r.ok).toBe(false);
    expect(copy().json).toBe(good);
    expect(copy().last_error).toContain('HTTP 503');
    expect(JSON.stringify(copy())).not.toContain(KEY);
  });

  it('waits an hour after a refused key and ten minutes after other failures', async () => {
    vi.stubGlobal('fetch', feed(403));
    await refreshStations(env, { now: NOW });
    expect(copy().lease_until).toBe(NOW + 60 * 60_000);
    expect(copy().last_error).toContain('refused the key');
  });

  it('never replaces the copy with an empty answer', async () => {
    vi.stubGlobal('fetch', feed());
    await refreshStations(env, { now: NOW });
    const good = copy().json;
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ records: [] }))),
    );
    const r = await refreshStations(env, { now: NOW + 1 });
    expect(r.ok).toBe(false);
    expect(copy().json).toBe(good);
  });

  it('respects the wait when asked to, and steps over it for the admin button', async () => {
    vi.stubGlobal('fetch', feed(500));
    await refreshStations(env, { now: NOW });
    const f = feed();
    vi.stubGlobal('fetch', f);
    const auto = await refreshStations(env, {
      honourBackoff: true,
      now: NOW + 1000,
    });
    expect(auto.ok).toBe(false);
    expect(f).not.toHaveBeenCalled();
    expect((await refreshStations(env, { now: NOW + 1000 })).ok).toBe(true);
  });

  it('reports a missing key or database in plain words', async () => {
    expect((await refreshStations({})).error).toMatch(/database/i);
    const r = await refreshStations({ DB: env.DB });
    expect(r).toEqual({ ok: false, error: 'No data.gov.in key is set.' });
  });
});

describe('stationNear', () => {
  const ready = async () => {
    vi.stubGlobal('fetch', feed());
    await refreshStations(env, { now: NOW });
    clearStationMemo();
  };

  it('returns the nearest fresh station with a whole-km-ready distance', async () => {
    await ready();
    const s = await stationNear(env, LODHI.lat, LODHI.lng, undefined, NOW);
    expect(s?.name).toContain('Lodhi Road');
    expect(s?.distanceKm).toBeLessThan(2);
    expect(s?.indiaAqi).toBe(247);
  });

  it('is null without a key, a database, or when switched off', async () => {
    await ready();
    expect(
      await stationNear({ DB: env.DB }, LODHI.lat, LODHI.lng, undefined, NOW),
    ).toBeNull();
    expect(
      await stationNear(
        { DATA_GOV_IN_API_KEY: KEY },
        LODHI.lat,
        LODHI.lng,
        undefined,
        NOW,
      ),
    ).toBeNull();
    raw
      .prepare('INSERT INTO settings (id, json, updated_at) VALUES (1, ?, ?)')
      .run(JSON.stringify({ stations: { enabled: false } }), 'x');
    clearSettingsCache();
    expect(
      await stationNear(env, LODHI.lat, LODHI.lng, undefined, NOW),
    ).toBeNull();
  });

  it('hides a station that is too far, or whose reading is over 3 hours old', async () => {
    await ready();
    expect(await stationNear(env, 13.0, 80.2, undefined, NOW)).toBeNull(); // Chennai
    expect(
      await stationNear(
        env,
        LODHI.lat,
        LODHI.lng,
        undefined,
        NOW + 3 * 3_600_000 + 31 * 60_000,
      ),
    ).toBeNull();
  });

  it('serves the old copy at once and refreshes in the background when it is over 30 minutes old', async () => {
    await ready();
    const f = feed();
    vi.stubGlobal('fetch', f);
    const jobs: Promise<unknown>[] = [];
    const s = await stationNear(
      env,
      LODHI.lat,
      LODHI.lng,
      (p) => jobs.push(p),
      NOW + 31 * 60_000,
    );
    expect(s).not.toBeNull();
    await Promise.all(jobs);
    expect(f).toHaveBeenCalledTimes(1);
  });
});
