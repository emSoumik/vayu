import { describe, expect, it } from 'vitest';
import type { RouteOption } from '../lib/routes';
import {
  cleanestRoute,
  formatPm25,
  hasClearRouteWinner,
  selectRecommendedRoute,
} from './routes';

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

  it('never selects an unrated route as clean or balanced', () => {
    expect(selectRecommendedRoute(routes, 'lower-exposure')?.id).toBe('clean');
    expect(selectRecommendedRoute(routes, 'balanced')?.id).toBe('clean');
    expect(cleanestRoute(routes)?.id).toBe('clean');
  });

  it('uses road travel duration for the fastest selection', () => {
    expect(selectRecommendedRoute(routes, 'fastest')?.id).toBe('fast');
    expect(hasClearRouteWinner(routes, 'fastest')).toBe(false);
  });

  it('withholds a lower-air winner when the difference is not material', () => {
    const similar = [route('first', 20, 30), route('second', 24, 34)];
    expect(hasClearRouteWinner(similar, 'lower-exposure')).toBe(false);
    expect(hasClearRouteWinner(routes, 'lower-exposure')).toBe(true);
  });

  it('labels unavailable values explicitly', () => {
    expect(formatPm25(null)).toBe('Air rating unavailable');
  });
});
