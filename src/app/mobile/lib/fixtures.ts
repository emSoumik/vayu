import type { RouteOption } from '../../lib/routes';

/** Test fixtures for route UI. Not shipped: only imported by *.test files. */
export function makeRoute(
  id: string,
  overrides: Partial<RouteOption> & {
    pm25?: number | null;
  } = {},
): RouteOption {
  const { pm25 = 40, ...rest } = overrides;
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
      sourceMix: rated ? 'modelled' : 'unrated',
      confidence: rated ? 'low' : 'unrated',
      sampleCount: 4,
      modelledSampleCount: rated ? 4 : 0,
      unratedSampleCount: rated ? 0 : 4,
      timestamps: { modelledAt: null },
    },
    flags: { cleanest: false, fastest: false, direct: false },
    visualRole: 'standard',
    attribution: 'openrouteservice',
    ...rest,
  };
}
