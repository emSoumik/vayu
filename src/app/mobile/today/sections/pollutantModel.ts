/** Variant B (Bento): pure helpers (which pollutant drives, how it moved, how the best window reads). No React, no fetching. */
import { AQI_STRIP, bandIndex } from '../../theme';
import { pollutantHue } from '../../lib/summary';
import type { AirPollutant } from '../../../components/now/airReading';
import type {
  AirSeries,
  PollutantId,
  SeriesView,
} from '../../../lib/air/airSeries';
import {
  HOUR_MS,
  hourStartOf,
  localDateKey,
  localHour,
  shiftDateKey,
} from '../../../lib/air/time';
import type { Lang } from '../../../i18n/useI18n';

/** The arrows compare the live value with this many hours earlier. */
export const DELTA_HOURS = 3;

export type Measured = AirPollutant & { value: number };
export const isMeasured = (p: AirPollutant): p is Measured =>
  typeof p.value === 'number' && Number.isFinite(p.value);

/** value / guide, or null without a reading. */
export function ratioOf(p: AirPollutant): number | null {
  return isMeasured(p) && p.guide > 0 ? p.value / p.guide : null;
}

/** The driver is the pollutant furthest above (or closest to) its guide. Everything else stays in input order. Ties keep the first. */
export function splitPollutants(pols: readonly AirPollutant[]): {
  driver: Measured | null;
  rest: AirPollutant[];
} {
  let driver: Measured | null = null;
  let best = -Infinity;
  for (const p of pols) {
    const r = ratioOf(p);
    if (r != null && r > best) {
      best = r;
      driver = p as Measured;
    }
  }
  return { driver, rest: pols.filter((p) => p !== driver) };
}

/** Bars and the gauge fill to the guide value: full means at or above it. */
export const shareOfGuide = (ratio: number | null): number =>
  ratio == null ? 0 : Math.min(1, Math.max(0, ratio));

const STRIP_OF_HUE: Record<string, number> = {
  green: 0,
  yellow: 1,
  orange: 2,
  red: 3,
};
/** Traffic-light data colour for a ratio (same thresholds as pollutantHue), taken from the AQI strip so it matches the hero scale and the chart. */
export function ratioColor(ratio: number): string {
  return AQI_STRIP[STRIP_OF_HUE[pollutantHue(ratio)] ?? 3];
}

export type Trend = 'up' | 'down' | 'steady';

/** Live value minus the value `hours` earlier, both rounded as shown. Null when either side is missing. Looked up by epoch in the full series, never by index. */
export function deltaVsEarlier(
  id: PollutantId,
  value: number | null,
  series: AirSeries | null,
  nowMs: number,
  hours = DELTA_HOURS,
): number | null {
  if (!series || value == null || !Number.isFinite(value)) return null;
  const target = hourStartOf(nowMs, series.timeZone) - hours * HOUR_MS;
  const earlier = series.points.find((pt) => pt.t === target)?.[id];
  if (earlier == null || !Number.isFinite(earlier)) return null;
  return Math.round(value) - Math.round(earlier);
}

/** Small wobble is "steady": under 2 units, or under 5% of the value for big numbers. */
export function trendOf(delta: number, value: number): Trend {
  const dead = Math.max(2, 0.05 * Math.abs(value));
  return Math.abs(delta) < dead ? 'steady' : delta > 0 ? 'up' : 'down';
}

/** "7 pm" in English; Hindi uses a 24-hour clock so the label never mixes scripts (same rule as the hour arc). */
export function formatHour(
  epoch: number,
  timeZone: string,
  lang: Lang,
): string {
  const h = localHour(epoch, timeZone);
  return lang === 'en'
    ? `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`
    : `${String(h).padStart(2, '0')}:00`;
}

/** Short axis label for an hour of the day: "6 am" / "06". */
export function hourOfDayLabel(h: number, lang: Lang): string {
  return lang === 'en'
    ? `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`
    : String(h).padStart(2, '0');
}

export type DayRel = 'today' | 'tomorrow' | 'later';
export function dayRelation(
  epoch: number,
  nowMs: number,
  timeZone: string,
): DayRel {
  const day = localDateKey(epoch, timeZone);
  const today = localDateKey(nowMs, timeZone);
  if (day === today) return 'today';
  return day === shiftDateKey(today, 1) ? 'tomorrow' : 'later';
}

export type CellState = 'past' | 'now' | 'ahead';
export interface RibbonCell {
  t: number;
  /** AQI band 0..5, or null for an hour without data. */
  band: number | null;
  inWindow: boolean;
  state: CellState;
}

/** One cell per hour of the view (the day), flagged for the best window and for before/after now. */
export function ribbonCells(view: SeriesView, nowMs: number): RibbonCell[] {
  const nowStart = hourStartOf(nowMs, view.timeZone);
  const w = view.bestWindow;
  return view.points.map((pt) => ({
    t: pt.t,
    band: pt.aqi == null ? null : bandIndex(pt.aqi),
    inWindow: !!w && pt.t >= w.from && pt.t < w.to,
    state: pt.t < nowStart ? 'past' : pt.t === nowStart ? 'now' : 'ahead',
  }));
}

/** How many particles stand for a reading exactly at its guide value. */
const AT_GUIDE: Record<AirPollutant['id'], number> = {
  pm25: 120,
  pm10: 44,
  no2: 26,
  o3: 26,
};
const MAX_SHARE = 2;

/** Particles for a reading: its share of the guide, at least one when anything was measured. */
export function particleCount(p: AirPollutant): number {
  const r = ratioOf(p);
  if (r == null || r <= 0) return 0;
  return Math.max(1, Math.round(Math.min(MAX_SHARE, r) * AT_GUIDE[p.id]));
}
