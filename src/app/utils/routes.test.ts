import { describe, expect, it } from 'vitest';
import type { RouteOption } from '../lib/routes';
import {
  cleanestRoute,
  formatPm25,
  hasClearRouteWinner,
  selectRecommendedRoute,
  sourceMixLabel,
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
      sourceMix: pm25 === null ? 'unrated' : 'observed',
      confidence: pm25 === null ? 'unrated' : 'high',
      sampleCount: 4,
      observedSampleCount: pm25 === null ? 0 : 4,
      modelledSampleCount: 0,
      unratedSampleCount: pm25 === null ? 4 : 0,
      monitorCount: pm25 === null ? 0 : 1,
      timestamps: {
        observedAt: pm25 === null ? null : '2026-08-13T05:00:00.000Z',
        modelledAt: null,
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

  it('labels unavailable values and source provenance explicitly', () => {
    expect(formatPm25(null)).toBe('Air rating unavailable');
    expect(sourceMixLabel('mixed')).toBe('Observed + modelled');
    expect(sourceMixLabel('unrated')).toBe('No route air rating');
  });
});
