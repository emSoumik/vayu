import { describe, expect, it, vi } from 'vitest';
import { loadAirHistory, normaliseHourly, summariseDays } from './history';

const location = { latitude: 12.97, longitude: 77.59 };
const payload = {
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
  },
};

const memoryStorage = () => {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
  };
};

describe('air history', () => {
  it('drops invalid rows and rounds values', () => {
    expect(normaliseHourly(payload)).toHaveLength(4);
    expect(
      normaliseHourly({
        hourly: { time: ['2026-11-12T10:00'], us_aqi: [-3], pm2_5: [null] },
      }),
    ).toEqual([]);
    expect(normaliseHourly(null)).toEqual([]);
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

  it('loads live data and caches it', async () => {
    const storage = memoryStorage();
    const fetch = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => payload });
    const result = await loadAirHistory(location, {
      fetch: fetch as never,
      storage,
      now: () => new Date('2026-11-13T05:00:00Z'),
    });
    expect(result.status).toBe('available');
    if (result.status === 'available') {
      expect(result.history.source).toBe('live');
      expect(result.history.today).toHaveLength(2);
    }
    expect(String(fetch.mock.calls[0][0])).toContain('past_days=6');
    expect(storage.getItem('vayu.air.history.12.97,77.59')).toContain('hourly');
  });

  it('falls back to cache, then to an error, never to invented data', async () => {
    const storage = memoryStorage();
    const ok = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => payload });
    await loadAirHistory(location, { fetch: ok as never, storage });
    const fail = vi.fn().mockRejectedValue(new Error('offline'));
    const cached = await loadAirHistory(location, {
      fetch: fail as never,
      storage,
    });
    expect(cached.status === 'available' && cached.history.source).toBe(
      'cached',
    );
    const empty = await loadAirHistory(location, {
      fetch: fail as never,
      storage: memoryStorage(),
    });
    expect(empty).toEqual({ status: 'error', message: 'offline' });
  });
});
