/** The arithmetic of words that move: how far along, how long, and when a spot is free. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A CSS cubic-bezier as a function of time, 0 to 1. */
export function bezier([x1, y1, x2, y2]: readonly [
  number,
  number,
  number,
  number,
]) {
  const at = (a: number, b: number, u: number) =>
    3 * a * u * (1 - u) ** 2 + 3 * b * u * u * (1 - u) + u ** 3;
  return (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 24; i += 1) {
      const u = (lo + hi) / 2;
      if (at(x1, x2, u) < t) lo = u;
      else hi = u;
    }
    return at(y1, y2, (lo + hi) / 2);
  };
}

/** Longer ways take longer, within reason. */
export const glideMs = (px: number) => Math.min(1050, 780 + px * 0.9);

const STEPS = 32;
/** The moment, 0 to 1, from which none of the moving boxes covers the spot. 0 if none ever does. */
export function clearAt(spot: Box, moving: readonly ((t: number) => Box)[]) {
  for (let i = STEPS; i > 0; i -= 1)
    for (const box of moving) {
      const b = box(i / STEPS);
      if (
        b.x < spot.x + spot.w - 1 &&
        b.x + b.w > spot.x + 1 &&
        Math.abs(b.y - spot.y) < spot.h * 0.6
      )
        return i / STEPS;
    }
  return 0;
}
