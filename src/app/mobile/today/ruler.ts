/** The maths behind the hour dial's needle: the tick lens, the readout's rolling and a quarter-hour ruler's positions. Pure, so the feel can be tested without a browser. Positions are in hours (a float: 14.5 is half way from 2 pm to 3 pm); distances are CSS px from the needle. */

import { HOURS } from './dial';

/** px of travel per hour: four quarter-hour ticks, 9px apart. */
export const PITCH = 36;
export const LAST = HOURS - 1;
export const LENS_REACH = 168;

/** 0..1 bell of distance from the needle: a raised cosine, so the lens has no corner anywhere (smooth at the needle and where it meets the edge). */
export function lensAt(d: number): number {
  const t = Math.min(Math.abs(d) / LENS_REACH, 1);
  return 0.5 * (1 + Math.cos(Math.PI * t));
}

/** The (float) hour at screen x. */
const posAtX = (x: number, pos: number, cx: number) => pos + (x - cx) / PITCH;

/** The whole hour a tap at screen x lands on, kept on the ruler. */
export const hourAtX = (x: number, pos: number, cx: number) =>
  Math.min(LAST, Math.max(0, Math.round(posAtX(x, pos, cx))));

/** Which way the readout rolls when the value goes from `prev` to `next`: 1 = new digits come up from below (value grew), -1 = down from above, 0 = no change. */
export const rollDir = (prev: number, next: number): 1 | -1 | 0 =>
  next > prev ? 1 : next < prev ? -1 : 0;

interface Glyph {
  /** Stable key, counted from the right so the units place keeps its slot when the label grows or shrinks ("9 am" → "10 am"). */
  key: string;
  text: string;
  /** Digits roll one by one; a word or suffix rolls as one piece. */
  digit: boolean;
}

/** Split a readout into rolling pieces: each digit on its own, each run of other characters as one piece. "Now" is one piece keyed apart from the clock, so Now ↔ 7 am rolls the whole label. */
export function glyphs(text: string, isNow: boolean): Glyph[] {
  if (isNow) return [{ key: 'now', text, digit: false }];
  const parts: { text: string; digit: boolean }[] = [];
  for (const ch of text) {
    const digit = ch >= '0' && ch <= '9';
    const last = parts[parts.length - 1];
    if (!digit && last && !last.digit) last.text += ch;
    else parts.push({ text: ch, digit });
  }
  return parts.map((p, i) => ({
    ...p,
    key: (p.digit ? 'd' : 's') + (parts.length - i),
  }));
}
