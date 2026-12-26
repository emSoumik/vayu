/** Pure maths for the series chart: monotone curve, scales, colour stops, nearest hour, label placement. No React. */
import { AQI_STRIP } from '../../theme';
import { bandForAqi } from '../../../lib/air/airSeries';

export interface Pt {
  x: number;
  y: number;
}

/** One cubic Bezier piece between point `i` and point `j` (indices into the series). */
export interface Seg {
  i: number;
  j: number;
  x0: number;
  y0: number;
  c1x: number;
  c1y: number;
  c2x: number;
  c2y: number;
  x1: number;
  y1: number;
}

const sign = (v: number) => (v < 0 ? -1 : 1);

/**
 * Tangents for a monotone cubic Hermite curve (Fritsch-Carlson, same limiter d3 uses): the curve never leaves the
 * band between two neighbouring values, so a quiet hour can't be drawn as a dip or a spike that is not in the data.
 * `xs` must be strictly increasing.
 */
export function monotoneTangents(xs: number[], ys: number[]): number[] {
  const n = xs.length;
  if (n === 0) return [];
  if (n === 1) return [0];
  const h: number[] = [];
  const s: number[] = [];
  for (let k = 0; k < n - 1; k++) {
    h.push(xs[k + 1] - xs[k]);
    s.push((ys[k + 1] - ys[k]) / h[k]);
  }
  const t: number[] = new Array(n).fill(0);
  for (let k = 1; k < n - 1; k++) {
    const p = (s[k - 1] * h[k] + s[k] * h[k - 1]) / (h[k - 1] + h[k]);
    t[k] =
      (sign(s[k - 1]) + sign(s[k])) *
        Math.min(Math.abs(s[k - 1]), Math.abs(s[k]), 0.5 * Math.abs(p)) || 0;
  }
  if (n === 2) {
    t[0] = s[0];
    t[1] = s[0];
  } else {
    t[0] = (3 * s[0] - t[1]) / 2;
    t[n - 1] = (3 * s[n - 2] - t[n - 2]) / 2;
  }
  return t;
}

/** Splits a series with holes (null y) into runs of consecutive indices that have a value. */
export function runsOfValues(ys: (number | null)[]): [number, number][] {
  const out: [number, number][] = [];
  let start = -1;
  for (let k = 0; k <= ys.length; k++) {
    const has = k < ys.length && ys[k] != null;
    if (has && start < 0) start = k;
    if (!has && start >= 0) {
      out.push([start, k - 1]);
      start = -1;
    }
  }
  return out;
}

/** Bezier segments for every run of two or more points (no segment ever crosses a hole). Isolated points have none. */
export function monotoneSegments(xs: number[], ys: (number | null)[]): Seg[] {
  const segs: Seg[] = [];
  for (const [a, b] of runsOfValues(ys)) {
    if (b - a < 1) continue;
    const rx = xs.slice(a, b + 1);
    const ry = ys.slice(a, b + 1) as number[];
    const t = monotoneTangents(rx, ry);
    for (let k = 0; k < rx.length - 1; k++) {
      const h = rx[k + 1] - rx[k];
      segs.push({
        i: a + k,
        j: a + k + 1,
        x0: rx[k],
        y0: ry[k],
        c1x: rx[k] + h / 3,
        c1y: ry[k] + (t[k] * h) / 3,
        c2x: rx[k + 1] - h / 3,
        c2y: ry[k + 1] - (t[k + 1] * h) / 3,
        x1: rx[k + 1],
        y1: ry[k + 1],
      });
    }
  }
  return segs;
}

const f = (v: number) => (Math.round(v * 100) / 100).toString();
const cubic = (s: Seg) =>
  `C ${f(s.c1x)} ${f(s.c1y)} ${f(s.c2x)} ${f(s.c2y)} ${f(s.x1)} ${f(s.y1)}`;

/** Groups segments that connect end to start (same run) so each group is one subpath. */
export function chains(segs: Seg[]): Seg[][] {
  const out: Seg[][] = [];
  for (const s of segs) {
    const last = out[out.length - 1];
    if (last && last[last.length - 1].j === s.i) last.push(s);
    else out.push([s]);
  }
  return out;
}

/** SVG path data for the segments: one `M` per connected chain. Empty string when there are none. */
/** y of the drawn curve at plot x (exact: monotoneSegments puts the control x's at thirds, so x is linear in t). Null in a hole or beyond the ends. */
export function curveYAt(segs: Seg[], x: number): number | null {
  const n = segs.length;
  if (n === 0 || x < segs[0].x0 || x > segs[n - 1].x1) return null;
  let lo = 0;
  let hi = n - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (segs[mid].x0 <= x) lo = mid;
    else hi = mid - 1;
  }
  const s = segs[lo];
  if (x < s.x0 || x > s.x1) return null;
  const h = s.x1 - s.x0;
  const t = h > 0 ? (x - s.x0) / h : 0;
  const u = 1 - t;
  return (
    u * u * u * s.y0 +
    3 * u * u * t * s.c1y +
    3 * u * t * t * s.c2y +
    t * t * t * s.y1
  );
}

export function linePath(segs: Seg[]): string {
  const groups = chains(segs);
  if (groups.length === 0) return '';
  let out = '';
  for (let g = 0; g < groups.length; g += 1) {
    const c = groups[g];
    if (g > 0) out += ' ';
    out += `M ${f(c[0].x0)} ${f(c[0].y0)}`;
    for (let k = 0; k < c.length; k += 1) out += ' ' + cubic(c[k]);
  }
  return out;
}

/** Closed shape between the curve and a horizontal baseline (the soft fill under the line). */
export function areaPath(segs: Seg[], baseY: number): string {
  const groups = chains(segs);
  if (groups.length === 0) return '';
  const base = f(baseY);
  let out = '';
  for (let g = 0; g < groups.length; g += 1) {
    const c = groups[g];
    if (g > 0) out += ' ';
    out += `M ${f(c[0].x0)} ${base} L ${f(c[0].x0)} ${f(c[0].y0)}`;
    for (let k = 0; k < c.length; k += 1) out += ' ' + cubic(c[k]);
    out += ` L ${f(c[c.length - 1].x1)} ${base} Z`;
  }
  return out;
}

/** Past part of the curve (segments that end at or before `nowIdx`) and forecast part (start at or after it). The now point belongs to both, so the line never breaks. */
export function splitAt(
  segs: Seg[],
  nowIdx: number,
): { past: Seg[]; forecast: Seg[] } {
  return {
    past: segs.filter((s) => s.j <= nowIdx),
    forecast: segs.filter((s) => s.i >= nowIdx),
  };
}

/** y axis top: at least 100, and the next multiple of 50 above the peak so the peak never touches the top edge. */
export function niceMax(peak: number | null | undefined): number {
  if (peak == null || !Number.isFinite(peak)) return 100;
  return Math.max(100, (Math.floor(peak / 50) + 1) * 50);
}

/**
 * The values the plot spans: the day itself with room for its labels, so its shape fills the height. A quiet day still gets at least
 * 40 points, so a wobble of two never looks like a storm. The scale's numbers are always drawn, since the floor is rarely zero.
 */
export function valueRange(
  low: number | null | undefined,
  peak: number | null | undefined,
): { min: number; max: number } {
  if (peak == null || !Number.isFinite(peak)) return { min: 0, max: 100 };
  const lo = low == null || !Number.isFinite(low) ? peak : Math.min(low, peak);
  const span = Math.max(40, peak - lo);
  const mid = (lo + peak) / 2;
  const min = Math.max(0, mid - span * 0.85);
  return { min, max: Math.max(mid + span * 0.75, min + span) };
}

/** Two to four round numbers inside a range, for the scale. */
export function roundTicks(min: number, max: number): number[] {
  const rough = (max - min) / 3;
  if (!(rough > 0)) return [];
  const unit = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * unit).find((v) => v >= rough)!;
  const out: number[] = [];
  for (let k = Math.ceil(min / step); k * step <= max; k += 1)
    if (k > 0) out.push(k * step);
  return out;
}

/** AQI band edges that get a hairline. */
export const BAND_EDGES = [50, 100, 150, 200, 300] as const;
export const thresholdsFor = (yMax: number): number[] =>
  BAND_EDGES.filter((e) => e <= yMax);

/** Index of the entry in `xs` (sorted ascending) closest to `x`. */
export function nearestIndex(xs: number[], x: number): number {
  const n = xs.length;
  if (n === 0) return -1;
  if (x <= xs[0]) return 0;
  if (x >= xs[n - 1]) return n - 1;
  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (xs[mid] <= x) lo = mid;
    else hi = mid;
  }
  return x - xs[lo] <= xs[hi] - x ? lo : hi;
}

export const clamp = (v: number, lo: number, hi: number) =>
  Math.min(Math.max(v, lo), Math.max(lo, hi));

/* ---------- colour along time ---------- */

type Rgb = [number, number, number];
const hexRgb = (hex: string): Rgb => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const BAND_RGB: Rgb[] = AQI_STRIP.map(hexRgb);
export const bandColor = (aqi: number): string => AQI_STRIP[bandForAqi(aqi)];

export interface Stop {
  offset: number;
  color: string;
}

/** How much lightness a line loses against its fill colour: enough that yellow reads on near-white paper, hue and chroma kept (a mix towards ink would turn yellow to olive). */
export const DEEP = 0.15;

const rgbToHsl = ([r, g, b]: Rgb): [number, number, number] => {
  const R = r / 255;
  const G = g / 255;
  const B = b / 255;
  const mx = Math.max(R, G, B);
  const mn = Math.min(R, G, B);
  const l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn;
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h =
    mx === R
      ? (G - B) / d + (G < B ? 6 : 0)
      : mx === G
        ? (B - R) / d + 2
        : (R - G) / d + 4;
  return [h * 60, s, l];
};
const hslToRgb = (h: number, s: number, l: number): Rgb => {
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return Math.round(
      255 * (l - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)))),
    );
  };
  return [f(0), f(8), f(4)];
};
const darken = (c: Rgb, t: number): Rgb => {
  if (t <= 0) return c;
  const [h, s, l] = rgbToHsl(c);
  // A touch more chroma as it darkens, so it stays a colour instead of going muddy.
  return hslToRgb(h, Math.min(1, s * (1 + 0.3 * t)), l * (1 - t));
};
const rgbCss = (c: Rgb) => `rgb(${c[0]},${c[1]},${c[2]})`;
const RAW_BAND_INK: string[] = BAND_RGB.map(rgbCss);
const DEFAULT_BAND_INK: string[] = BAND_RGB.map((c) => rgbCss(darken(c, DEEP)));
const deepenedCssCache = new Map<string, string>();
const RGB_RE = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/;

/** The band colour for a value, darkened by `t` (0 = the band colour itself). Lines, dots and numbers use this; fills keep the light colour. */
export const bandInk = (aqi: number, t = DEEP): string => {
  const b = bandForAqi(aqi);
  if (t === DEEP) return DEFAULT_BAND_INK[b];
  if (t <= 0) return RAW_BAND_INK[b];
  return rgbCss(darken(BAND_RGB[b], t));
};

function darkenCss(color: string, t: number): string {
  const key = `${t}|${color}`;
  const hit = deepenedCssCache.get(key);
  if (hit !== undefined) return hit;
  const m = RGB_RE.exec(color);
  const out = m ? rgbCss(darken([+m[1], +m[2], +m[3]], t)) : color;
  if (deepenedCssCache.size >= 256) deepenedCssCache.clear();
  deepenedCssCache.set(key, out);
  return out;
}

/** Same stops, each colour darkened by `t`. Stops that are not `rgb(r,g,b)` are left as they are. */
export function deepenStops(stops: Stop[], t = DEEP): Stop[] {
  return stops.map((s) => {
    const color = darkenCss(s.color, t);
    return color === s.color ? s : { offset: s.offset, color };
  });
}

/**
 * Drops redundant interior stops inside constant-colour runs (`A, A, A -> A, A`) while keeping every transition boundary.
 * Produces an identical SVG linearGradient with far fewer `<stop>` DOM nodes.
 */
export function compactStops(stops: Stop[]): Stop[] {
  const n = stops.length;
  if (n <= 2) return stops;
  const out: Stop[] = [stops[0]];
  for (let i = 1; i < n - 1; i += 1) {
    const cur = stops[i];
    if (cur.color === stops[i - 1].color && cur.color === stops[i + 1].color)
      continue;
    out.push(cur);
  }
  out.push(stops[n - 1]);
  return out;
}

/**
 * Gradient stops along x for the line: each hour contributes its band colour, mixed 1:2:1 with the hours either side so a
 * change of band blends over a couple of hours instead of cutting. `xs` are plot x, `aqis` the values (null = no data).
 */
export function colourStops(
  xs: number[],
  aqis: (number | null)[],
  x0: number,
  w: number,
): Stop[] {
  const n = xs.length;
  const rgb: (Rgb | null)[] = new Array(n);
  for (let k = 0; k < n; k += 1) {
    const a = aqis[k];
    rgb[k] = a == null ? null : BAND_RGB[bandForAqi(a)];
  }
  const denom = w || 1;
  const stops: Stop[] = [];
  for (let k = 0; k < n; k += 1) {
    const c = rgb[k];
    if (!c) continue;
    let r = c[0] * 2;
    let g = c[1] * 2;
    let b = c[2] * 2;
    let wt = 2;
    const prev = k > 0 ? rgb[k - 1] : null;
    if (prev) {
      r += prev[0];
      g += prev[1];
      b += prev[2];
      wt += 1;
    }
    const next = k + 1 < n ? rgb[k + 1] : null;
    if (next) {
      r += next[0];
      g += next[1];
      b += next[2];
      wt += 1;
    }
    const offset = clamp((xs[k] - x0) / denom, 0, 1);
    stops.push({
      offset,
      color: `rgb(${Math.round(r / wt)},${Math.round(g / wt)},${Math.round(b / wt)})`,
    });
  }
  return stops;
}

/* ---------- ribbon ---------- */

export interface Cell {
  from: number;
  to: number;
  band: number;
}

/**
 * Ribbon cells in x. The series' runs are hour-aligned ([from, to) starting at the hour), but the line's point for an hour is
 * drawn AT the hour, so each cell is shifted back half an hour to centre on its point, then clipped to the plot.
 */
export function ribbonCells(
  runs: { from: number; to: number; band: number }[],
  xOf: (t: number) => number,
  x0: number,
  x1: number,
  halfHour: number,
): Cell[] {
  const out: Cell[] = [];
  for (const r of runs) {
    const a = clamp(xOf(r.from) - halfHour, x0, x1);
    const b = clamp(xOf(r.to) - halfHour, x0, x1);
    if (b - a > 0.25) out.push({ from: a, to: b, band: r.band });
  }
  return out;
}

/* ---------- labels ---------- */

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const intersects = (a: Box, b: Box, pad = 0): boolean =>
  a.x < b.x + b.w + pad &&
  a.x + a.w + pad > b.x &&
  a.y < b.y + b.h + pad &&
  a.y + a.h + pad > b.y;

function hasOverlap(box: Box, list: Box[], pad: number): boolean {
  for (let i = 0; i < list.length; i += 1) {
    if (intersects(box, list[i], pad)) return true;
  }
  return false;
}

export interface LabelSpec {
  id: string;
  w: number;
  h: number;
  /** Top-left corners to try, best first. Each is clamped into the bounds before it is tested. */
  candidates: { x: number; y: number }[];
}

/**
 * Places labels one after another (the order is the priority): the first candidate that, with x clamped inside `bounds`, sits
 * fully inside vertically and touches no obstacle or earlier label wins. A label with no free spot comes back null (the caller
 * omits it). y is never clamped: a label pushed off the top or bottom would land on the dot it describes.
 */
export function placeLabels(
  specs: LabelSpec[],
  bounds: Box,
  obstacles: Box[] = [],
  pad = 3,
): Record<string, { x: number; y: number } | null> {
  const taken: Box[] = [...obstacles];
  const out: Record<string, { x: number; y: number } | null> = {};
  for (const spec of specs) {
    out[spec.id] = null;
    for (const c of spec.candidates) {
      const box: Box = {
        x: clamp(c.x, bounds.x, bounds.x + bounds.w - spec.w),
        y: c.y,
        w: spec.w,
        h: spec.h,
      };
      if (
        box.w > bounds.w ||
        box.y < bounds.y ||
        box.y + box.h > bounds.y + bounds.h ||
        hasOverlap(box, taken, pad)
      )
        continue;
      out[spec.id] = { x: box.x, y: box.y };
      taken.push(box);
      break;
    }
  }
  return out;
}

export interface LabelOption {
  w: number;
  h: number;
  candidates: { x: number; y: number }[];
}

export interface LabelChoice {
  x: number;
  y: number;
  /** Index of the option (text variant) that fitted. */
  option: number;
}

/**
 * Like placeLabels, but each label offers text variants (long first, then shorter) and obstacles come in two kinds. Every label
 * tries all its variants and spots while keeping clear of the `soft` boxes (a hairline); only a label marked `crossSoft` may then
 * fall back to a spot that crosses one, and one marked `ignoreSoft` never minds them (its spots are tied to something else, a column). Hard boxes and earlier labels are never overlapped. No fit: null.
 */
export function placeBest(
  specs: {
    id: string;
    options: LabelOption[];
    crossSoft?: boolean;
    ignoreSoft?: boolean;
  }[],
  bounds: Box,
  hard: Box[] = [],
  soft: Box[] = [],
  pad = 3,
): Record<string, LabelChoice | null> {
  const taken: Box[] = [...hard];
  const out: Record<string, LabelChoice | null> = {};
  for (const spec of specs) {
    out[spec.id] = null;
    const passes = spec.ignoreSoft
      ? [[]]
      : spec.crossSoft
        ? [soft, []]
        : [soft];
    search: for (const avoid of passes) {
      for (let o = 0; o < spec.options.length; o++) {
        const opt = spec.options[o];
        for (const c of opt.candidates) {
          const box: Box = {
            x: clamp(c.x, bounds.x, bounds.x + bounds.w - opt.w),
            y: c.y,
            w: opt.w,
            h: opt.h,
          };
          if (
            box.w > bounds.w ||
            box.y < bounds.y ||
            box.y + box.h > bounds.y + bounds.h
          )
            continue;
          if (hasOverlap(box, taken, pad) || hasOverlap(box, avoid, pad))
            continue;
          out[spec.id] = { x: box.x, y: box.y, option: o };
          taken.push(box);
          break search;
        }
      }
    }
  }
  return out;
}

/**
 * Small boxes strung along a curve, for keeping labels off the line. A box every `step` px of path length, each `2 * r` square, so
 * neighbours touch; steep spikes get as many boxes as their length needs.
 */
export function curveBoxes(segs: Seg[], r = 3, step = 5): Box[] {
  const out: Box[] = [];
  for (const s of segs) {
    const len =
      Math.hypot(s.c1x - s.x0, s.c1y - s.y0) +
      Math.hypot(s.c2x - s.c1x, s.c2y - s.c1y) +
      Math.hypot(s.x1 - s.c2x, s.y1 - s.c2y);
    const n = Math.max(1, Math.ceil(len / step));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const u = 1 - t;
      const x =
        u * u * u * s.x0 +
        3 * u * u * t * s.c1x +
        3 * u * t * t * s.c2x +
        t * t * t * s.x1;
      const y =
        u * u * u * s.y0 +
        3 * u * u * t * s.c1y +
        3 * u * t * t * s.c2y +
        t * t * t * s.y1;
      out.push({ x: x - r, y: y - r, w: 2 * r, h: 2 * r });
    }
  }
  return out;
}

/**
 * Candidate corners for a label next to a dot, best first: centred on the dot, then slid left and right in small steps (the dot
 * always stays under the label's span), on the preferred side; with `both` the other side follows.
 */
export function aroundDot(
  cx: number,
  cy: number,
  w: number,
  h: number,
  gap: number,
  prefer: 'above' | 'below',
  both = true,
  step = 8,
): { x: number; y: number }[] {
  const above = cy - gap - h;
  const below = cy + gap;
  const rows = prefer === 'above' ? [above, below] : [below, above];
  const reach = Math.max(0, w / 2 - 6);
  const shifts = [0];
  for (let d = step; d < reach; d += step) shifts.push(d, -d);
  if (reach > 0) shifts.push(reach, -reach);
  const out: { x: number; y: number }[] = [];
  for (const y of both ? rows : rows.slice(0, 1))
    for (const dx of shifts) out.push({ x: cx - w / 2 + dx, y });
  return out;
}

/* ---------- text width ---------- */

let ctx: CanvasRenderingContext2D | null | undefined;
const MAX_WIDTH_CACHE = 512;
const widths = new Map<string, number>();

/** Rendered width of a label in px. Uses a canvas when there is one, else a per-script estimate (tests, SSR). */
export function textWidth(
  text: string,
  size: number,
  weight = 500,
  family = 'Geist, system-ui, sans-serif',
): number {
  const key = `${weight}|${size}|${text}`;
  const hit = widths.get(key);
  if (hit != null) return hit;
  if (ctx === undefined) {
    try {
      ctx =
        typeof document !== 'undefined'
          ? document.createElement('canvas').getContext('2d')
          : null;
    } catch {
      ctx = null;
    }
  }
  let w: number;
  if (ctx) {
    ctx.font = `${weight} ${size}px ${family}`;
    w = ctx.measureText(text).width;
  } else {
    w = 0;
    for (const ch of text) {
      const c = ch.codePointAt(0) ?? 0;
      w +=
        (c >= 0x0c80 && c <= 0x0cff
          ? 0.66
          : c >= 0x0900 && c <= 0x097f
            ? 0.62
            : /[0-9]/.test(ch)
              ? 0.58
              : ch === ' '
                ? 0.3
                : 0.56) * size;
    }
  }
  w = Math.ceil(w);
  if (widths.size >= MAX_WIDTH_CACHE) {
    const oldest = widths.keys().next().value;
    if (oldest !== undefined) widths.delete(oldest);
  }
  widths.set(key, w);
  return w;
}
