import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearOrsCache, onRequestPost } from '../../../../functions/api/routes';

const routeRequest = (body: unknown) =>
  new Request('https://vayu.local/api/routes', {
    method: 'POST',
    body: JSON.stringify(body),
  });
const validBody = {
  origin: { latitude: 12.9716, longitude: 77.5946 },
  destination: { latitude: 12.9763, longitude: 77.5929 },
  mode: 'walk',
  maxAlternatives: 3,
};
const feature = (duration: number, distance: number, offset = 0) => ({
  geometry: {
    type: 'LineString',
    coordinates: [
      [77.5946, 12.9716],
      [77.5929 + offset, 12.9763],
    ],
  },
  properties: { summary: { duration, distance } },
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  clearOrsCache();
});

describe('routes Pages Function', () => {
  it('keeps ORS credentials server-side, maps profiles, normalises geometry, and exposes source mix', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-08-13T10:00:00.000Z'));
    const upstreamSignals: AbortSignal[] = [];
    const fetcher = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        if (init?.signal) upstreamSignals.push(init.signal);
        const url = String(input);
        if (url.includes('openrouteservice')) {
          expect(init?.headers).toMatchObject({ authorization: 'secret' });
          expect(JSON.parse(String(init?.body))).toMatchObject({
            coordinates: [
              [77.5946, 12.9716],
              [77.5929, 12.9763],
            ],
          });
          return Response.json({
            metadata: { attribution: 'ORS' },
            features: [feature(600, 1200), feature(700, 1100, 0.001)],
          });
        }
        if (url.includes('data.gov.in'))
          return Response.json({
            records: [
              {
                station: 'station',
                latitude: 12.974,
                longitude: 77.594,
                pollutant_id: 'PM2.5',
                avg_value: 20,
                last_update: '2026-08-13T10:00:00.000Z',
              },
            ],
          });
        if (url.includes('open-meteo'))
          return Response.json([
            {
              current: {
                pm2_5: 99,
                pm10: 110,
                nitrogen_dioxide: 28,
                ozone: 45,
                uv_index: 5,
                time: '2026-08-13T10:00:00Z',
              },
            },
          ]);
        return new Response('', { status: 503 });
      },
    );
    vi.stubGlobal('fetch', fetcher);
    const response = await onRequestPost({
      request: routeRequest(validBody),
      env: {
        OPENROUTESERVICE_API_KEY: 'secret',
        DATA_GOV_IN_API_KEY: 'test-key',
      },
    });
    const body = (await response.json()) as {
      routes: Array<{
        geometry: unknown;
        pollution: { sourceMix: string; pm25: number };
        mapData?: {
          schemaVersion: number;
          algorithmVersion: string;
          expiresAt: string;
          coverage: { observedSamples: number; ratedFraction: number };
          samples: Array<{
            evidence: {
              selectedSource: string;
              observed: { sourceIds: string[] } | null;
              modelled: { sourceIds: string[] } | null;
            };
          }>;
          segments: Array<{
            geometry: { type: string; coordinates: unknown[] };
            rating: string;
          }>;
        };
        flags: { cleanest: boolean };
      }>;
    };
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(body.routes).toHaveLength(2);
    expect(body.routes[0].geometry).toEqual([
      [77.5946, 12.9716],
      [77.5929, 12.9763],
    ]);
    expect(body.routes[0].pollution).toMatchObject({
      sourceMix: 'observed',
      pm25: 20,
    });
    expect(body.routes.filter((route) => route.flags.cleanest)).toHaveLength(1);
    expect(body.routes[0].pollution).toMatchObject({ monitorCount: 1 });
    expect(body.routes[0].mapData).toMatchObject({
      schemaVersion: 1,
      algorithmVersion: 'route-samples-v1',
      coverage: { observedSamples: 2, ratedFraction: 1 },
    });
    expect(body.routes[0].mapData?.expiresAt).toBe('2026-08-13T10:15:00.000Z');
    expect(body.routes[0].mapData?.samples).toHaveLength(2);
    expect(body.routes[0].mapData?.samples[0].evidence).toMatchObject({
      selectedSource: 'observed',
      observed: { sourceIds: ['station-12.97400-77.59400'] },
      modelled: { sourceIds: ['open-meteo'] },
    });
    expect(body.routes[0].mapData?.segments).toHaveLength(1);
    expect(body.routes[0].mapData?.segments[0]).toMatchObject({
      geometry: { type: 'LineString', coordinates: body.routes[0].geometry },
      rating: 'moderate',
    });
    expect(upstreamSignals.length).toBeGreaterThanOrEqual(3);
    expect(
      upstreamSignals.every((signal) => signal instanceof AbortSignal),
    ).toBe(true);
    expect(JSON.stringify(body)).not.toContain('secret');
  });

  it('rejects invalid boundaries and never sends an upstream request', async () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    const response = await onRequestPost({
      request: routeRequest({ ...validBody, maxAlternatives: 4 }),
      env: { OPENROUTESERVICE_API_KEY: 'secret' },
    });
    expect(response.status).toBe(400);
    expect(fetcher).not.toHaveBeenCalled();
    const same = await onRequestPost({
      request: routeRequest({ ...validBody, destination: validBody.origin }),
      env: { OPENROUTESERVICE_API_KEY: 'secret' },
    });
    expect(same.status).toBe(400);
    const drive = await onRequestPost({
      request: routeRequest({ ...validBody, mode: 'drive' }),
      env: { OPENROUTESERVICE_API_KEY: 'secret' },
    });
    expect(drive.status).toBe(400);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('calls the HeiGIT-hosted openrouteservice API (api.openrouteservice.org is gone)', async () => {
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input).includes('openrouteservice'))
        return Response.json({ features: [feature(600, 1200)] });
      return new Response('', { status: 503 });
    });
    vi.stubGlobal('fetch', fetcher);
    await onRequestPost({
      request: routeRequest(validBody),
      env: { OPENROUTESERVICE_API_KEY: 'secret' },
    });
    const orsUrl = String(fetcher.mock.calls[0][0]);
    expect(orsUrl).toBe(
      'https://api.heigit.org/openrouteservice/v2/directions/foot-walking/geojson',
    );
  });

  it('does not fabricate a green score when pollution providers are unavailable', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('openrouteservice'))
          return Response.json({ features: [feature(600, 1200)] });
        return new Response('', { status: 503 });
      }),
    );
    const response = await onRequestPost({
      request: routeRequest(validBody),
      env: { OPENROUTESERVICE_API_KEY: 'secret' },
    });
    const body = (await response.json()) as {
      routes: Array<{
        pollution: {
          pm25: number | null;
          sourceMix: string;
          monitorCount?: number;
        };
        visualRole: string;
      }>;
      alternatives: { requested: number; returned: number; warning?: string };
    };
    expect(body.routes[0]).toMatchObject({
      pollution: { pm25: null, sourceMix: 'unrated' },
      visualRole: 'unrated',
    });
    expect(body.routes[0].pollution.monitorCount).toBe(0);
    expect(body.alternatives).toEqual({
      requested: 3,
      returned: 1,
      warning:
        'Routing provider returned fewer usable alternatives than requested.',
    });
  });

  it('combines nearby fresh CPCB monitors with distance and freshness weighting', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-08-13T10:00:00.000Z'));
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('openrouteservice'))
          return Response.json({ features: [feature(600, 1200)] });
        if (url.includes('data.gov.in'))
          return Response.json({
            records: [
              {
                station: 'Newer station',
                latitude: 12.9716,
                longitude: 77.5946,
                pollutant_id: 'PM2.5',
                avg_value: 20,
                last_update: '2026-08-13T10:00:00.000Z',
              },
              {
                station: 'Older station',
                latitude: 12.9716,
                longitude: 77.5946,
                pollutant_id: 'PM2.5',
                avg_value: 80,
                last_update: '2026-08-13T09:00:00.000Z',
              },
            ],
          });
        return Response.json([
          { current: { pm2_5: 99, time: '2026-08-13T10:00:00Z' } },
          { current: { pm2_5: 99, time: '2026-08-13T10:00:00Z' } },
        ]);
      }),
    );
    const response = await onRequestPost({
      request: routeRequest(validBody),
      env: {
        OPENROUTESERVICE_API_KEY: 'secret',
        DATA_GOV_IN_API_KEY: 'test-key',
      },
    });
    const body = (await response.json()) as {
      routes: Array<{
        pollution: { pm25: number; monitorCount?: number; sourceMix: string };
      }>;
    };
    expect(body.routes[0].pollution).toMatchObject({
      sourceMix: 'observed',
      monitorCount: 2,
    });
    expect(body.routes[0].pollution.pm25).toBeGreaterThan(20);
    expect(body.routes[0].pollution.pm25).toBeLessThan(50);
  });

  it('times out stalled pollution dependencies and leaves the route explicitly unrated', async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
          if (String(input).includes('openrouteservice'))
            return Promise.resolve(
              Response.json({ features: [feature(600, 1200)] }),
            );
          return new Promise((_resolve, reject) => {
            init?.signal?.addEventListener(
              'abort',
              () => reject(new DOMException('Timed out', 'AbortError')),
              { once: true },
            );
          });
        },
      ),
    );
    const pending = onRequestPost({
      request: routeRequest(validBody),
      env: { OPENROUTESERVICE_API_KEY: 'secret' },
    });
    await vi.advanceTimersByTimeAsync(8_000);
    const response = await pending;
    const body = (await response.json()) as {
      routes: Array<{
        pollution: { pm25: number | null; sourceMix: string };
        visualRole: string;
      }>;
    };
    expect(response.status).toBe(200);
    expect(body.routes[0]).toMatchObject({
      pollution: { pm25: null, sourceMix: 'unrated' },
      visualRole: 'unrated',
    });
  });

  it('does not treat future or fetch-only CPCB timestamps as fresh observations', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-08-13T10:00:00.000Z'));
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('openrouteservice'))
          return Response.json({ features: [feature(600, 1200)] });
        if (url.includes('data.gov.in'))
          return Response.json({
            records: [
              {
                station: 'Future station',
                latitude: 12.9716,
                longitude: 77.5946,
                pollutant_id: 'PM2.5',
                avg_value: 1,
                last_update: '2026-08-13T10:01:00.000Z',
              },
              {
                station: 'Fetch-only station',
                latitude: 12.9716,
                longitude: 77.5946,
                pollutant_id: 'PM2.5',
                avg_value: 1,
                last_update: null,
              },
            ],
          });
        return Response.json([
          { current: { pm2_5: 35, time: '2026-08-13T10:00:00Z' } },
          { current: { pm2_5: 35, time: '2026-08-13T10:00:00Z' } },
        ]);
      }),
    );
    const response = await onRequestPost({
      request: routeRequest(validBody),
      env: {
        OPENROUTESERVICE_API_KEY: 'secret',
        DATA_GOV_IN_API_KEY: 'test-key',
      },
    });
    const body = (await response.json()) as {
      routes: Array<{
        pollution: { pm25: number; sourceMix: string; monitorCount?: number };
      }>;
    };
    expect(body.routes[0].pollution).toMatchObject({
      pm25: 35,
      sourceMix: 'modelled',
      monitorCount: 0,
    });
  });

  it('handles null ORS features and rejects oversized bodies before upstream work', async () => {
    const fetcher = vi.fn(async () => Response.json({ features: [null] }));
    vi.stubGlobal('fetch', fetcher);
    const noGeometry = await onRequestPost({
      request: routeRequest(validBody),
      env: { OPENROUTESERVICE_API_KEY: 'secret' },
    });
    expect(noGeometry.status).toBe(502);

    fetcher.mockClear();
    const largeRequest = new Request('https://vayu.local/api/routes', {
      method: 'POST',
      headers: { 'content-length': '8193' },
      body: '{}',
    });
    const tooLarge = await onRequestPost({
      request: largeRequest,
      env: { OPENROUTESERVICE_API_KEY: 'secret' },
    });
    expect(tooLarge.status).toBe(413);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('rejects an entire ORS feature when any geometry coordinate is invalid', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        if (String(input).includes('openrouteservice')) {
          return Response.json({
            features: [
              {
                geometry: {
                  type: 'LineString',
                  coordinates: [
                    [77.5946, 12.9716],
                    ['invalid-longitude', 12.974],
                    [77.5929, 12.9763],
                  ],
                },
                properties: { summary: { duration: 600, distance: 1200 } },
              },
            ],
          });
        }
        throw new Error('Pollution providers must not be called.');
      }),
    );

    const response = await onRequestPost({
      request: routeRequest(validBody),
      env: { OPENROUTESERVICE_API_KEY: 'secret' },
    });
    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toMatchObject({
      error: 'Routing provider returned no usable road geometry.',
    });
  });

  it('times out an ORS JSON body that never settles', async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => new Promise<never>(() => undefined),
        } as unknown as Response),
      ),
    );
    const pending = onRequestPost({
      request: routeRequest(validBody),
      env: { OPENROUTESERVICE_API_KEY: 'secret' },
    });
    await vi.advanceTimersByTimeAsync(12_000 + 20_000);
    const response = await pending;
    expect(response.status).toBe(502);
  });

  it('serves subsequent identical routing requests from in-memory cache to protect ORS quota', async () => {
    let orsFetchCount = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('openrouteservice')) {
          orsFetchCount++;
          return Response.json({ features: [feature(600, 1200)] });
        }
        if (url.includes('data.gov.in')) return Response.json({ records: [] });
        return Response.json([
          { current: { pm2_5: 35, time: '2026-08-13T10:00:00Z' } },
          { current: { pm2_5: 35, time: '2026-08-13T10:00:00Z' } },
        ]);
      }),
    );

    const env = {
      OPENROUTESERVICE_API_KEY: 'secret',
      DATA_GOV_IN_API_KEY: 'test-key',
    };

    // First request: hits ORS
    const res1 = await onRequestPost({
      request: routeRequest(validBody),
      env,
    });
    expect(res1.status).toBe(200);
    expect(orsFetchCount).toBe(1);

    // Second identical request: served from in-memory cache, ORS not queried again
    const res2 = await onRequestPost({
      request: routeRequest(validBody),
      env,
    });
    expect(res2.status).toBe(200);
    expect(orsFetchCount).toBe(1);
  });

  it('merges parallel Valhalla quiet alternatives and scores ORS road/elevation extras', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-08-13T10:00:00.000Z'));
    // Encoded polyline6 for [77.5946, 12.9716] -> [77.6010, 12.9740] -> [77.5929, 12.9763]
    const encode6 = (coords: Array<[number, number]>) => {
      let out = '';
      let pLat = 0;
      let pLng = 0;
      const enc = (v: number) => {
        let s = v < 0 ? ~(v << 1) : v << 1;
        while (s >= 0x20) {
          out += String.fromCharCode((0x20 | (s & 0x1f)) + 63);
          s >>= 5;
        }
        out += String.fromCharCode(s + 63);
      };
      for (const [lng, lat] of coords) {
        const iLat = Math.round(lat * 1e6);
        const iLng = Math.round(lng * 1e6);
        enc(iLat - pLat);
        enc(iLng - pLng);
        pLat = iLat;
        pLng = iLng;
      }
      return out;
    };
    const quietShape = encode6([
      [77.5946, 12.9716],
      [77.601, 12.974],
      [77.5929, 12.9763],
    ]);

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.includes('openrouteservice')) {
          const parsedBody = JSON.parse(String(init?.body));
          expect(parsedBody.instructions).toBe(false);
          expect(parsedBody.elevation).toBe(true);
          expect(parsedBody.extra_info).toEqual([
            'waytype',
            'surface',
            'waycategory',
            'steepness',
          ]);
          return Response.json({
            metadata: { attribution: 'ORS' },
            features: [
              {
                geometry: {
                  type: 'LineString',
                  coordinates: [
                    [77.5946, 12.9716],
                    [77.5929, 12.9763],
                  ],
                },
                properties: {
                  summary: { duration: 600, distance: 1200, ascent: 95 },
                  extras: {
                    waytype: {
                      summary: [{ value: 1, distance: 1000, amount: 83 }],
                    },
                    surface: {
                      summary: [{ value: 10, distance: 300, amount: 25 }],
                    },
                    steepness: {
                      summary: [{ value: 2, distance: 250, amount: 21 }],
                    },
                  },
                },
              },
            ],
          });
        }
        if (url.includes('valhalla')) {
          return Response.json({
            trip: {
              summary: { time: 660, length: 1.35 },
              legs: [{ shape: quietShape }],
            },
          });
        }
        if (url.includes('open-meteo')) {
          return Response.json({
            current: {
              pm2_5: 30,
              pm10: 65,
              nitrogen_dioxide: 42,
              ozone: 50,
              uv_index: 7,
              time: '2026-08-13T10:00:00Z',
            },
          });
        }
        return new Response('', { status: 503 });
      }),
    );

    const response = await onRequestPost({
      request: routeRequest(validBody),
      env: { OPENROUTESERVICE_API_KEY: 'secret' },
    });
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      routes: Array<{
        id: string;
        flags: { cleanest: boolean; fastest: boolean };
        environment?: {
          highwayRatio: number;
          unpavedRatio: number;
          ascentMeters: number | null;
          exposureFactor: number;
          adjustedPm25: number | null;
          highlights: string[];
          context: {
            no2: number | null;
            pm10: number | null;
            uvIndex: number | null;
          };
        };
      }>;
      attribution: string;
    };
    expect(body.routes).toHaveLength(2);
    expect(body.attribution).toContain('Valhalla');
    const orsRoute = body.routes.find((r) => r.id === 'ors-1')!;
    const quietRoute = body.routes.find((r) => r.id === 'quiet-1')!;
    expect(orsRoute.environment?.highwayRatio).toBeGreaterThan(0.8);
    expect(orsRoute.environment?.unpavedRatio).toBeGreaterThanOrEqual(0.2);
    expect(orsRoute.environment?.ascentMeters).toBe(95);
    expect(orsRoute.environment?.highlights).toContain('busy-roads');
    expect(orsRoute.environment?.context).toMatchObject({
      no2: 42,
      pm10: 65,
      uvIndex: 7,
    });
    // Quiet alternative beats the busy highway route on corridor-adjusted exposure.
    expect(quietRoute.flags.cleanest).toBe(true);
    expect(orsRoute.flags.fastest).toBe(true);
  });

  it('caches CPCB auth cooldown and Open-Meteo grid cells across distinct trips', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-08-13T10:00:00.000Z'));
    let cpcbCalls = 0;
    let openMeteoCalls = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('openrouteservice')) {
          return Response.json({ features: [feature(600, 1200)] });
        }
        if (url.includes('data.gov.in')) {
          cpcbCalls += 1;
          return new Response('{"error":"Key not authorised"}', {
            status: 403,
          });
        }
        if (url.includes('open-meteo')) {
          openMeteoCalls += 1;
          return Response.json({
            current: { pm2_5: 28, time: '2026-08-13T10:00:00Z' },
          });
        }
        return new Response('', { status: 503 });
      }),
    );

    const env = {
      OPENROUTESERVICE_API_KEY: 'secret',
      DATA_GOV_IN_API_KEY: 'bad-key',
    };
    const res1 = await onRequestPost({ request: routeRequest(validBody), env });
    expect(res1.status).toBe(200);
    expect(cpcbCalls).toBe(1);
    expect(openMeteoCalls).toBe(1);

    // Different nearby trip (same Open-Meteo 0.04° grid cell): skips both rejected CPCB & cached Open-Meteo!
    const res2 = await onRequestPost({
      request: routeRequest({
        ...validBody,
        destination: { latitude: 12.977, longitude: 77.5935 },
      }),
      env,
    });
    expect(res2.status).toBe(200);
    expect(cpcbCalls).toBe(1);
    expect(openMeteoCalls).toBe(1);
  });
});
