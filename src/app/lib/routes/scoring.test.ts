import { describe, expect, it } from 'vitest';
import { classifyRouteOptions, scoreRoutePollution } from './scoring';
import type { RouteOption } from './types';

const option = (
  id: string,
  durationSeconds: number,
  distanceMeters: number,
  pm25: number | null,
): RouteOption => ({
  id,
  name: `Route ${id}`,
  geometry: [
    [77.6, 12.9],
    [77.61, 12.91],
  ],
  durationSeconds,
  distanceMeters,
  durationMinutes: Math.round(durationSeconds / 60),
  distanceKm: distanceMeters / 1000,
  pollution: {
    pm25,
    sourceMix: pm25 === null ? 'unrated' : 'modelled',
    confidence: pm25 === null ? 'unrated' : 'low',
    sampleCount: pm25 === null ? 0 : 1,
    modelledSampleCount: pm25 === null ? 0 : 1,
    unratedSampleCount: 0,
    timestamps: {
      modelledAt: pm25 === null ? null : '2026-08-13T10:00:00.000Z',
    },
  },
  flags: { cleanest: false, fastest: false, direct: false },
  visualRole: 'standard',
  attribution: 'openrouteservice',
});

describe('route pollution scoring', () => {
  it('time-weights modelled PM2.5 and keeps it low confidence', () => {
    expect(
      scoreRoutePollution([
        {
          weight: 60,
          modelled: { pm25: 10, timestamp: '2026-08-13T09:00:00.000Z' },
        },
        {
          weight: 120,
          modelled: { pm25: 40, timestamp: '2026-08-13T10:00:00.000Z' },
        },
      ]),
    ).toEqual({
      pm25: 30,
      sourceMix: 'modelled',
      confidence: 'low',
      sampleCount: 2,
      modelledSampleCount: 2,
      unratedSampleCount: 0,
      timestamps: { modelledAt: '2026-08-13T10:00:00.000Z' },
    });
  });

  it('keeps missing data explicitly unrated', () => {
    const unrated = { pm25: null, sourceMix: 'unrated', confidence: 'unrated' };
    expect(scoreRoutePollution([])).toMatchObject(unrated);
    expect(scoreRoutePollution([{ modelled: null }])).toMatchObject({
      ...unrated,
      unratedSampleCount: 1,
    });
  });

  it('leaves insufficient route-time coverage unrated instead of giving a sparse green score', () => {
    const score = scoreRoutePollution(
      Array.from({ length: 12 }, (_, index) => ({
        modelled:
          index === 0
            ? { pm25: 8, timestamp: '2026-08-13T10:00:00.000Z' }
            : null,
      })),
    );
    expect(score).toMatchObject({
      pm25: null,
      sourceMix: 'unrated',
      confidence: 'unrated',
      modelledSampleCount: 1,
    });
  });

  it('never categorises an unrated route as cleanest', () => {
    const [clean, fast, missing] = classifyRouteOptions([
      option('clean', 600, 1200, 12),
      option('fast', 500, 1000, 50),
      option('missing', 400, 800, null),
    ]);
    expect(clean.flags.cleanest).toBe(true);
    expect(fast.flags.fastest).toBe(false);
    expect(missing.flags.fastest).toBe(true);
    expect(missing.visualRole).toBe('unrated');
    expect(missing.flags.cleanest).toBe(false);
  });
});
