import { describe, expect, it } from 'vitest';
import { deriveRouteMapData } from './route-segments';
import { isRouteMapData, isRouteMapDataForRoute } from './validation';

const valid = () =>
  deriveRouteMapData({
    routeId: 'route-1',
    geometry: [
      [77.6, 12.97],
      [77.61, 12.98],
    ],
    samples: [
      {
        coordinate: [77.6, 12.97],
        progress: 0,
        weight: 0.5,
        evidence: {
          modelled: {
            kind: 'modelled',
            pm25: 18,
            timestamp: '2026-08-13T05:00:00.000Z',
            sourceIds: ['open-meteo'],
          },
        },
      },
      {
        coordinate: [77.61, 12.98],
        progress: 1,
        weight: 0.5,
        evidence: {
          modelled: {
            kind: 'modelled',
            pm25: 22,
            timestamp: '2026-08-13T05:05:00.000Z',
            sourceIds: ['open-meteo'],
          },
        },
      },
    ],
    generatedAt: '2026-08-13T05:05:00.000Z',
    expiresAt: '2026-08-13T06:35:00.000Z',
    uncertaintyLevel: 'low',
  });

describe('isRouteMapData', () => {
  it('accepts a derived versioned overlay', () => {
    expect(isRouteMapData(valid())).toBe(true);
  });

  it('rejects unknown versions and malformed evidence', () => {
    expect(isRouteMapData({ ...valid(), schemaVersion: 2 })).toBe(false);
    const original = valid();
    const data = {
      ...original,
      samples: [
        {
          ...original.samples[0],
          evidence: {
            modelled: { ...original.samples[0].evidence.modelled, pm25: -1 },
          },
        },
        ...original.samples.slice(1),
      ],
    };
    expect(isRouteMapData(data)).toBe(false);
  });

  it('rejects a segment geometry that was not derived from the parent route', () => {
    const original = valid();
    const fabricated = {
      ...original,
      segments: [
        {
          ...original.segments[0],
          geometry: {
            type: 'LineString' as const,
            coordinates: [[77.6, 12.97] as const, [78, 13] as const],
          },
        },
      ],
    };
    expect(
      isRouteMapDataForRoute(fabricated, 'route-1', [
        [77.6, 12.97],
        [77.61, 12.98],
      ]),
    ).toBe(false);
  });

  it('rejects samples that do not follow route progress', () => {
    const original = valid();
    const misplaced = {
      ...original,
      samples: [
        original.samples[0],
        { ...original.samples[1], coordinate: [77.7, 13] as const },
      ],
    };
    expect(
      isRouteMapDataForRoute(misplaced, 'route-1', [
        [77.6, 12.97],
        [77.61, 12.98],
      ]),
    ).toBe(false);
  });
});
