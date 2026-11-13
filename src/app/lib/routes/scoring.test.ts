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
    sourceMix: pm25 === null ? 'unrated' : 'observed',
    confidence: pm25 === null ? 'unrated' : 'high',
    sampleCount: pm25 === null ? 0 : 1,
    observedSampleCount: pm25 === null ? 0 : 1,
    modelledSampleCount: 0,
    unratedSampleCount: 0,
    monitorCount: pm25 === null ? 0 : 1,
    timestamps: {
      observedAt: pm25 === null ? null : '2026-08-13T10:00:00.000Z',
      modelledAt: null,
    },
  },
  flags: { cleanest: false, fastest: false, direct: false },
  visualRole: 'standard',
  attribution: 'openrouteservice',
});

describe('route pollution scoring', () => {
  it('time-weights PM2.5 and prefers a fresh observed reading to a model value', () => {
    expect(
      scoreRoutePollution([
        {
          weight: 60,
          observed: { pm25: 10, measuredAt: '2026-08-13T09:00:00.000Z' },
          modelled: { pm25: 99, timestamp: '2026-08-13T10:00:00.000Z' },
        },
        {
          weight: 120,
          modelled: { pm25: 40, timestamp: '2026-08-13T10:00:00.000Z' },
        },
      ]),
    ).toMatchObject({
      pm25: 30,
      sourceMix: 'mixed',
      observedSampleCount: 1,
      modelledSampleCount: 1,
      timestamps: {
        observedAt: '2026-08-13T09:00:00.000Z',
        modelledAt: '2026-08-13T10:00:00.000Z',
      },
    });
  });

  it('keeps missing data explicitly unrated', () => {
    expect(
      scoreRoutePollution([{ observed: null, modelled: null }]),
    ).toMatchObject({
      pm25: null,
      sourceMix: 'unrated',
      confidence: 'unrated',
      unratedSampleCount: 1,
      monitorCount: 0,
    });
  });

  it('keeps a fully modelled route low confidence and permits high confidence for observed-led mixed coverage', () => {
    expect(
      scoreRoutePollution([
        { modelled: { pm25: 30, timestamp: '2026-08-13T10:00:00.000Z' } },
        { modelled: { pm25: 32, timestamp: '2026-08-13T10:00:00.000Z' } },
      ]),
    ).toMatchObject({ sourceMix: 'modelled', confidence: 'low' });

    expect(
      scoreRoutePollution([
        {
          weight: 8,
          observed: {
            pm25: 18,
            measuredAt: '2026-08-13T10:00:00.000Z',
            monitorIds: ['cpcb-a', 'cpcb-b'],
          },
        },
        {
          weight: 1,
          modelled: { pm25: 28, timestamp: '2026-08-13T10:00:00.000Z' },
        },
      ]),
    ).toMatchObject({
      sourceMix: 'mixed',
      confidence: 'high',
      monitorCount: 2,
    });
  });

  it('leaves insufficient route-time coverage unrated instead of giving a sparse green score', () => {
    const score = scoreRoutePollution(
      Array.from({ length: 12 }, (_, index) =>
        index === 0
          ? {
              observed: {
                pm25: 8,
                measuredAt: '2026-08-13T10:00:00.000Z',
                monitorIds: ['cpcb-a'],
              },
            }
          : { observed: null, modelled: null },
      ),
    );
    expect(score).toMatchObject({
      pm25: null,
      sourceMix: 'unrated',
      confidence: 'unrated',
      monitorCount: 1,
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
