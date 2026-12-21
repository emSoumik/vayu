import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildHistory,
  createRequestDedupe,
  loadAirHistory,
  normaliseHourly,
  readZone,
  summariseDays,
  readFreshAirHistory,
} from './history';

const location = { latitude: 12.97, longitude: 77.59 };
const payload = {
  timezone: 'Asia/Kolkata',
  utc_offset_seconds: 19800,
  hourly: {
    time: [
      '2026-11-12T10:00',
      '2026-11-12T11:00',
      '2026-11-13T09:00',
      '2026-11-13T10:00',
      'bad',
    ],
    us_aqi: [40, 80, 60, 120, 5],
    pm2_5: [10, 22, 15, 40, 1],
    pm10: [20, 44, 30, 80, 2],
    nitrogen_dioxide: [8, 12, 9, 20, 1],
    ozone: [50, 60, 55, 65, 1],
  },
};
// 2026-11-13 10:30 in Kolkata.
const NOW = new Date('2026-11-13T05:00:00Z');

const memoryStorage = () => {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
  };
};

const okFetch = (body: unknown = payload) =>
  vi.fn().mockResolvedValue({ ok: true, json: async () => body });

/** A payload with `days` full local days starting at `start` (YYYY-MM-DD). */
const longPayload = (
  start: string,
  days: number,
  timezone = 'Asia/Kolkata',
) => {
  const time: string[] = [];
  const aqi: number[] = [];
  for (let d = 0; d < days; d++) {
    const date = new Date(Date.parse(`${start}T00:00:00Z`) + d * 86_400_000)
      .toISOString()
      .slice(0, 10);
    for (let h = 0; h < 24; h++) {
      time.push(`${date}T${String(h).padStart(2, '0')}:00`);
      aqi.push(50 + d);
    }
  }
  return {
    timezone,
    utc_offset_seconds: 0,
    hourly: { time, us_aqi: aqi, pm2_5: aqi },
  };
};

describe('air history', () => {
  beforeEach(() => vi.useRealTimers());

  it('drops invalid rows, rounds values and keeps the extra pollutants', () => {
    const points = normaliseHourly(payload);
    expect(points).toHaveLength(4);
    expect(points[1]).toEqual({
      time: '2026-11-12T11:00',
      usAqi: 80,
      pm25: 22,
      pm10: 44,
      no2: 12,
      o3: 60,
    });
    expect(
      normaliseHourly({
        hourly: { time: ['2026-11-12T10:00'], us_aqi: [-3], pm2_5: [null] },
      }),
    ).toEqual([]);
    expect(normaliseHourly(null)).toEqual([]);
  });

  it('reads the zone the provider resolved', () => {
    expect(readZone(payload)).toEqual({
      timeZone: 'Asia/Kolkata',
      utcOffsetSeconds: 19800,
    });
    expect(readZone({ timezone: 'Not/AZone' }).timeZone).toBeUndefined();
    expect(readZone(null)).toEqual({
      timeZone: undefined,
      utcOffsetSeconds: null,
    });
  });

  it('summarises local days with mean, max and peak hour', () => {
    const days = summariseDays(normaliseHourly(payload));
    expect(days).toEqual([
      {
        date: '2026-11-12',
        meanAqi: 60,
        maxAqi: 80,
        peakHour: 11,
        sampleCount: 2,
      },
      {
        date: '2026-11-13',
        meanAqi: 90,
        maxAqi: 120,
        peakHour: 10,
        sampleCount: 2,
      },
    ]);
  });

  it('loads live data in the place zone and caches it with the zone', async () => {
    const storage = memoryStorage();
    const fetch = okFetch();
    const result = await loadAirHistory(location, {
      fetch: fetch as never,
      storage,
      now: () => NOW,
    });
    expect(result.status).toBe('available');
    if (result.status === 'available') {
      expect(result.history.source).toBe('live');
      expect(result.history.timeZone).toBe('Asia/Kolkata');
      expect(result.history.utcOffsetSeconds).toBe(19800);
      expect(result.history.today).toHaveLength(2);
    }
    const url = new URL(String(fetch.mock.calls[0][0]));
    expect(url.searchParams.get('past_days')).toBe('6');
    expect(url.searchParams.get('forecast_days')).toBe('3');
    expect(url.searchParams.get('hourly')).toBe(
      'us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone',
    );
    expect(url.searchParams.get('timezone')).toBe('auto');
    const saved = JSON.parse(storage.getItem('vayu.air.history.12.97,77.59')!);
    expect(saved.timeZone).toBe('Asia/Kolkata');
    expect(saved.hourly).toHaveLength(4);
  });

  it('judges "today" in the place zone, not the last date in the payload', () => {
    const hourly = normaliseHourly(longPayload('2026-11-10', 5));
    // 2026-11-12 10:00 in Kolkata: two forecast days follow.
    const history = buildHistory(hourly, location, 'x', 'live', {
      timeZone: 'Asia/Kolkata',
      now: new Date('2026-11-12T04:30:00Z'),
    });
    expect(history.today).toHaveLength(24);
    expect(history.today[0].time.startsWith('2026-11-12')).toBe(true);
    expect(history.days.map((d) => d.date)).toEqual([
      '2026-11-10',
      '2026-11-11',
      '2026-11-12',
    ]);
    expect(history.hourly).toHaveLength(120);
  });

  it('keeps seven real days even when forecast days follow', () => {
    // 6 past days + today + 2 forecast days = 9 days. Today is the 7th.
    const hourly = normaliseHourly(longPayload('2026-11-06', 9));
    const history = buildHistory(hourly, location, 'x', 'live', {
      timeZone: 'Asia/Kolkata',
      now: new Date('2026-11-12T04:30:00Z'),
    });
    expect(history.days).toHaveLength(7);
    expect(history.days[0].date).toBe('2026-11-06');
    expect(history.days.at(-1)?.date).toBe('2026-11-12');
  });

  it('uses the place zone when it differs from the device (Los Angeles)', () => {
    // 2026-11-13 05:00 UTC is still the evening of the 12th in Los Angeles.
    const hourly = normaliseHourly(
      longPayload('2026-11-10', 5, 'America/Los_Angeles'),
    );
    const history = buildHistory(hourly, location, 'x', 'live', {
      timeZone: 'America/Los_Angeles',
      now: NOW,
    });
    expect(history.today[0].time.startsWith('2026-11-12')).toBe(true);
    expect(history.days.at(-1)?.date).toBe('2026-11-12');
  });

  it('falls back to cache, then to an error, never to invented data', async () => {
    const storage = memoryStorage();
    await loadAirHistory(location, {
      fetch: okFetch() as never,
      storage,
      now: () => NOW,
    });
    const fail = vi.fn().mockRejectedValue(new Error('offline'));
    const cached = await loadAirHistory(location, {
      fetch: fail as never,
      storage,
      now: () => NOW,
      force: true,
    });
    expect(cached.status === 'available' && cached.history.source).toBe(
      'cached',
    );
    if (cached.status === 'available') {
      expect(cached.history.timeZone).toBe('Asia/Kolkata');
      expect(cached.history.today).toHaveLength(2);
    }
    const empty = await loadAirHistory(location, {
      fetch: fail as never,
      storage: memoryStorage(),
    });
    expect(empty).toEqual({ status: 'error', message: 'offline' });
  });

  it('reads a cache saved before zones and pollutants were stored', async () => {
    const storage = memoryStorage();
    storage.setItem(
      'vayu.air.history.12.97,77.59',
      JSON.stringify({
        fetchedAt: '2026-11-13T00:00:00Z',
        hourly: [{ time: '2026-11-13T09:00', usAqi: 60, pm25: 15 }],
      }),
    );
    const fail = vi.fn().mockRejectedValue(new Error('offline'));
    const result = await loadAirHistory(location, {
      fetch: fail as never,
      storage,
    });
    expect(result.status).toBe('available');
    if (result.status === 'available') {
      expect(result.history.timeZone).toBeUndefined();
      expect(result.history.hourly).toHaveLength(1);
    }
  });

  it('shares one request between callers and survives a caller leaving', async () => {
    const fetch = okFetch();
    const requests = createRequestDedupe(60_000);
    const deps = {
      fetch: fetch as never,
      storage: memoryStorage(),
      now: () => NOW,
      requests,
    };
    const leaving = new AbortController();
    const [a, b, gone] = await Promise.all([
      loadAirHistory(location, deps),
      loadAirHistory({ ...location, name: 'Other label' }, deps),
      (async () => {
        const p = loadAirHistory(location, { ...deps, signal: leaving.signal });
        leaving.abort();
        return p;
      })(),
    ]);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(a.status).toBe('available');
    expect(b.status === 'available' && b.history.location.name).toBe(
      'Other label',
    );
    expect(gone).toEqual({ status: 'error', message: 'Cancelled.' });
    // Within the TTL a later caller still shares it; after it, a new request is made.
    await loadAirHistory(location, deps);
    expect(fetch).toHaveBeenCalledTimes(1);
    await loadAirHistory(location, {
      ...deps,
      now: () => new Date(NOW.getTime() + 61_000),
      force: true,
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('serves a copy fetched minutes ago without asking the network, and asks again once it is stale', async () => {
    const fetch = okFetch();
    const storage = memoryStorage();
    const at = (ms: number) => () => new Date(NOW.getTime() + ms);
    await loadAirHistory(location, {
      fetch: fetch as never,
      storage,
      now: () => NOW,
      requests: null,
    });
    expect(fetch).toHaveBeenCalledTimes(1);
    // A reload five minutes later: live data, current reading included, no request.
    const again = await loadAirHistory(location, {
      fetch: fetch as never,
      storage,
      now: at(5 * 60_000),
      requests: null,
    });
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(again.status === 'available' && again.history.source).toBe('live');
    expect(
      readFreshAirHistory(location, { storage, now: at(5 * 60_000) }),
    ).not.toBeNull();
    // Past the fresh window: a new request.
    expect(
      readFreshAirHistory(location, { storage, now: at(11 * 60_000) }),
    ).toBeNull();
    await loadAirHistory(location, {
      fetch: fetch as never,
      storage,
      now: at(11 * 60_000),
      requests: null,
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('does not keep a failed request', async () => {
    const fetch = vi
      .fn()
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValue({ ok: true, json: async () => payload });
    const deps = {
      fetch: fetch as never,
      storage: memoryStorage(),
      now: () => NOW,
      requests: createRequestDedupe(),
    };
    expect((await loadAirHistory(location, deps)).status).toBe('error');
    expect((await loadAirHistory(location, deps)).status).toBe('available');
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
