import type {
  RouteOption,
  RoutePollutionScore,
  RouteVisualRole,
} from './types';

/** At least 60% of journey-time weight must have an actual PM2.5 value. */
const MINIMUM_USABLE_COVERAGE = 0.6;

export interface PollutionSampleInput {
  weight?: number;
  observed?: {
    pm25: number;
    measuredAt: string;
    /** One or more CPCB station ids used for this sample's weighted estimate. */
    monitorIds?: readonly string[];
  } | null;
  modelled?: { pm25: number; timestamp: string } | null;
}

const newestTimestamp = (timestamps: string[]): string | null =>
  timestamps.length === 0
    ? null
    : timestamps.reduce((newest, value) => (value > newest ? value : newest));

/** Observed data always wins; modelled data only fills an observed-data gap. */
export function scoreRoutePollution(
  samples: readonly PollutionSampleInput[],
): RoutePollutionScore {
  let weightedTotal = 0;
  let ratedWeight = 0;
  let observedSampleCount = 0;
  let modelledSampleCount = 0;
  let unratedSampleCount = 0;
  let observedWeight = 0;
  let totalWeight = 0;
  const contributingMonitorIds = new Set<string>();
  const observedTimestamps: string[] = [];
  const modelledTimestamps: string[] = [];

  for (const sample of samples) {
    const weight = sample.weight && sample.weight > 0 ? sample.weight : 1;
    totalWeight += weight;
    const source = sample.observed ?? sample.modelled;
    if (!source || !Number.isFinite(source.pm25) || source.pm25 < 0) {
      unratedSampleCount += 1;
      continue;
    }
    weightedTotal += source.pm25 * weight;
    ratedWeight += weight;
    if (sample.observed) {
      observedSampleCount += 1;
      observedWeight += weight;
      observedTimestamps.push(sample.observed.measuredAt);
      for (const monitorId of sample.observed.monitorIds ?? []) {
        if (monitorId.trim()) contributingMonitorIds.add(monitorId);
      }
    } else {
      modelledSampleCount += 1;
      modelledTimestamps.push(sample.modelled!.timestamp);
    }
  }

  const usableCoverage = totalWeight === 0 ? 0 : ratedWeight / totalWeight;
  const hasUsableCoverage = usableCoverage >= MINIMUM_USABLE_COVERAGE;
  // Sparse samples can describe contributor metadata, but cannot become a route
  // rating: one good point must not paint an otherwise unknown route green.
  const sourceMix = !hasUsableCoverage
    ? 'unrated'
    : observedSampleCount > 0 && modelledSampleCount > 0
      ? 'mixed'
      : observedSampleCount > 0
        ? 'observed'
        : modelledSampleCount > 0
          ? 'modelled'
          : 'unrated';
  const observedCoverage = totalWeight === 0 ? 0 : observedWeight / totalWeight;
  // A fully modelled route stays low confidence. Mixed data can be high only
  // when fresh observations cover nearly all journey time.
  const confidence =
    sourceMix === 'unrated'
      ? 'unrated'
      : sourceMix === 'modelled'
        ? 'low'
        : usableCoverage >= 0.8 && observedCoverage >= 0.8
          ? 'high'
          : observedCoverage > 0 && usableCoverage >= MINIMUM_USABLE_COVERAGE
            ? 'medium'
            : 'low';

  return {
    pm25:
      !hasUsableCoverage || ratedWeight === 0
        ? null
        : Math.round((weightedTotal / ratedWeight) * 10) / 10,
    sourceMix,
    confidence,
    sampleCount: samples.length,
    observedSampleCount,
    modelledSampleCount,
    unratedSampleCount,
    monitorCount: contributingMonitorIds.size,
    timestamps: {
      observedAt: newestTimestamp(observedTimestamps),
      modelledAt: newestTimestamp(modelledTimestamps),
    },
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
