/** The maths of the hours dial. Pure, so the gesture feel can be tested without a browser. Positions are in hours (a float: 14.5 is half way from 2 pm to 3 pm). */

export const HOURS = 24;
const LAST = HOURS - 1;

export const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

/** Piecewise-linear lookup through (xs, ys); flat beyond the ends. `xs` ascending. */
export function lerp(
  x: number,
  xs: readonly number[],
  ys: readonly number[],
): number {
  if (x <= xs[0]) return ys[0];
  for (let i = 1; i < xs.length; i++) {
    if (x <= xs[i]) {
      const t = (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
      return ys[i - 1] + t * (ys[i] - ys[i - 1]);
    }
  }
  return ys[ys.length - 1];
}

/** How the drum looks at `a` hours from the centre: it fades, shrinks, rises and turns a little as it leaves the middle. */
export const RISE = 16;
/** The two hours either side of the centre stay legible: at two hours out the ink is still 62% (about 5:1 on the pale page tone, less on a strong sky); only the third fades out. */
export const opacityAt = (a: number) =>
  lerp(a, [0, 1, 2, 2.5, 3], [1, 0.82, 0.62, 0.2, 0]);
export const scaleAt = (a: number) =>
  lerp(a, [0, 1, 2, 3], [1, 0.94, 0.88, 0.8]);
export const riseAt = (a: number) => RISE - 6 * Math.pow(a, 1.4);
/** Degrees about the vertical axis; sign follows the side (right-hand hours turn their far edge away). */
export const turnAt = (d: number) => clamp(d * 12, -34, 34);

/** UIScrollView's normal deceleration rate. */
export const DECELERATION = 0.998;

/** Where a release at velocity `v` (units per second) would have coasted to: Apple's project(). Same units as `v`, so px/s gives px and hours/s gives hours. */
export const project = (v: number) =>
  ((v / 1000) * DECELERATION) / (1 - DECELERATION);

/** Past either end the drum gives way with growing resistance (Apple's rubber band, c = 0.55) up to `dim` hours. */
export function rubber(p: number, lo = 0, hi = LAST, dim = 1.5): number {
  const over = p < lo ? lo - p : p > hi ? p - hi : 0;
  if (over === 0) return p;
  const eased = (1 - 1 / ((over * 0.55) / dim + 1)) * dim;
  return p < lo ? lo - eased : hi + eased;
}

export interface Sample {
  /** ms */
  t: number;
  /** position in hours */
  p: number;
}

/** Velocity (hours per second) over the last `span` ms of a drag; zero when the finger rested before it lifted. */
export function velocityOf(
  samples: readonly Sample[],
  now: number,
  span = 100,
  rest = 80,
): number {
  const last = samples[samples.length - 1];
  if (!last || now - last.t > rest) return 0;
  let first = last;
  for (let i = samples.length - 2; i >= 0; i--) {
    if (last.t - samples[i].t > span) break;
    first = samples[i];
  }
  const dt = last.t - first.t;
  return dt > 0 ? ((last.p - first.p) / dt) * 1000 : 0;
}

/** The hour a release settles on: where the drum would coast to (position + projected travel), rounded and kept on the dial. */
export const snapTarget = (pos: number, velocity: number): number =>
  clamp(Math.round(pos + project(velocity)), 0, LAST);

/**
 * Spring rate (rad/s) for a critically damped settle (stiffness = w², damping = 2w). A short snap is stiff; a long flick gets a
 * softer spring so the drum reads as slowing down instead of being pulled to its stop.
 */
export function springRate(distance: number, speed: number): number {
  if (distance > 1.2 && speed > 2) return clamp((2 * speed) / distance, 7, 18);
  return 18;
}
