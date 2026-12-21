import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAirQualityCache } from '../lib/air';
import { PREFS_KEY } from './usePrefs';
import { useAirHistory } from './useAirHistory';
import { useAirQuality } from './useAirQuality';
import { useAirSeries } from './useAirSeries';
import { useDayTimeline } from './useDayTimeline';

const hourlyPayload = (timezone: string) => {
  const time: string[] = [];
  const base = Date.now() - 7 * 86_400_000;
  for (let i = 0; i < 24 * 10; i++) {
    time.push(
      new Date(base + i * 3_600_000).toISOString().slice(0, 13) + ':00',
    );
  }
  const ones = time.map(() => 70);
  return {
    timezone,
    utc_offset_seconds: 0,
    hourly: {
      time,
      us_aqi: ones,
      pm2_5: ones,
      pm10: ones,
      nitrogen_dioxide: ones,
      ozone: ones,
    },
  };
};

const currentPayload = {
  current: {
    time: '2026-11-18T04:00',
    us_aqi: 88,
    european_aqi: 50,
    pm2_5: 30,
    pm10: 50,
    nitrogen_dioxide: 12,
    ozone: 40,
    carbon_monoxide: 200,
    sulphur_dioxide: 3,
  },
};

function stubFetch(timezone = 'UTC') {
  const fetch = vi.fn(async (input: URL | string) => {
    const url = new URL(String(input));
    const body = url.searchParams.get('hourly')
      ? hourlyPayload(timezone)
      : currentPayload;
    return { ok: true, json: async () => body } as Response;
  });
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

const historyCalls = (fetch: ReturnType<typeof stubFetch>) =>
  fetch.mock.calls.filter(([u]) =>
    new URL(String(u)).searchParams.get('hourly'),
  ).length;

describe('air hooks', () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearAirQualityCache();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('one screen, one history request, however many hooks read it', async () => {
    const fetch = stubFetch('Asia/Kolkata');
    const place = { latitude: 21.11, longitude: 79.07 };
    const { result } = renderHook(() => ({
      q: useAirQuality(place),
      d: useDayTimeline(place),
      s: useAirSeries(place),
      h: useAirHistory(place),
    }));
    await waitFor(() => expect(result.current.s.status).toBe('available'));
    await waitFor(() => expect(result.current.q.reading).not.toBeNull());
    expect(historyCalls(fetch)).toBe(1);
    expect(result.current.d.status).toBe('available');
    expect(result.current.d.timeZone).toBe('Asia/Kolkata');
    expect(result.current.q.timeZone).toBe('Asia/Kolkata');
    if (result.current.s.status === 'available')
      expect(result.current.s.series.timeZone).toBe('Asia/Kolkata');
  });

  it('sample data makes no request at all and says so', async () => {
    window.localStorage.setItem(
      PREFS_KEY,
      JSON.stringify({ sampleData: true }),
    );
    const fetch = stubFetch();
    const place = { latitude: 12.9, longitude: 77.5 };
    const { result } = renderHook(() => ({
      q: useAirQuality(place),
      d: useDayTimeline(place),
      s: useAirSeries(place),
    }));
    await waitFor(() => expect(result.current.q.reading).not.toBeNull());
    expect(fetch).not.toHaveBeenCalled();
    expect(result.current.q.result?.reading.source).toBe('demo');
    expect(result.current.q.reading?.state).toBe('demo');
    expect(result.current.q.loading).toBe(false);
    expect(result.current.s.status).toBe('available');
    if (result.current.s.status === 'available') {
      expect(result.current.s.series.source).toBe('sample');
      expect(result.current.s.series.timeZone).toBe('Asia/Kolkata');
      expect(result.current.s.series.points.length).toBe(9 * 24);
    }
    expect(
      result.current.d.status === 'available' && result.current.d.source,
    ).toBe('sample');
  });

  it('sample data follows the place zone when it is known', async () => {
    window.localStorage.setItem(
      PREFS_KEY,
      JSON.stringify({ sampleData: true }),
    );
    stubFetch();
    const { result } = renderHook(() =>
      useAirSeries({
        latitude: 34,
        longitude: -118,
        timeZone: 'America/Los_Angeles',
      }),
    );
    expect(
      result.current.status === 'available' && result.current.series.timeZone,
    ).toBe('America/Los_Angeles');
  });

  it('shares a single combined hourly+current fetch across all hooks on a screen', async () => {
    const fetch = vi.fn(async (input: URL | string) => {
      const url = new URL(String(input));
      expect(url.searchParams.get('hourly')).toBeTruthy();
      expect(url.searchParams.get('current')).toBeTruthy();
      const body = { ...hourlyPayload('Asia/Kolkata'), ...currentPayload };
      return { ok: true, json: async () => body } as Response;
    });
    vi.stubGlobal('fetch', fetch);
    const place = { latitude: 12.9716, longitude: 77.5946, name: 'Bengaluru' };
    const { result } = renderHook(() => ({
      q: useAirQuality(place),
      d: useDayTimeline(place),
      s: useAirSeries(place),
      h: useAirHistory(place),
    }));
    await waitFor(() => expect(result.current.s.status).toBe('available'));
    await waitFor(() => expect(result.current.q.reading).not.toBeNull());
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(result.current.q.reading?.aqi).toBe(88);
    expect(result.current.q.loading).toBe(false);
    expect(result.current.q.timeZone).toBe('Asia/Kolkata');
  });

  it('reports a failed load as an error', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          ({ ok: false, status: 500, json: async () => ({}) }) as Response,
      ),
    );
    const { result } = renderHook(() =>
      useAirSeries({ latitude: 1.5, longitude: 2.5 }),
    );
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('error'));
  });
});
