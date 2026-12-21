import type { AirPollutant } from '../../../components/now/airReading';
import {
  POLLUTANT_GUIDES,
  type AirSeries,
  type PollutantId,
  type SeriesPoint,
} from '../../../lib/air/airSeries';
import type { DaySlot } from '../../../lib/air/dayTimeline';
import {
  HOUR_MS,
  constantZoneOffsetMs,
  localDateKey,
  localHour,
} from '../../../lib/air/time';
import { bandIndex } from '../../theme';

export const HORIZON = 18;
const INTRA_HORIZON = 12;
const STABILITY_HOURS = 8;

export interface AheadPoint {
  hour: number;
  tomorrow: boolean;
  aqi: number | null;
}

export interface Outlook {
  kind: 'better' | 'worse';
  hour: number;
  tomorrow: boolean;
  toBand: number;
}

export interface IntraShift {
  kind: 'better' | 'worse';
  hour: number;
  tomorrow: boolean;
}

export type Intensity =
  | 'crisp'
  | 'clean'
  | 'light'
  | 'borderline'
  | 'elevated'
  | 'heavy'
  | 'severe'
  | 'extreme';
export type PartOfDay = 'dawn' | 'morning' | 'afternoon' | 'evening' | 'night';
export type Temporal = 'past' | 'now' | 'future';
export type Momentum = 'clearing' | 'building' | 'steady' | 'unknown';
export type Baseline = 'cleaner' | 'heavier' | 'typical' | 'unknown';
export type Stability = 'calm' | 'shifting' | 'volatile' | 'unknown';

export interface DriverSignal {
  id: PollutantId;
  ratio: number;
  dominant: boolean;
  mixed: boolean;
}

export interface AirEquilibrium {
  aqi: number;
  band: number;
  intensity: Intensity;
  hour: number;
  partOfDay: PartOfDay;
  temporal: Temporal;
  dateKey: string;
  nowAqi: number | null;
  outlook: Outlook | null;
  intraShift: IntraShift | null;
  momentum: Momentum;
  recentDelta: number | null;
  baseline: Baseline;
  baselineDelta: number | null;
  stability: Stability;
  driver: DriverSignal | null;
}

export interface EquilibriumInput {
  aqi: number;
  scrub: number | null;
  nowHour: number;
  nowAqi?: number | null;
  ahead: AheadPoint[];
  series?: AirSeries | null;
  slots?: (DaySlot | undefined)[] | null;
  pollutants?: readonly AirPollutant[] | null;
  nowMs: number;
  timeZone: string;
}

interface SeriesIndex {
  dateKey: string;
  points: SeriesPoint[];
  hours: Int8Array;
  days: string[];
  todayByHour: Map<number, number>;
}

const seriesIndexCache = new WeakMap<AirSeries, Map<string, SeriesIndex>>();

const pad2 = (n: number) => (n < 10 ? `0${n}` : `${n}`);

function getSeriesIndex(
  series: AirSeries,
  nowMs: number,
  timeZone: string,
): SeriesIndex {
  const dateKey = localDateKey(nowMs, timeZone);
  const cacheKey = `${timeZone}|${dateKey}`;
  let byKey = seriesIndexCache.get(series);
  if (!byKey) {
    byKey = new Map();
    seriesIndexCache.set(series, byKey);
  }
  const hit = byKey.get(cacheKey);
  if (hit) return hit;

  const { points } = series;
  const hours = new Int8Array(points.length);
  const days = new Array<string>(points.length);
  const todayByHour = new Map<number, number>();
  const fixedOffset =
    points.length > 0
      ? constantZoneOffsetMs(points[0].t, points[points.length - 1].t, timeZone)
      : null;
  if (fixedOffset != null) {
    const scratch = new Date(0);
    let lastDayNum = -1;
    let lastDayKey = '';
    for (let i = 0; i < points.length; i++) {
      const shifted = points[i].t + fixedOffset;
      scratch.setTime(shifted);
      const h = scratch.getUTCHours();
      const dayNum = Math.floor(shifted / 86_400_000);
      if (dayNum !== lastDayNum) {
        lastDayNum = dayNum;
        lastDayKey = `${scratch.getUTCFullYear()}-${pad2(scratch.getUTCMonth() + 1)}-${pad2(scratch.getUTCDate())}`;
      }
      hours[i] = h;
      days[i] = lastDayKey;
      if (lastDayKey === dateKey && !todayByHour.has(h)) {
        todayByHour.set(h, i);
      }
    }
  } else {
    for (let i = 0; i < points.length; i++) {
      const t = points[i].t;
      const h = localHour(t, timeZone);
      const d = localDateKey(t, timeZone);
      hours[i] = h;
      days[i] = d;
      if (d === dateKey && !todayByHour.has(h)) {
        todayByHour.set(h, i);
      }
    }
  }
  const idx: SeriesIndex = { dateKey, points, hours, days, todayByHour };
  if (byKey.size >= 4) byKey.clear();
  byKey.set(cacheKey, idx);
  return idx;
}

const POLLUTANT_IDS: readonly PollutantId[] = ['pm25', 'pm10', 'no2', 'o3'];

export function intensityOf(aqi: number): Intensity {
  if (aqi <= 25) return 'crisp';
  if (aqi <= 50) return 'clean';
  if (aqi <= 75) return 'light';
  if (aqi <= 100) return 'borderline';
  if (aqi <= 150) return 'elevated';
  if (aqi <= 200) return 'heavy';
  if (aqi <= 300) return 'severe';
  return 'extreme';
}

export function partOfDayOf(hour: number): PartOfDay {
  const h = ((Math.round(hour) % 24) + 24) % 24;
  if (h >= 5 && h <= 8) return 'dawn';
  if (h >= 9 && h <= 11) return 'morning';
  if (h >= 12 && h <= 16) return 'afternoon';
  if (h >= 17 && h <= 20) return 'evening';
  return 'night';
}

export function aheadOf(
  series: AirSeries | null,
  slots: (DaySlot | undefined)[] | null,
  hour: number,
  now: number,
  timeZone: string,
): AheadPoint[] {
  if (series) {
    const index = getSeriesIndex(series, now, timeZone);
    const atIdx = index.todayByHour.get(hour);
    if (atIdx !== undefined) {
      const at = index.points[atIdx];
      const maxT = at.t + HORIZON * HOUR_MS;
      const out: AheadPoint[] = [];
      for (let i = atIdx + 1; i < index.points.length; i++) {
        const p = index.points[i];
        if (p.t > maxT) break;
        if (p.t <= at.t) continue;
        out.push({
          hour: index.hours[i],
          tomorrow: index.days[i] !== index.dateKey,
          aqi: p.aqi,
        });
      }
      return out;
    }
  }
  if (!slots) return [];
  const out: AheadPoint[] = [];
  for (let i = 0; i < slots.length; i++) {
    const sl = slots[i];
    if (sl && sl.hour > hour)
      out.push({ hour: sl.hour, tomorrow: false, aqi: sl.aqi });
  }
  return out;
}

function findIndexedPoint(
  index: SeriesIndex,
  hour: number,
): { idx: number; point: SeriesPoint } | null {
  const idx = index.todayByHour.get(hour);
  return idx === undefined ? null : { idx, point: index.points[idx] };
}

/** First sustained band crossing within HORIZON; single-hour spikes over a band edge are ignored. */
export function outlookOf(aqi: number, ahead: AheadPoint[]): Outlook | null {
  const band = bandIndex(aqi);
  const pts = ahead.slice(0, HORIZON);
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (p.aqi == null) continue;
    const b = bandIndex(p.aqi);
    if (b === band) continue;
    const next = pts[i + 1];
    if (next && (next.aqi == null || bandIndex(next.aqi) !== b)) continue;
    return {
      kind: b < band ? 'better' : 'worse',
      hour: p.hour,
      tomorrow: p.tomorrow,
      toBand: b,
    };
  }
  return null;
}

/** Significant sustained shift within the same AQI band over the next 12 hours. */
export function intraShiftOf(
  aqi: number,
  ahead: AheadPoint[],
): IntraShift | null {
  const pts = ahead.slice(0, INTRA_HORIZON);
  const minDelta = Math.max(18, Math.round(aqi * 0.22));
  const confirmDelta = Math.max(14, Math.round(aqi * 0.16));
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (p.aqi == null) continue;
    const diff = p.aqi - aqi;
    if (Math.abs(diff) < minDelta) continue;
    const next = pts[i + 1];
    if (!next || next.aqi == null) continue;
    const nextDiff = next.aqi - aqi;
    if (
      Math.sign(nextDiff) !== Math.sign(diff) ||
      Math.abs(nextDiff) < confirmDelta
    )
      continue;
    return {
      kind: diff < 0 ? 'better' : 'worse',
      hour: p.hour,
      tomorrow: p.tomorrow,
    };
  }
  return null;
}

export function momentumOf(
  aqi: number,
  series: AirSeries | null | undefined,
  slots: (DaySlot | undefined)[] | null | undefined,
  hour: number,
  nowMs: number,
  timeZone: string,
): { momentum: Momentum; recentDelta: number | null } {
  const index = series ? getSeriesIndex(series, nowMs, timeZone) : null;
  return momentumFromIndex(aqi, index, slots, hour);
}

function momentumFromIndex(
  aqi: number,
  index: SeriesIndex | null,
  slots: (DaySlot | undefined)[] | null | undefined,
  hour: number,
): { momentum: Momentum; recentDelta: number | null } {
  const pastVals = recentPastValues(index, slots, hour);
  if (pastVals.length === 0) return { momentum: 'unknown', recentDelta: null };
  const mean = pastVals.reduce((sum, v) => sum + v, 0) / pastVals.length;
  const delta = Math.round(aqi - mean);
  const moveAt = Math.max(10, Math.round(aqi * 0.14));
  const calmAt = Math.max(6, Math.round(aqi * 0.08));
  if (delta <= -moveAt) return { momentum: 'clearing', recentDelta: delta };
  if (delta >= moveAt) return { momentum: 'building', recentDelta: delta };
  return {
    momentum: Math.abs(delta) <= calmAt ? 'steady' : 'unknown',
    recentDelta: delta,
  };
}

function recentPastValues(
  index: SeriesIndex | null,
  slots: (DaySlot | undefined)[] | null | undefined,
  hour: number,
): number[] {
  if (index) {
    const found = findIndexedPoint(index, hour);
    if (found) {
      const minT = found.point.t - 4 * HOUR_MS;
      const maxT = found.point.t - 2 * HOUR_MS;
      const out: number[] = [];
      for (let i = found.idx - 1; i >= 0; i--) {
        const p = index.points[i];
        if (p.t < minT) break;
        if (p.t <= maxT && p.aqi != null) out.push(p.aqi);
      }
      return out;
    }
  }
  if (!slots) return [];
  const out: number[] = [];
  for (let h = hour - 4; h <= hour - 2; h++) {
    const val = h >= 0 ? slots[h]?.aqi : null;
    if (val != null) out.push(val);
  }
  return out;
}

/** Compares this hour against the same local hour across the previous 1 to 5 days. */
export function baselineOf(
  aqi: number,
  series: AirSeries | null | undefined,
  hour: number,
  nowMs: number,
  timeZone: string,
): { baseline: Baseline; baselineDelta: number | null } {
  if (!series) return { baseline: 'unknown', baselineDelta: null };
  return baselineFromIndex(aqi, getSeriesIndex(series, nowMs, timeZone), hour);
}

function baselineFromIndex(
  aqi: number,
  index: SeriesIndex | null,
  hour: number,
): { baseline: Baseline; baselineDelta: number | null } {
  if (!index) return { baseline: 'unknown', baselineDelta: null };
  const found = findIndexedPoint(index, hour);
  if (!found) return { baseline: 'unknown', baselineDelta: null };
  const cutoff = found.point.t - 12 * HOUR_MS;
  let sum = 0;
  let count = 0;
  for (let i = found.idx - 1; i >= 0; i--) {
    const p = index.points[i];
    if (p.t >= cutoff || p.aqi == null) continue;
    if (index.hours[i] === hour) {
      sum += p.aqi;
      count++;
    }
  }
  if (count === 0) return { baseline: 'unknown', baselineDelta: null };
  const mean = sum / count;
  const delta = Math.round(aqi - mean);
  const shiftAt = Math.max(14, Math.round(mean * 0.2));
  if (delta <= -shiftAt) return { baseline: 'cleaner', baselineDelta: delta };
  if (delta >= shiftAt) return { baseline: 'heavier', baselineDelta: delta };
  return { baseline: 'typical', baselineDelta: delta };
}

export function stabilityOf(aqi: number, ahead: AheadPoint[]): Stability {
  const vals = ahead
    .slice(0, STABILITY_HOURS)
    .map((p) => p.aqi)
    .filter((v): v is number => v != null);
  if (vals.length < 4) return 'unknown';
  const all = [aqi, ...vals];
  const spread = Math.max(...all) - Math.min(...all);
  if (spread <= Math.max(10, Math.round(aqi * 0.12))) return 'calm';
  if (spread >= Math.max(35, Math.round(aqi * 0.35))) return 'volatile';
  return 'shifting';
}

export function driverSignalOf(
  aqi: number,
  series: AirSeries | null | undefined,
  pollutants: readonly AirPollutant[] | null | undefined,
  hour: number,
  temporal: Temporal,
  nowMs: number,
  timeZone: string,
): DriverSignal | null {
  const index = series ? getSeriesIndex(series, nowMs, timeZone) : null;
  return driverSignalFromIndex(aqi, index, pollutants, hour, temporal);
}

function driverSignalFromIndex(
  aqi: number,
  index: SeriesIndex | null,
  pollutants: readonly AirPollutant[] | null | undefined,
  hour: number,
  temporal: Temporal,
): DriverSignal | null {
  const ratios = pollutantRatios(index, pollutants, hour, temporal);
  if (ratios.length === 0) return null;
  ratios.sort((a, b) => b.ratio - a.ratio);
  const [top, second] = ratios;
  const elevated = aqi >= 65 && top.ratio >= 0.65;
  const leads = !second || top.ratio >= second.ratio * 1.15;
  const mixed = elevated && top.ratio >= 0.9 && !!second && !leads;
  return {
    id: top.id,
    ratio: top.ratio,
    dominant: elevated && (leads || top.ratio >= 0.9) && !mixed,
    mixed,
  };
}

function pollutantRatios(
  index: SeriesIndex | null,
  pollutants: readonly AirPollutant[] | null | undefined,
  hour: number,
  temporal: Temporal,
): Array<{ id: PollutantId; ratio: number }> {
  if (temporal === 'now' && pollutants && pollutants.length > 0) {
    return pollutants
      .filter(
        (p): p is AirPollutant & { value: number } =>
          typeof p.value === 'number' &&
          Number.isFinite(p.value) &&
          p.guide > 0,
      )
      .map((p) => ({ id: p.id, ratio: p.value / p.guide }));
  }
  const found = index ? findIndexedPoint(index, hour) : null;
  if (!found) return [];
  const pt = found.point;
  return POLLUTANT_IDS.flatMap((id) => {
    const val = pt[id];
    return typeof val === 'number' && Number.isFinite(val)
      ? [{ id, ratio: val / POLLUTANT_GUIDES[id] }]
      : [];
  });
}

function resolveNowAqi(
  explicit: number | null | undefined,
  slots: (DaySlot | undefined)[] | null | undefined,
  index: SeriesIndex | null,
  nowHour: number,
): number | null {
  if (explicit != null && Number.isFinite(explicit))
    return Math.max(0, Math.round(explicit));
  const slotVal = slots?.[nowHour]?.aqi;
  if (slotVal != null && Number.isFinite(slotVal))
    return Math.max(0, Math.round(slotVal));
  const found = index ? findIndexedPoint(index, nowHour) : null;
  return found?.point.aqi != null && Number.isFinite(found.point.aqi)
    ? Math.max(0, Math.round(found.point.aqi))
    : null;
}

export function extractEquilibrium(input: EquilibriumInput): AirEquilibrium {
  const aqi = Math.max(0, Math.round(input.aqi));
  const hour = input.scrub ?? input.nowHour;
  const temporal: Temporal =
    input.scrub == null
      ? 'now'
      : input.scrub < input.nowHour
        ? 'past'
        : 'future';
  const index = input.series
    ? getSeriesIndex(input.series, input.nowMs, input.timeZone)
    : null;
  const dateKey = index
    ? index.dateKey
    : localDateKey(input.nowMs, input.timeZone);
  const outlook = temporal === 'past' ? null : outlookOf(aqi, input.ahead);
  const intraShift =
    temporal === 'past' || outlook ? null : intraShiftOf(aqi, input.ahead);
  const { momentum, recentDelta } = momentumFromIndex(
    aqi,
    index,
    input.slots,
    hour,
  );
  const { baseline, baselineDelta } = baselineFromIndex(aqi, index, hour);
  return {
    aqi,
    band: bandIndex(aqi),
    intensity: intensityOf(aqi),
    hour,
    partOfDay: partOfDayOf(hour),
    temporal,
    dateKey,
    nowAqi:
      temporal === 'past'
        ? resolveNowAqi(input.nowAqi, input.slots, index, input.nowHour)
        : aqi,
    outlook,
    intraShift,
    momentum,
    recentDelta,
    baseline,
    baselineDelta,
    stability: temporal === 'past' ? 'unknown' : stabilityOf(aqi, input.ahead),
    driver: driverSignalFromIndex(aqi, index, input.pollutants, hour, temporal),
  };
}

/** Deterministic FNV-1a 32-bit hash for stable variation across places, days, hours, and conditions. */
export function hashSeed(
  parts: readonly (string | number | null | undefined)[],
): number {
  let h = 0x811c9dc5;
  for (const part of parts) {
    const str = part == null ? '' : String(part);
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    h ^= 0x1f;
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
