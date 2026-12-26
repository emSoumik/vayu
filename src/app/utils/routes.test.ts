import { describe, expect, it } from 'vitest';
import type { RouteOption } from '../lib/routes';
import { cleanestRoute } from './routes';

function route(
  id: string,
  durationMinutes: number,
  pm25: number | null,
): RouteOption {
  return {
    id,
    name: id,
    geometry: [[77.6, 12.97]],
    durationSeconds: durationMinutes * 60,
    distanceMeters: 1000,
    durationMinutes,
    distanceKm: 1,
    pollution: {
      pm25,
      sourceMix: pm25 === null ? 'unrated' : 'modelled',
      confidence: pm25 === null ? 'unrated' : 'low',
      sampleCount: 4,
      modelledSampleCount: pm25 === null ? 0 : 4,
      unratedSampleCount: pm25 === null ? 4 : 0,
      timestamps: {
        modelledAt: pm25 === null ? null : '2026-08-13T05:00:00.000Z',
      },
    },
    flags: { cleanest: false, fastest: false, direct: false },
    visualRole: pm25 === null ? 'unrated' : 'standard',
    attribution: 'test',
  };
}

describe('route presentation helpers', () => {
  const routes = [
    route('clean', 30, 18),
    route('fast', 20, 40),
    route('unrated', 22, null),
  ];

  it('never calls an unrated route the cleanest', () => {
    expect(cleanestRoute(routes)?.id).toBe('clean');
    expect(cleanestRoute([routes[2]])).toBeUndefined();
  });
});
