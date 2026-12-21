/** Pull-to-refresh maths. Every distance is in CSS px of the phone's own coordinates (not screen px: the framed phone is scaled). */

/** The stretch at which letting go refreshes. */
export const ARM = 70;
/** Where the page rests while it refreshes. */
export const HOLD = 56;
/** Finger travel before a downward drag counts as a pull (and is told apart from a sideways one). */
export const SLOP = 8;
/** The rubber band never stretches the page further than this. */
export const REACH = 140;
/** How far the page follows the finger at first (0.7 px per px), before the band starts to give up. */
const FOLLOW = 0.7;
/** The refresh shows for at least this long, so a request that answers at once still reads as done. */
export const MIN_HOLD_MS = 700;

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

/** How far the page stretches for a finger that has travelled `dy` px past the slop: close to 0.7:1 at first, giving up more and more, never past REACH. */
export function stretch(dy: number): number {
  if (!(dy > 0)) return 0;
  return REACH * (1 - Math.exp((-FOLLOW * dy) / REACH));
}

/** 0 to 1 as the stretch fills the arc. */
export const fillOf = (shown: number) => clamp(shown / ARM, 0, 1);

/** The arc fades in once the page has cleared the status bar: from 18 px of stretch to 42 px. */
export const fadeOf = (shown: number) => clamp((shown - 18) / 24, 0, 1);

export const isArmed = (shown: number) => shown >= ARM;
