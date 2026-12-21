/** Layout for the route chooser. Pure: one shared length scale (the longest trip fills the bar), segment shares, minutes over the fastest. */
import type { Band } from './stretches';

export interface StripInput {
  id: string;
  minutes: number;
  /** The route's own band (used when there is no per-stretch data). */
  band: Band;
  /** Stretches in travel order; null or one = a single segment. */
  stretches: readonly { id: string; km: number; band: Band }[] | null;
}

export interface StripSegment {
  id: string;
  band: Band;
  /** Share of this route's bar (0..1); shares sum to 1. */
  share: number;
}

export interface StripRow {
  id: string;
  minutes: number;
  /** Bar length as a share of the longest route's bar (0..1). */
  length: number;
  segments: StripSegment[];
  /** Whole minutes slower than the fastest route; 0 for (about) the fastest. */
  extraMin: number;
}

export interface StripLayout {
  rows: StripRow[];
}

/** Row metrics (px), shared with the loading skeleton so nothing shifts when routes land. */
export const ROW = {
  padY: 10,
  line1: 22,
  line2: 18,
  gap: 8,
  bar: 8,
  radio: 22,
  colGap: 12,
} as const;

export function stripLayout(routes: readonly StripInput[]): StripLayout {
  if (!routes.length) return { rows: [] };
  const longest = Math.max(...routes.map((r) => r.minutes));
  const fastest = Math.min(...routes.map((r) => r.minutes));
  const rows = routes.map((r): StripRow => {
    const parts = r.stretches && r.stretches.length > 1 ? r.stretches : null;
    const total = parts ? parts.reduce((s, p) => s + Math.max(0, p.km), 0) : 0;
    // Time in a stretch is its share of the distance: the router gives one duration for the whole trip (constant speed).
    const segments =
      parts && total > 0
        ? parts.map((p) => ({
            id: p.id,
            band: p.band,
            share: Math.max(0, p.km) / total,
          }))
        : [{ id: r.id + '-whole', band: r.band, share: 1 }];
    return {
      id: r.id,
      minutes: r.minutes,
      length: longest > 0 ? r.minutes / longest : 1,
      segments,
      extraMin: Math.max(0, r.minutes - fastest),
    };
  });
  return { rows };
}
