import { afterEach, describe, expect, it, vi } from 'vitest';
import { onRequestPost } from '../../../../functions/api/routes';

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
        if (url.includes('/api/air-monitors'))
          return Response.json({
            monitors: [
              {
                id: 'cpcb',
                name: 'station',
                latitude: 12.974,
                longitude: 77.594,
                provider: 'CPCB',
                pollutants: { 'PM2.5': { concentration: 20, unit: 'µg/m³' } },
                measuredAt: '2026-08-13T10:00:00.000Z',
                fetchedAt: '2026-08-13T10:05:00.000Z',
                stale: false,
                dataKind: 'observed',
              },
            ],
          });
        if (url.includes('open-meteo'))
          return Response.json([
            { current: { pm2_5: 99, time: '2026-08-13T10:00:00Z' } },
            { current: { pm2_5: 99, time: '2026-08-13T10:00:00Z' } },
          ]);
        throw new Error(`unexpected ${url}`);
      },
    );
    vi.stubGlobal('fetch', fetcher);
    const response = await onRequestPost({
      request: routeRequest(validBody),
      env: { OPENROUTESERVICE_API_KEY: 'secret' },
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
      observed: { sourceIds: ['cpcb'] },
      modelled: { sourceIds: ['open-meteo'] },
    });
    expect(body.routes[0].mapData?.segments).toHaveLength(1);
    expect(body.routes[0].mapData?.segments[0]).toMatchObject({
      geometry: { type: 'LineString', coordinates: body.routes[0].geometry },
      rating: 'moderate',
    });
    expect(upstreamSignals).toHaveLength(3);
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
        if (url.includes('/api/air-monitors'))
          return Response.json({
            monitors: [
              {
                id: 'cpcb-newer',
                name: 'Newer station',
                latitude: 12.9716,
                longitude: 77.5946,
                provider: 'CPCB',
                pollutants: { 'PM2.5': { concentration: 20, unit: 'µg/m³' } },
                measuredAt: '2026-08-13T10:00:00.000Z',
                fetchedAt: '2026-08-13T10:00:00.000Z',
                stale: false,
                dataKind: 'observed',
              },
              {
                id: 'cpcb-older',
                name: 'Older station',
                latitude: 12.9716,
                longitude: 77.5946,
                provider: 'CPCB',
                pollutants: { 'PM2.5': { concentration: 80, unit: 'µg/m³' } },
                measuredAt: '2026-08-13T09:00:00.000Z',
                fetchedAt: '2026-08-13T10:00:00.000Z',
                stale: false,
                dataKind: 'observed',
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
      env: { OPENROUTESERVICE_API_KEY: 'secret' },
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
        if (url.includes('/api/air-monitors'))
          return Response.json({
            monitors: [
              {
                id: 'future',
                name: 'Future station',
                latitude: 12.9716,
                longitude: 77.5946,
                provider: 'CPCB',
                pollutants: { 'PM2.5': { concentration: 1, unit: 'µg/m³' } },
                measuredAt: '2026-08-13T10:01:00.000Z',
                fetchedAt: '2026-08-13T10:00:00.000Z',
                stale: false,
                dataKind: 'observed',
              },
              {
                id: 'missing-measured-at',
                name: 'Fetch-only station',
                latitude: 12.9716,
                longitude: 77.5946,
                provider: 'CPCB',
                pollutants: { 'PM2.5': { concentration: 1, unit: 'µg/m³' } },
                measuredAt: null,
                fetchedAt: '2026-08-13T10:00:00.000Z',
                stale: false,
                dataKind: 'observed',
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
      env: { OPENROUTESERVICE_API_KEY: 'secret' },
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
    await vi.advanceTimersByTimeAsync(8_000);
    const response = await pending;
    expect(response.status).toBe(502);
  });
});
