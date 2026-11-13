import { describe, expect, it, vi } from 'vitest';
import {
  BENGALURU_LOCATION,
  cacheAir,
  createDemoAir,
  loadAirQuality,
  normaliseOpenMeteoAir,
  readCachedAir,
} from './airQuality';

const memoryStorage = () => {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  };
};

describe('air quality client', () => {
  it('normalises GMT Open-Meteo measurements without interpreting them in device time', () => {
    const reading = normaliseOpenMeteoAir(
      {
        current: {
          time: '2026-08-12T10:00',
          us_aqi: 78.7,
          european_aqi: 42,
          pm2_5: 24.2,
          pm10: 47.8,
          ozone: 51.1,
        },
      },
      BENGALURU_LOCATION,
      '2026-08-12T10:01:00.000Z',
    );

    expect(reading).toMatchObject({
      location: BENGALURU_LOCATION,
      source: 'live',
      dataKind: 'modelled',
      fetchedAt: '2026-08-12T10:01:00.000Z',
      modelledAt: '2026-08-12T10:00:00.000Z',
      usAqi: 79,
      europeanAqi: 42,
      pollutants: { pm2_5: 24, pm10: 48, ozone: 51 },
    });
  });

  it('keeps missing validity time unknown rather than substituting retrieval time', () => {
    const reading = normaliseOpenMeteoAir(
      { current: { us_aqi: 30 } },
      BENGALURU_LOCATION,
      '2026-08-12T10:01:00.000Z',
    );
    expect(reading).toMatchObject({
      fetchedAt: '2026-08-12T10:01:00.000Z',
      modelledAt: null,
    });
  });

  it('keeps non-finite and negative values unknown without an alternate AQI scale', () => {
    const reading = normaliseOpenMeteoAir({
      current: { us_aqi: -1, european_aqi: 42, pm2_5: Number.NaN, pm10: -10 },
    });
    expect(reading).toMatchObject({
      usAqi: null,
      europeanAqi: 42,
      pollutants: { pm2_5: null, pm10: null },
    });
  });

  it('requests explicit GMT provider timestamps', async () => {
    let url: URL | undefined;
    await loadAirQuality(BENGALURU_LOCATION, {
      fetch: async (request) => {
        url = request instanceof URL ? request : new URL(request.toString());
        return Response.json({
          current: { time: '2026-08-12T10:00', us_aqi: 30 },
        });
      },
    });
    expect(url?.searchParams.get('timezone')).toBe('GMT');
  });

  it('reads last known air data when the refresh fails', async () => {
    const storage = memoryStorage();
    cacheAir(createDemoAir(BENGALURU_LOCATION, '2026-08-12T09:00:00.000Z'), {
      storage,
    });
    // Demo values cannot become a cached provider reading.
    expect(readCachedAir(BENGALURU_LOCATION, { storage })).toBeNull();

    const providerReading = normaliseOpenMeteoAir({ current: { us_aqi: 33 } })!;
    cacheAir(providerReading, { storage });
    const result = await loadAirQuality(BENGALURU_LOCATION, {
      storage,
      fetch: async () => new Response('', { status: 503 }),
    });

    expect(result.status).toBe('Last known air data');
    expect(result.reading.source).toBe('cached');
    expect(result.reading.dataKind).toBe('modelled');
    expect(result.reading.isStale).toBe(true);
    expect(result.error).toContain('503');
  });

  it('uses clearly labelled demo data only when no cache is available', async () => {
    const storage = memoryStorage();
    const result = await loadAirQuality(BENGALURU_LOCATION, {
      storage,
      fetch: async () => {
        throw new Error('offline');
      },
      now: () => new Date('2026-08-12T10:00:00.000Z'),
    });

    expect(readCachedAir(BENGALURU_LOCATION, { storage })).toBeNull();
    expect(result.status).toBe('Demo air data');
    expect(result.reading).toMatchObject({
      source: 'demo',
      dataKind: 'demo',
      modelledAt: null,
      fetchedAt: '2026-08-12T10:00:00.000Z',
    });
  });

  it('returns a valid network result when storage is denied', async () => {
    const storage = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
    };
    const result = await loadAirQuality(BENGALURU_LOCATION, {
      storage,
      fetch: async () => Response.json({ current: { us_aqi: 30 } }),
    });
    expect(result).toMatchObject({
      status: 'Live air data',
      reading: { usAqi: 30 },
    });
  });

  it('composes caller cancellation and falls back without retaining the request', async () => {
    const caller = new AbortController();
    let requestSignal: AbortSignal | undefined;
    const resultPromise = loadAirQuality(BENGALURU_LOCATION, {
      storage: memoryStorage(),
      signal: caller.signal,
      fetch: vi.fn().mockImplementation((_url: URL, init?: RequestInit) => {
        requestSignal = init?.signal ?? undefined;
        return new Promise(() => undefined);
      }),
    });

    caller.abort(new Error('Air panel was closed.'));
    const result = await resultPromise;
    expect(requestSignal).toBeDefined();
    expect(requestSignal).not.toBe(caller.signal);
    expect(requestSignal?.aborted).toBe(true);
    expect(result.status).toBe('Demo air data');
    expect(result.error).toBe('Air panel was closed.');
  });
});

describe('cached air reading validation', () => {
  it('normalises invalid cached scalar values to unknown without leaking them to renderers', () => {
    const storage = {
      getItem: () =>
        JSON.stringify({
          fetchedAt: '2026-08-12T10:01:00.000Z',
          modelledAt: 'not-a-date',
          source: 'live',
          pollutants: {
            pm2_5: '24',
            pm10: -4,
            carbonMonoxide: { value: 20 },
            nitrogenDioxide: 12.7,
            sulphurDioxide: Number.POSITIVE_INFINITY,
            ozone: null,
          },
          usAqi: '70',
          europeanAqi: -1,
        }),
      setItem: () => undefined,
    };

    expect(readCachedAir(BENGALURU_LOCATION, { storage })).toMatchObject({
      fetchedAt: '2026-08-12T10:01:00.000Z',
      modelledAt: null,
      usAqi: null,
      europeanAqi: null,
      pollutants: {
        pm2_5: null,
        pm10: null,
        carbonMonoxide: null,
        nitrogenDioxide: 13,
        sulphurDioxide: null,
        ozone: null,
      },
    });
  });

  it('rejects cached data with no valid timestamp or measurement rather than inventing either', () => {
    const noTimestamp = {
      getItem: () =>
        JSON.stringify({
          fetchedAt: 'yesterday-ish',
          pollutants: { pm2_5: 24 },
          usAqi: 70,
        }),
      setItem: () => undefined,
    };
    const noMeasurement = {
      getItem: () =>
        JSON.stringify({
          fetchedAt: '2026-08-12T10:01:00.000Z',
          pollutants: { pm2_5: 'unknown' },
          usAqi: -1,
        }),
      setItem: () => undefined,
    };

    expect(
      readCachedAir(BENGALURU_LOCATION, { storage: noTimestamp }),
    ).toBeNull();
    expect(
      readCachedAir(BENGALURU_LOCATION, { storage: noMeasurement }),
    ).toBeNull();
  });
});
