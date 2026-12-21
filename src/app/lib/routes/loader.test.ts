import { describe, expect, it, vi } from 'vitest';
import { deriveRouteMapData } from '../map-data';
import { loadRoutes } from './loader';

const request = {
  origin: { latitude: 12.9716, longitude: 77.5946 },
  destination: { latitude: 12.9763, longitude: 77.5929 },
  mode: 'walk' as const,
};

const route = {
  id: 'ors-1',
  name: 'Road route 1',
  geometry: [
    [77.5946, 12.9716],
    [77.5929, 12.9763],
  ],
  durationSeconds: 600,
  distanceMeters: 1000,
  durationMinutes: 10,
  distanceKm: 1,
  pollution: {
    pm25: null,
    sourceMix: 'unrated',
    confidence: 'unrated',
    sampleCount: 0,
    observedSampleCount: 0,
    modelledSampleCount: 0,
    unratedSampleCount: 0,
    monitorCount: 0,
    timestamps: { observedAt: null, modelledAt: null },
  },
  flags: { cleanest: false, fastest: true, direct: true },
  visualRole: 'unrated',
  attribution: 'openrouteservice',
};

describe('route loader', () => {
  it('uses a same-origin JSON POST and passes only public route inputs', async () => {
    const fetcher = vi.fn().mockResolvedValue(
      Response.json({
        routes: [route],
        alternatives: { requested: 3, returned: 1, warning: 'Fewer routes' },
        fetchedAt: '2026-08-13T10:00:00.000Z',
        attribution: 'openrouteservice',
      }),
    );
    const result = await loadRoutes(request, { fetch: fetcher });
    expect(result).toMatchObject({
      status: 'available',
      alternatives: { requested: 3, returned: 1, warning: 'Fewer routes' },
    });
    expect(fetcher).toHaveBeenCalledWith(
      '/api/routes',
      expect.objectContaining({ method: 'POST' }),
    );
    expect(JSON.parse(fetcher.mock.calls[0][1].body)).toEqual(
      expect.objectContaining({ maxAlternatives: 3, mode: 'walk' }),
    );
  });

  it('rejects same-point and cross-origin requests before fetching', async () => {
    const fetcher = vi.fn();
    expect(
      (
        await loadRoutes(
          { ...request, destination: request.origin },
          { fetch: fetcher },
        )
      ).status,
    ).toBe('error');
    expect(
      (
        await loadRoutes(request, {
          endpoint: 'https://invalid.example/routes',
          fetch: fetcher,
        })
      ).status,
    ).toBe('error');
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('rejects a successful response containing malformed route objects', async () => {
    const result = await loadRoutes(request, {
      fetch: async () =>
        Response.json({
          routes: [{}],
          fetchedAt: '2026-08-13T10:00:00.000Z',
          attribution: 'openrouteservice',
        }),
    });
    expect(result).toMatchObject({
      status: 'error',
      message: 'Route service returned an invalid response.',
    });
  });

  it('validates and freezes versioned map data after JSON parsing', async () => {
    const mapData = deriveRouteMapData({
      routeId: route.id,
      geometry: route.geometry as [number, number][],
      samples: [
        {
          coordinate: route.geometry[0] as [number, number],
          progress: 0,
          weight: 0.5,
          evidence: {
            selectedSource: 'unrated',
            observed: null,
            modelled: null,
          },
        },
        {
          coordinate: route.geometry[1] as [number, number],
          progress: 1,
          weight: 0.5,
          evidence: {
            selectedSource: 'unrated',
            observed: null,
            modelled: null,
          },
        },
      ],
      generatedAt: '2026-08-13T10:00:00.000Z',
      expiresAt: '2026-08-13T10:15:00.000Z',
      uncertaintyLevel: 'unrated',
    });
    const result = await loadRoutes(request, {
      fetch: async () =>
        Response.json({
          routes: [{ ...route, mapData }],
          fetchedAt: '2026-08-13T10:00:00.000Z',
          attribution: 'openrouteservice',
        }),
    });
    expect(result.status).toBe('available');
    if (result.status !== 'available') return;
    expect(Object.isFrozen(result.routes[0].mapData)).toBe(true);
    expect(Object.isFrozen(result.routes[0].mapData?.segments)).toBe(true);
  });

  it('accepts valid route environment profiles and rejects malformed ratios', async () => {
    const validEnv = {
      greenScore: 76,
      greenCoverRatio: 0.42,
      treeCanopyRatio: 0.2,
      highwayRatio: 0.1,
      quietWayRatio: 0.78,
      waterRatio: 0.05,
      unpavedRatio: 0,
      hotspotRatio: 0,
      ascentMeters: 18,
      steepRatio: 0.02,
      exposureFactor: 0.88,
      adjustedPm25: 24.6,
      context: { pm10: 35, no2: 18, ozone: 52, uvIndex: 6 },
      highlights: ['trees', 'avoids-highways'],
      sources: ['osm-tiles', 'ors-waytype', 'open-meteo-context'],
    };
    const ok = await loadRoutes(request, {
      fetch: async () =>
        Response.json({
          routes: [{ ...route, environment: validEnv }],
          fetchedAt: '2026-08-13T10:00:00.000Z',
          attribution: 'openrouteservice',
        }),
    });
    expect(ok.status).toBe('available');
    if (ok.status === 'available') {
      expect(ok.routes[0].environment?.greenScore).toBe(76);
    }

    const bad = await loadRoutes(request, {
      fetch: async () =>
        Response.json({
          routes: [
            { ...route, environment: { ...validEnv, greenCoverRatio: 1.5 } },
          ],
          fetchedAt: '2026-08-13T10:00:00.000Z',
          attribution: 'openrouteservice',
        }),
    });
    expect(bad.status).toBe('error');
  });
});
