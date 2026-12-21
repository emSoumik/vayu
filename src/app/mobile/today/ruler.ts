/** The maths of the hour ruler: a quarter-hour tick ruler that slides under a fixed needle. Pure, so the feel can be tested without a browser. Positions are in hours (a float: 14.5 is half way from 2 pm to 3 pm); distances are CSS px from the needle. */

import { HOURS } from './dial';

/** px of travel per hour: four quarter-hour ticks, 9px apart. */
export const PITCH = 36;
export const QUARTER = PITCH / 4;
/** 24 hours × 4 quarters. */
export const TICKS = HOURS * 4;
export const LAST = HOURS - 1;

/** The lens: tallest tick at the needle, shortest at the edge of its reach. */
export const TICK_MAX = 44;
export const TICK_MIN = 10;
export const LENS_REACH = 168;
/** At rest the lens relaxes to this share of its dragging height. */
export const REST_SCALE = 0.7;

/** 0..1 bell of distance from the needle: a raised cosine, so the lens has no corner anywhere (smooth at the needle and where it meets the edge). */
export function lensAt(d: number): number {
  const t = Math.min(Math.abs(d) / LENS_REACH, 1);
  return 0.5 * (1 + Math.cos(Math.PI * t));
}

/** Tick height at `d` px from the needle; `active` 0 (rest) → 1 (dragging) scales the whole lens. */
export function tickHeight(d: number, active = 1): number {
  const h = TICK_MIN + (TICK_MAX - TICK_MIN) * lensAt(d);
  return h * (REST_SCALE + (1 - REST_SCALE) * active);
}

/** Tick ink alpha at `d` px: hour ticks a touch stronger than quarter ticks; both fade with the lens. */
export function tickAlpha(d: number, hour: boolean): number {
  const base = hour ? 0.56 : 0.34;
  return base * (0.32 + 0.68 * lensAt(d));
}

/** Screen x of tick `i` (quarter index, 0..95) when `pos` sits under the needle at `cx`. */
export const tickX = (i: number, pos: number, cx: number) =>
  cx + (i / 4 - pos) * PITCH;

/** The (float) hour at screen x. */
export const posAtX = (x: number, pos: number, cx: number) =>
  pos + (x - cx) / PITCH;

/** The whole hour a tap at screen x lands on, kept on the ruler. */
export const hourAtX = (x: number, pos: number, cx: number) =>
  Math.min(LAST, Math.max(0, Math.round(posAtX(x, pos, cx))));

/** First and last tick index visible in a `width` px wide ruler (plus a tick of margin each side), clamped to the ruler. */
export function visibleTicks(pos: number, width: number): [number, number] {
  const half = width / 2 / QUARTER;
  const c = pos * 4;
  return [
    Math.max(0, Math.floor(c - half) - 1),
    Math.min(TICKS - 1, Math.ceil(c + half) + 1),
  ];
}

/** Which way the readout rolls when the value goes from `prev` to `next`: 1 = new digits come up from below (value grew), -1 = down from above, 0 = no change. */
export const rollDir = (prev: number, next: number): 1 | -1 | 0 =>
  next > prev ? 1 : next < prev ? -1 : 0;

/** The readout: "Now" on the current hour, else the clock label. */
export const readoutText = (
  h: number,
  nowHour: number,
  nowWord: string,
  label: (h: number) => string,
) => (h === nowHour ? nowWord : label(h));

export interface Glyph {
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

/** Pill text colour against the pill fill (the sky ink): near-black on a light ink, white on a dark one. `ink` is `#rrggbb` or a computed `rgb(…)`. */
export function onInk(ink: string, dark: string, light = '#FFFFFF'): string {
  const c = ink.trim();
  const hex = /^#([0-9a-f]{6})$/i.exec(c);
  const m = hex
    ? [0, 2, 4].map((i) => String(parseInt(hex[1].slice(i, i + 2), 16)))
    : c.match(/[\d.]+/g);
  if (!m || m.length < 3) return light;
  const [r, g, b] = m.slice(0, 3).map(Number);
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return lum > 0.6 ? dark : light;
}
