import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { StationReading } from '../../../shared/control';
import { clearStationCache, loadStation, peekStation } from './station';

const reading = (measuredAt: string): StationReading => ({
  name: 'Lodhi Road, Delhi - IITM',
  latitude: 28.59,
  longitude: 77.22,
  distanceKm: 3,
  measuredAt,
  indiaAqi: 247,
  dominant: 'PM2.5',
  usAqi: 262,
  pm25: 100,
  pm10: 150,
});
const NOW = Date.parse('2026-12-22T14:00:00Z');
const answer = (station: StationReading | null) =>
  vi.fn(async () => new Response(JSON.stringify({ station })));

beforeEach(() => {
  // The code ages a fetched reading against the real clock: hold it at NOW.
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  window.localStorage.clear();
  clearStationCache();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('station client', () => {
  it('asks once per 2-decimal spot and reuses the answer', async () => {
    const f = answer(reading('2026-12-22T13:30:00.000Z'));
    vi.stubGlobal('fetch', f);
    expect((await loadStation(28.6012, 77.2301, { now: NOW }))?.indiaAqi).toBe(
      247,
    );
    await loadStation(28.604, 77.226, { now: NOW });
    expect(f).toHaveBeenCalledTimes(1);
    expect((f.mock.calls as unknown[][])[0]?.[0]).toBe(
      '/api/stations?lat=28.60&lng=77.23',
    );
  });

  it('never hands one place the station cached for another', async () => {
    vi.stubGlobal('fetch', answer(reading('2026-12-22T13:30:00.000Z')));
    await loadStation(28.6, 77.23, { now: NOW });
    expect(peekStation(19.07, 72.87, NOW)).toBeUndefined();
  });

  it('skips the cache on a forced refresh', async () => {
    const f = answer(reading('2026-12-22T13:30:00.000Z'));
    vi.stubGlobal('fetch', f);
    await loadStation(28.6, 77.23, { now: NOW });
    await loadStation(28.6, 77.23, { force: true, now: NOW });
    expect(f).toHaveBeenCalledTimes(2);
  });

  it('is silent on failure and does not cache it', async () => {
    const f = vi.fn(async () => {
      throw new Error('offline');
    });
    vi.stubGlobal('fetch', f);
    expect(await loadStation(28.6, 77.23, { now: NOW })).toBeNull();
    expect(peekStation(28.6, 77.23, NOW)).toBeUndefined();
  });

  it('drops a reading that has gone over 3 hours old', async () => {
    vi.stubGlobal('fetch', answer(reading('2026-12-22T09:00:00.000Z')));
    expect(await loadStation(28.6, 77.23, { now: NOW })).toBeNull();
  });
});
