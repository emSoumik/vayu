/** Bottom-sheet physics for the Routes tab. Pure: projection, rubber band, velocity, detent choice. */

export type Detent = 'peek' | 'half' | 'full';
/** Smallest to largest. */
export const DETENT_ORDER: readonly Detent[] = ['peek', 'half', 'full'];

/** UIScrollView's normal deceleration rate. */
export const DECELERATION = 0.998;

/** Where a release at this velocity would come to rest (Apple's project()): px/s in, px out. */
export const project = (
  velocity: number,
  rate: number = DECELERATION,
): number => ((velocity / 1000) * rate) / (1 - rate);

const band = (overshoot: number, dim: number, c: number) =>
  (1 - 1 / ((overshoot * c) / dim + 1)) * dim;

/** Friction past the ends: free inside [min, max], then iOS rubber band (c = 0.55) over `dim` px. */
export function rubber(
  x: number,
  min: number,
  max: number,
  dim: number,
  c = 0.55,
): number {
  if (x < min) return min - band(min - x, dim, c);
  if (x > max) return max + band(x - max, dim, c);
  return x;
}

export interface Sample {
  t: number;
  y: number;
}

/** Release velocity in px/s from the pointer samples of the last `windowMs`. Positive = moving down. */
export function velocityOf(samples: readonly Sample[], windowMs = 100): number {
  if (samples.length < 2) return 0;
  const last = samples[samples.length - 1];
  let first = samples[samples.length - 2];
  for (let i = samples.length - 2; i >= 0; i -= 1) {
    if (last.t - samples[i].t > windowMs) break;
    first = samples[i];
  }
  const dt = last.t - first.t;
  return dt > 0 ? ((last.y - first.y) / dt) * 1000 : 0;
}

/** Detent whose resting translateY is nearest to where the release would project. `ys` = translateY per detent (full smallest). */
export function pickDetent(
  y: number,
  velocity: number,
  ys: Readonly<Record<Detent, number>>,
): Detent {
  const target = y + project(velocity);
  let best: Detent = 'half';
  let gap = Infinity;
  for (const d of DETENT_ORDER) {
    const g = Math.abs(ys[d] - target);
    if (g < gap) {
      gap = g;
      best = d;
    }
  }
  return best;
}

/** One step bigger (dir 1) or smaller (dir -1), clamped. */
export function stepDetent(d: Detent, dir: 1 | -1): Detent {
  const i = DETENT_ORDER.indexOf(d) + dir;
  return DETENT_ORDER[Math.max(0, Math.min(DETENT_ORDER.length - 1, i))];
}

/** Grabber tap: peek -> half -> full -> peek. */
export const cycleDetent = (d: Detent): Detent =>
  d === 'full' ? 'peek' : stepDetent(d, 1);

/** A release faster than this (px/s) counts as a flick and may settle with a little bounce. */
export const FLICK = 900;
