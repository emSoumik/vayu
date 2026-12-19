import type { RouteOption } from '../../lib/routes';

/** Test fixtures for route UI. Not shipped: only imported by *.test files. */
export function makeRoute(
  id: string,
  overrides: Partial<RouteOption> & {
    pm25?: number | null;
    mix?: RouteOption['pollution']['sourceMix'];
    confidence?: RouteOption['pollution']['confidence'];
  } = {},
): RouteOption {
  const {
    pm25 = 40,
    mix = 'modelled',
    confidence = 'medium',
    ...rest
  } = overrides;
  const rated = pm25 !== null;
  return {
    id,
    name: `Route ${id}`,
    geometry: [
      [77.64, 12.978],
      [77.6, 12.976],
    ],
    durationSeconds: 1800,
    distanceMeters: 6000,
    durationMinutes: 30,
    distanceKm: 6,
    pollution: {
      pm25,
      sourceMix: rated ? mix : 'unrated',
      confidence: rated ? confidence : 'unrated',
      sampleCount: 4,
      observedSampleCount: mix === 'observed' || mix === 'mixed' ? 2 : 0,
      modelledSampleCount: rated ? 2 : 0,
      unratedSampleCount: rated ? 0 : 4,
      monitorCount: mix === 'observed' || mix === 'mixed' ? 1 : 0,
      timestamps: { observedAt: null, modelledAt: null },
    },
    flags: { cleanest: false, fastest: false, direct: false },
    visualRole: 'standard',
    attribution: 'openrouteservice',
    ...rest,
  };
}
