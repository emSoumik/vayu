import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearMonitorCache,
  onRequestGet,
} from '../../../../functions/api/air-monitors';

const requestFor = (query = 'latitude=12.9716&longitude=77.5946&radiusKm=10') =>
  new Request(`https://vayu.local/api/air-monitors?${query}`);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  clearMonitorCache();
});

describe('air-monitors Pages Function', () => {
  it('normalizes current OGD rows using avg_value, OZONE, and explicit IST timestamps', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-08-13T10:00:00.000Z'));
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        Response.json({
          records: [
            {
              station: 'Kasturi Nagar, Bengaluru',
              latitude: '12.9716',
              longitude: '77.5946',
              pollutant_id: 'PM2.5',
              avg_value: '31.2',
              last_update: '13-08-2026 09:30:00',
            },
            {
              station: 'Kasturi Nagar, Bengaluru',
              latitude: '12.9716',
              longitude: '77.5946',
              pollutant_id: 'OZONE',
              avg_value: '57',
              last_update: '13-08-2026 06:00:00',
            },
          ],
        }),
      ),
    );

    const response = await onRequestGet({
      request: requestFor(),
      env: { DATA_GOV_IN_API_KEY: 'test-key' },
    });
    const body = (await response.json()) as {
      monitors: Array<{
        pollutants: Record<string, { concentration: number; unit: string }>;
        measuredAt: string | null;
        stale: boolean;
        dataKind: string;
      }>;
    };

    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toContain('max-age=300');
    expect(body.monitors).toHaveLength(1);
    expect(body.monitors[0]).toMatchObject({
      pollutants: {
        'PM2.5': { concentration: 31.2, unit: 'µg/m³' },
        O3: { concentration: 57, unit: 'µg/m³' },
      },
      // Oldest grouped pollutant timestamp is authoritative for station freshness.
      measuredAt: '2026-08-13T00:30:00.000Z',
      stale: true,
      dataKind: 'observed',
    });
  });

  it.each([
    [
      'known timestamp first',
      [
        {
          station: 'Timestamp Boundary Station',
          latitude: '12.9716',
          longitude: '77.5946',
          pollutant_id: 'PM2.5',
          avg_value: '21',
          last_update: '13-08-2026 09:30:00',
        },
        {
          station: 'Timestamp Boundary Station',
          latitude: '12.9716',
          longitude: '77.5946',
          pollutant_id: 'OZONE',
          avg_value: '42',
        },
      ],
    ],
    [
      'unknown timestamp first',
      [
        {
          station: 'Timestamp Boundary Station',
          latitude: '12.9716',
          longitude: '77.5946',
          pollutant_id: 'OZONE',
          avg_value: '42',
        },
        {
          station: 'Timestamp Boundary Station',
          latitude: '12.9716',
          longitude: '77.5946',
          pollutant_id: 'PM2.5',
          avg_value: '21',
          last_update: '13-08-2026 09:30:00',
        },
      ],
    ],
  ])('keeps a station stale when %s', async (_order, records) => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(Response.json({ records })),
    );

    const response = await onRequestGet({
      request: requestFor(),
      env: { DATA_GOV_IN_API_KEY: 'test-key' },
    });
    const body = (await response.json()) as {
      monitors: Array<{ measuredAt: string | null; stale: boolean }>;
    };

    expect(body.monitors).toHaveLength(1);
    expect(body.monitors[0]).toMatchObject({ measuredAt: null, stale: true });
  });

  it('does not cache invalid or unavailable responses', async () => {
    const invalid = await onRequestGet({
      request: requestFor('latitude=invalid&longitude=77.5946&radiusKm=10'),
      env: {},
    });
    expect(invalid.status).toBe(400);
    expect(invalid.headers.get('cache-control')).toBe('no-store');

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('', { status: 503 })),
    );
    const unavailable = await onRequestGet({
      request: requestFor(),
      env: { DATA_GOV_IN_API_KEY: 'test-key' },
    });
    expect(unavailable.status).toBe(502);
    expect(unavailable.headers.get('cache-control')).toBe('no-store');
  });

  it('bounds response-body parsing with the upstream timeout', async () => {
    vi.useFakeTimers();
    let signal: AbortSignal | undefined;
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((_url: URL, init?: RequestInit) => {
        signal = init?.signal ?? undefined;
        return Promise.resolve({
          ok: true,
          json: () => new Promise(() => undefined),
        } as Response);
      }),
    );

    const responsePromise = onRequestGet({
      request: requestFor(),
      env: { DATA_GOV_IN_API_KEY: 'test-key' },
    });
    await vi.advanceTimersByTimeAsync(8_000);

    const response = await responsePromise;
    expect(signal?.aborted).toBe(true);
    expect(response.status).toBe(502);
    expect((await response.json()) as { error: string }).toEqual({
      error: 'Official CPCB monitor data could not be reached.',
    });
  });
});
