/** Everything the plot needs, derived once from a view and a size. Pure: no React, no DOM. */
import type { SeriesView } from '../../../lib/air/airSeries';
import {
  HOUR_MS,
  localDateKey,
  shiftDateKey,
  startOfLocalDay,
} from '../../../lib/air/time';
import {
  clamp,
  colourStops,
  compactStops,
  deepenStops,
  monotoneSegments,
  splitAt,
  valueRange,
  type Seg,
  type Stop,
} from './geometry';
import { AXIS_GAP, AXIS_H, plotHeight } from '../room';

export { AXIS_GAP, AXIS_H, plotHeight };

/** The plot starts and ends this far inside the svg: round caps and end dots stay inside the box (nothing can poke out and widen the page). */
export const EDGE = 3;
/** Headroom above the plot: the best time's label lives here; the Peak label sits just under it. */
export const TOP = 34;
export interface Dot {
  idx: number;
  x: number;
  y: number;
  forecast: boolean;
}

export interface PlotLayout {
  W: number;
  H: number;
  svgH: number;
  x0: number;
  x1: number;
  w: number;
  top: number;
  baseY: number;
  axisY: number;
  yMin: number;
  yMax: number;
  /** y of the highest point drawn (where the area fade starts). */
  fadeTop: number;
  xs: number[];
  ys: (number | null)[];
  segs: Seg[];
  past: Seg[];
  forecast: Seg[];
  /** Runs of one hour: drawn as dots. */
  dots: Dot[];
  /** Band colours along time: the light ones fill, the deepened ones draw the line. */
  stops: Stop[];
  lineStops: Stop[];
  nowIdx: number;
  nowX: number;
  nowY: number | null;
  /** Local-day epoch bounds `[todayStart, todayEnd)` for `points[nowIdx]`, so scrubbing checks "Today" in O(1). */
  todayStart: number | null;
  todayEnd: number | null;
  best: { a: number; b: number } | null;
  peak: { idx: number; x: number; y: number } | null;
  low: { idx: number; x: number; y: number } | null;
  /** x for a point's time. */
  xOf: (t: number) => number;
  yOf: (v: number) => number;
}

export function computeLayout(
  view: SeriesView,
  W: number,
  H: number,
): PlotLayout {
  const pts = view.points;
  const n = pts.length;
  const x0 = EDGE;
  const x1 = Math.max(x0 + 40, W - EDGE);
  const w = x1 - x0;
  const top = TOP;
  const baseY = H - 1;
  const t0 = n ? pts[0].t : 0;
  const t1 = n ? pts[n - 1].t : 1;
  const span = Math.max(1, t1 - t0);
  const xOf = (t: number) => x0 + ((t - t0) / span) * w;
  let peakAqi = view.peak?.aqi ?? 0;
  if (view.peak == null) {
    for (let i = 0; i < n; i += 1) {
      const aqi = pts[i].aqi;
      if (aqi != null && aqi > peakAqi) peakAqi = aqi;
    }
  }
  let lowAqi = view.low?.aqi ?? peakAqi;
  for (const q of pts) if (q.aqi != null && q.aqi < lowAqi) lowAqi = q.aqi;
  const { min: yMin, max: yMax } = valueRange(lowAqi, peakAqi);
  const yOf = (v: number) =>
    top + ((yMax - clamp(v, yMin, yMax)) / (yMax - yMin)) * (baseY - top);

  const xs = new Array<number>(n);
  const ys = new Array<number | null>(n);
  const aqis = new Array<number | null>(n);
  let highest = baseY;
  for (let i = 0; i < n; i += 1) {
    const p = pts[i];
    xs[i] = xOf(p.t);
    aqis[i] = p.aqi;
    if (p.aqi == null) {
      ys[i] = null;
    } else {
      const y = yOf(p.aqi);
      ys[i] = y;
      if (y < highest) highest = y;
    }
  }
  const segs = monotoneSegments(xs, ys);
  const nowIdx = Math.min(Math.max(view.nowIndex, 0), Math.max(0, n - 1));
  const { past, forecast } = splitAt(segs, nowIdx);

  const dots: Dot[] = [];
  for (let i = 0; i < n; i += 1) {
    const y = ys[i];
    if (
      y != null &&
      (i === 0 || ys[i - 1] == null) &&
      (i === n - 1 || ys[i + 1] == null)
    ) {
      dots.push({ idx: i, x: xs[i], y, forecast: i > nowIdx });
    }
  }

  const idxOfT = (t: number) => {
    const guess = Math.round((t - t0) / HOUR_MS);
    if (guess >= 0 && guess < n && pts[guess].t === t) return guess;
    return pts.findIndex((p) => p.t === t);
  };
  const mark = (s: { t: number } | null) => {
    if (!s) return null;
    const idx = idxOfT(s.t);
    return idx < 0 || ys[idx] == null
      ? null
      : { idx, x: xs[idx], y: ys[idx] as number };
  };

  // Each hour-aligned window is centred on its points: shift half an hour back.
  const half = (HOUR_MS / 2 / span) * w;
  const bw = view.bestWindow;
  const best = bw
    ? {
        a: Math.max(x0, xOf(bw.from) - half),
        b: Math.min(x1, xOf(bw.to) - half),
      }
    : null;

  const stops = compactStops(colourStops(xs, aqis, x0, w));
  let todayStart: number | null = null;
  let todayEnd: number | null = null;
  if (n > 0) {
    if (view.range === 'day') {
      todayStart = t0;
      todayEnd = t1 + HOUR_MS;
    } else {
      const nowKey = localDateKey(pts[nowIdx].t, view.timeZone);
      todayStart = startOfLocalDay(nowKey, view.timeZone);
      todayEnd = startOfLocalDay(shiftDateKey(nowKey, 1), view.timeZone);
    }
  }

  return {
    W,
    H,
    svgH: plotHeight(H),
    x0,
    x1,
    w,
    top,
    baseY,
    axisY: baseY + AXIS_GAP,
    yMin,
    yMax,
    fadeTop: highest,
    xs,
    ys,
    segs,
    past,
    forecast,
    dots,
    stops,
    lineStops: deepenStops(stops),
    nowIdx,
    nowX: xs[nowIdx] ?? x0,
    nowY: ys[nowIdx] ?? null,
    todayStart,
    todayEnd,
    best: best && best.b - best.a > 2 ? best : null,
    peak: mark(view.peak),
    low:
      view.low && view.peak && view.low.t === view.peak.t
        ? null
        : mark(view.low),
    xOf,
    yOf,
  };
}

/** Valid (non-null) points in a view. */
export const validCount = (view: SeriesView) =>
  view.points.reduce((n, p) => n + (p.aqi == null ? 0 : 1), 0);
