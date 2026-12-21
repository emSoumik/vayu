/** Turns a route's per-sample map data into stretches (runs of the same PM2.5 band). Pure; no fetching. */
import type { RouteOption } from '../../lib/routes';
import { pm25Tone } from '../lib/routes-view';

export type Band = 'green' | 'yellow' | 'orange' | 'red' | 'slate';

export interface Stretch {
  id: string;
  fromKm: number;
  toKm: number;
  km: number;
  /** Length-weighted mean PM2.5 in µg/m³; null when this stretch was not rated. */
  pm25: number | null;
  band: Band;
  /** The map-data segment ids this stretch covers (what the map highlights). */
  segmentIds: string[];
}

/** Stretches shorter than this are folded into a neighbour of the same kind. */
export const MIN_STRETCH_KM = 0.2;

export const bandOf = (pm25: number | null): Band => {
  const tone = pm25Tone(pm25);
  return tone === 'green' ||
    tone === 'yellow' ||
    tone === 'orange' ||
    tone === 'red'
    ? tone
    : 'slate';
};

type Run = { km: number; pm25: number | null; ids: string[] };

const join = (a: Run, b: Run): Run => {
  const km = a.km + b.km;
  const pm25 =
    a.pm25 === null || b.pm25 === null
      ? null
      : km > 0
        ? (a.pm25 * a.km + b.pm25 * b.km) / km
        : a.pm25;
  return { km, pm25, ids: [...a.ids, ...b.ids] };
};

/** Same band next to each other becomes one run. */
function mergeSameBand(runs: Run[]): Run[] {
  const out: Run[] = [];
  for (const run of runs) {
    const last = out[out.length - 1];
    if (last && bandOf(last.pm25) === bandOf(run.pm25))
      out[out.length - 1] = join(last, run);
    else out.push(run);
  }
  return out;
}

/**
 * Stretches along a route, in travel order. Null when the route has no usable
 * per-sample data (no map data, already expired, malformed): callers then show a
 * single plain bar. Length comes from sample progress (planar, so proportions
 * are right) scaled to the route's real distance.
 */
export function buildStretches(
  route: RouteOption,
  now: number = Date.now(),
): Stretch[] | null {
  const data = route.mapData;
  if (!data || !data.segments.length || !(route.distanceKm > 0)) return null;
  if (!(Date.parse(data.expiresAt) > now)) return null;
  const runs: Run[] = [];
  for (const segment of [...data.segments].sort(
    (a, b) => a.startSampleIndex - b.startSampleIndex,
  )) {
    const start = data.samples[segment.startSampleIndex];
    const end = data.samples[segment.endSampleIndex];
    if (!start || !end) return null;
    const km = (end.progress - start.progress) * route.distanceKm;
    if (!(km >= 0)) return null;
    const pm25 = segment.summary.estimatedPm25;
    runs.push({
      km,
      pm25: pm25 !== null && Number.isFinite(pm25) && pm25 >= 0 ? pm25 : null,
      ids: [segment.id],
    });
  }
  let merged = mergeSameBand(runs);
  // Fold short runs into a neighbour of the same kind (rated with rated); an unrated sliver stays unrated.
  for (;;) {
    let pick = -1;
    let into = -1;
    for (let i = 0; i < merged.length; i += 1) {
      if (
        merged[i].km >= MIN_STRETCH_KM ||
        (pick >= 0 && merged[i].km >= merged[pick].km)
      )
        continue;
      const rated = merged[i].pm25 !== null;
      const options = [i - 1, i + 1].filter(
        (j) =>
          j >= 0 && j < merged.length && (merged[j].pm25 !== null) === rated,
      );
      if (!options.length) continue;
      const gap = (j: number) =>
        rated
          ? Math.abs((merged[j].pm25 as number) - (merged[i].pm25 as number))
          : 0;
      options.sort((a, b) => gap(a) - gap(b) || merged[b].km - merged[a].km);
      pick = i;
      into = options[0];
    }
    if (pick < 0) break;
    const lo = Math.min(pick, into);
    const joined =
      into < pick
        ? join(merged[into], merged[pick])
        : join(merged[pick], merged[into]);
    merged = mergeSameBand([
      ...merged.slice(0, lo),
      joined,
      ...merged.slice(lo + 2),
    ]);
  }
  let at = 0;
  return merged.map((run, i) => {
    const stretch: Stretch = {
      id: 'stretch-' + i,
      fromKm: at,
      toKm: at + run.km,
      km: run.km,
      pm25: run.pm25,
      band: bandOf(run.pm25),
      segmentIds: run.ids,
    };
    at += run.km;
    return stretch;
  });
}

/** Cleanest and worst rated stretch, only when they genuinely differ (different bands). */
export function extremes(
  stretches: readonly Stretch[],
): { cleanest: Stretch; worst: Stretch } | null {
  const rated = stretches.filter((s) => s.pm25 !== null);
  if (rated.length < 2) return null;
  const cleanest = rated.reduce((a, b) =>
    (b.pm25 as number) < (a.pm25 as number) ? b : a,
  );
  const worst = rated.reduce((a, b) =>
    (b.pm25 as number) > (a.pm25 as number) ? b : a,
  );
  return cleanest.band !== worst.band ? { cleanest, worst } : null;
}

/** Position of a stretch along the route, in words the copy table can phrase. */
export function cueOf(
  stretches: readonly Stretch[],
  index: number,
): { kind: 'first' | 'last' | 'mid'; len: number; from: number; to: number } {
  const s = stretches[index];
  const kind =
    index === 0 ? 'first' : index === stretches.length - 1 ? 'last' : 'mid';
  return { kind, len: s.km, from: s.fromKm, to: s.toKm };
}
