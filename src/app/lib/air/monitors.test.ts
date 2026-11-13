import { describe, expect, it } from 'vitest';
import { loadAirMonitors, normaliseAirMonitor } from './monitors';

const observedMonitor = {
  id: 'cpcb-example-12.97160-77.59460',
  name: 'Example station',
  latitude: 12.9716,
  longitude: 77.5946,
  provider: 'CPCB via data.gov.in',
  pollutants: { 'PM2.5': { concentration: 31.2, unit: 'µg/m³' } },
  measuredAt: '2026-08-13T09:00:00.000Z',
  fetchedAt: '2026-08-13T09:05:00.000Z',
  stale: false,
  dataKind: 'observed',
} as const;

describe('observed monitor client', () => {
  it('accepts complete observed-monitor payloads', () => {
    expect(normaliseAirMonitor(observedMonitor)).toEqual(observedMonitor);
  });

  it('does not allow incomplete monitor records into the UI', () => {
    expect(
      normaliseAirMonitor({ ...observedMonitor, dataKind: 'demo' }),
    ).toBeNull();
    expect(
      normaliseAirMonitor({ ...observedMonitor, pollutants: {} }),
    ).toBeNull();
  });

  it('returns an explicit empty state when the endpoint has no nearby stations', async () => {
    const result = await loadAirMonitors(
      { latitude: 12.9716, longitude: 77.5946, radiusKm: 10 },
      {
        fetch: async () =>
          Response.json({ monitors: [], fetchedAt: observedMonitor.fetchedAt }),
      },
    );

    expect(result).toEqual({
      status: 'empty',
      monitors: [],
      fetchedAt: observedMonitor.fetchedAt,
    });
  });

  it('forwards an abort signal and returns available observations', async () => {
    const controller = new AbortController();
    let receivedSignal: AbortSignal | undefined;
    const result = await loadAirMonitors(
      {
        latitude: 12.9716,
        longitude: 77.5946,
        radiusKm: 10,
        signal: controller.signal,
      },
      {
        fetch: async (_input, init) => {
          receivedSignal = init?.signal ?? undefined;
          return Response.json({
            monitors: [observedMonitor],
            fetchedAt: observedMonitor.fetchedAt,
          });
        },
      },
    );

    expect(receivedSignal).toBe(controller.signal);
    expect(result).toMatchObject({
      status: 'available',
      monitors: [observedMonitor],
    });
  });

  it('uses a safe error message when a successful response contains malformed JSON', async () => {
    const result = await loadAirMonitors(
      { latitude: 12.9716, longitude: 77.5946, radiusKm: 10 },
      {
        fetch: async () =>
          new Response('<html>upstream error</html>', { status: 200 }),
      },
    );

    expect(result).toEqual({
      status: 'error',
      monitors: [],
      fetchedAt: expect.any(String),
      message: 'Observed monitor data could not be loaded.',
    });
  });

  it('rejects a cross-origin configurable endpoint before fetching', async () => {
    const result = await loadAirMonitors(
      { latitude: 12.9716, longitude: 77.5946, radiusKm: 10 },
      { endpoint: 'https://example.com/monitors' },
    );

    expect(result).toMatchObject({
      status: 'error',
      message: expect.stringContaining('same-origin'),
    });
  });
});
