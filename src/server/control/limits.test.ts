import { beforeEach, describe, expect, it } from 'vitest';
import { clearLimitMemory, takeSlot } from './limits';
import { fakeDb } from './testDb';
import { count, readUsage, takeDaily } from './usage';
import { clearSettingsCache, getSettings, saveSettings } from './settings';
import { DEFAULT_SETTINGS } from '../../shared/control';
import { networkOf, personKey } from './person';

beforeEach(() => {
  clearLimitMemory();
  clearSettingsCache();
});

describe('atomic caps', () => {
  it('gives out exactly the cap under concurrent requests', async () => {
    const env = { DB: fakeDb() };
    const taken = await Promise.all(
      Array.from({ length: 50 }, () => takeSlot(env, 'ors', 1, 7)),
    );
    expect(taken.filter(Boolean)).toHaveLength(7);
    const daily = await Promise.all(
      Array.from({ length: 50 }, () => takeDaily(env, 'ors', 9)),
    );
    expect(daily.filter(Boolean)).toHaveLength(9);
  });

  it('a cap of zero gives nothing', async () => {
    const env = { DB: fakeDb() };
    expect(await takeSlot(env, 'ors', 1, 0)).toBe(false);
    expect(await takeDaily(env, 'ors', 0)).toBe(false);
  });

  it('falls back to a memory cap with no database or a failing one', async () => {
    const none = await Promise.all(
      Array.from({ length: 30 }, () => takeSlot({}, 'x', 1, 100, 10)),
    );
    expect(none.filter(Boolean)).toHaveLength(10);
    clearLimitMemory();
    const env = { DB: fakeDb({ failing: () => true }) };
    const down = await Promise.all(
      Array.from({ length: 30 }, () => takeSlot(env, 'y', 1, 100, 10)),
    );
    expect(down.filter(Boolean)).toHaveLength(10);
  });
});

describe('usage and settings', () => {
  it('counts, never throws, and reads seven days', async () => {
    const db = fakeDb();
    await count({ DB: db }, 'cached', 2);
    await count({ DB: db }, 'cached');
    await count({}, 'cached');
    await count({ DB: fakeDb({ failing: () => true }) }, 'busy');
    const days = await readUsage(db, 7);
    expect(days).toHaveLength(7);
    expect(days[0].counts.cached).toBe(3);
  });

  it('serves defaults with no database, then saved settings', async () => {
    expect(await getSettings({})).toEqual(DEFAULT_SETTINGS);
    const env = { DB: fakeDb() };
    await saveSettings(env, {
      ...DEFAULT_SETTINGS,
      routes: { ...DEFAULT_SETTINGS.routes, dailyCap: 5 },
    });
    expect((await getSettings(env)).routes.dailyCap).toBe(5);
  });

  it('falls back to defaults when the database fails and nothing good is known', async () => {
    let down = false;
    const env = { DB: fakeDb({ failing: () => down }) };
    await saveSettings(env, {
      ...DEFAULT_SETTINGS,
      routes: { ...DEFAULT_SETTINGS.routes, dailyCap: 5 },
    });
    expect((await getSettings(env)).routes.dailyCap).toBe(5);
    clearSettingsCache();
    down = true;
    // cache cleared, db down: nothing good is known, defaults are the safe answer
    expect((await getSettings(env)).routes.dailyCap).toBe(
      DEFAULT_SETTINGS.routes.dailyCap,
    );
  });
});

describe('person key', () => {
  const req = (ip: string) =>
    new Request('https://x.test/', { headers: { 'cf-connecting-ip': ip } });
  it('cuts IPv6 to its /64 and never contains the address', async () => {
    expect(networkOf('2001:db8:1:2:aaaa:bbbb:cccc:dddd')).toBe(
      networkOf('2001:db8:1:2::1'),
    );
    expect(networkOf('::ffff:1.2.3.4')).toBe('1.2.3.4');
    const a = await personKey(req('203.0.113.9'), {
      ADMIN_PASSWORD: 'p'.repeat(16),
    });
    const b = await personKey(req('203.0.113.10'), {
      ADMIN_PASSWORD: 'p'.repeat(16),
    });
    expect(a).not.toBe(b);
    expect(a).not.toContain('203');
  });
});
