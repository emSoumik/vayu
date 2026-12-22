import type {
  RouteOption,
  RoutePollutionScore,
  RouteVisualRole,
} from './types';

/** At least 60% of journey-time weight must have an actual PM2.5 value. */
const MINIMUM_USABLE_COVERAGE = 0.6;

export interface PollutionSampleInput {
  weight?: number;
  modelled?: { pm25: number; timestamp: string } | null;
}

/** Time-weights the modelled samples; a sample with no value stays unrated. */
export function scoreRoutePollution(
  samples: readonly PollutionSampleInput[],
): RoutePollutionScore {
  let weightedTotal = 0;
  let ratedWeight = 0;
  let totalWeight = 0;
  let modelledSampleCount = 0;
  let modelledAt: string | null = null;

  for (const { weight: given, modelled } of samples) {
    const weight = given && given > 0 ? given : 1;
    totalWeight += weight;
    if (!modelled || !Number.isFinite(modelled.pm25) || modelled.pm25 < 0)
      continue;
    weightedTotal += modelled.pm25 * weight;
    ratedWeight += weight;
    modelledSampleCount += 1;
    if (modelledAt === null || modelled.timestamp > modelledAt)
      modelledAt = modelled.timestamp;
  }

  // One good point must not paint an otherwise unknown route green.
  const rated =
    ratedWeight > 0 && ratedWeight / totalWeight >= MINIMUM_USABLE_COVERAGE;

  return {
    pm25: rated ? Math.round((weightedTotal / ratedWeight) * 10) / 10 : null,
    sourceMix: rated ? 'modelled' : 'unrated',
    confidence: rated ? 'low' : 'unrated',
    sampleCount: samples.length,
    modelledSampleCount,
    unratedSampleCount: samples.length - modelledSampleCount,
    timestamps: { modelledAt },
  };
}

/** Adds relative labels without treating an unrated route as clean. */
export function classifyRouteOptions(
  routes: readonly RouteOption[],
): RouteOption[] {
  const rated = routes.filter((route) => route.pollution.pm25 !== null);
  const effectivePm25 = (route: RouteOption) =>
    route.environment?.adjustedPm25 ?? (route.pollution.pm25 as number);
  const cleanest = rated.reduce<RouteOption | undefined>((best, route) => {
    if (!best) return route;
    const diff = effectivePm25(route) - effectivePm25(best);
    if (diff !== 0) return diff < 0 ? route : best;
    return (route.environment?.greenScore ?? 0) >
      (best.environment?.greenScore ?? 0)
      ? route
      : best;
  }, undefined);
  const fastest = routes.reduce<RouteOption | undefined>(
    (best, route) =>
      !best || route.durationSeconds < best.durationSeconds ? route : best,
    undefined,
  );
  const direct = routes.reduce<RouteOption | undefined>(
    (best, route) =>
      !best || route.distanceMeters < best.distanceMeters ? route : best,
    undefined,
  );

  return routes.map((route) => {
    const flags = {
      cleanest: route.id === cleanest?.id,
      fastest: route.id === fastest?.id,
      direct: route.id === direct?.id,
    };
    const visualRole: RouteVisualRole =
      route.pollution.pm25 === null
        ? 'unrated'
        : flags.cleanest
          ? 'cleanest'
          : flags.fastest
            ? 'fastest'
            : flags.direct
              ? 'direct'
              : 'standard';
    return { ...route, flags, visualRole };
  });
}
