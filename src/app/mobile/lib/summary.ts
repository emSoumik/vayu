import type { AirDaySummary, AirHistoryPoint } from '../../lib/air';
import type { AirReading } from '../../components/now/airReading';
import { aqiTone, type Hue } from '../pigments';

/* ── Formatting ─────────────────────────────────────────────────────── */

/** 0 -> "12 AM", 12 -> "12 PM", 15 -> "3 PM". Out-of-range hours wrap into a day. */
export function formatHour12(hour: number): string {
  const h = ((Math.round(hour) % 24) + 24) % 24;
  const suffix = h < 12 ? 'AM' : 'PM';
  const twelve = h % 12 === 0 ? 12 : h % 12;
  return `${twelve} ${suffix}`;
}

/** Compact axis form: 0 -> "12a", 15 -> "3p". */
export function formatHourShort(hour: number): string {
  return formatHour12(hour).replace(' AM', 'a').replace(' PM', 'p');
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const WEEKDAYS_LONG = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

function dayIndex(date: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  if (!match) return null;
  // Date-only strings are calendar days; build them in UTC so the host time zone never shifts the weekday.
  const d = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  );
  return Number.isNaN(d.getTime()) ? null : d.getUTCDay();
}

/** "2026-11-13" -> "Fri". Returns "" for an unparseable date. */
export function weekdayShort(date: string): string {
  const i = dayIndex(date);
  return i == null ? '' : WEEKDAYS[i];
}

/** "2026-11-13" -> "Friday". Returns "" for an unparseable date. */
export function weekdayLong(date: string): string {
  const i = dayIndex(date);
  return i == null ? '' : WEEKDAYS_LONG[i];
}

/** "Indiranagar, Bengaluru" -> "Indiranagar". */
export function areaName(
  area: string | undefined | null,
  fallback = 'Bengaluru',
): string {
  const first = area?.split(',')[0]?.trim();
  return first || fallback;
}

/* ── AQI semantics (US EPA bands) ───────────────────────────────────── */

export type AqiBand = ReturnType<typeof aqiTone>;

/** US EPA band for an AQI, from the shared theme tokens so every screen agrees. */
export function aqiBand(aqi: number): AqiBand {
  return aqiTone(aqi);
}

/** Chart colour: follows the AQI spectrum (neem, haldi, kesar, sindoor, jamun, manjistha). */
export function aqiBarHue(aqi: number): Hue {
  return aqiTone(aqi).hue;
}

/** Ratio of a pollutant to its guide value -> traffic-light hue. */
export function pollutantHue(ratio: number): Hue {
  if (ratio < 0.5) return 'green';
  if (ratio < 0.75) return 'yellow';
  if (ratio < 1) return 'orange';
  return 'red';
}

/* ── Provenance ─────────────────────────────────────────────────────── */

export type ProvenanceKind = 'modelled' | 'cached' | 'offline' | 'demo';

/**
 * Chip shown beside an air reading. Demo wins over offline so that a fixture is never mistaken for
 * a real value, and offline wins over cached/modelled so a stale value is never shown as current.
 */
export function provenanceOf(
  reading: Pick<AirReading, 'state' | 'source'>,
): ProvenanceKind {
  if (reading.state === 'demo' || /illustrative|demo/i.test(reading.source))
    return 'demo';
  if (reading.state === 'offline') return 'offline';
  if (reading.state === 'stale') return 'cached';
  return 'modelled';
}

/* ── Derived scores ─────────────────────────────────────────────────── */

const clamp = (n: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, n));

/**
 * Air comfort, 0-100, derived purely from US AQI: `100 - 0.4 x AQI`, clamped.
 * AQI 0 -> 100, 50 -> 80, 100 -> 60, 150 -> 40, 250+ -> 0.
 * It describes the air, not the body: there is no sensor behind it. Returns null without an AQI.
 */
export function comfortFromAqi(aqi: number | null | undefined): number | null {
  if (aqi == null || !Number.isFinite(aqi) || aqi < 0) return null;
  return Math.round(clamp(100 - 0.4 * aqi, 0, 100));
}

export interface ComfortBand {
  hue: Hue;
  en: string;
  hi: string;
  kn: string;
}

export function comfortBand(score: number): ComfortBand {
  if (score >= 80)
    return { hue: 'green', en: 'Clear', hi: 'साफ़ हवा', kn: 'ಸ್ವಚ್ಛ ಗಾಳಿ' };
  if (score >= 60)
    return { hue: 'yellow', en: 'Fair', hi: 'ठीक-ठाक', kn: 'ಸಾಧಾರಣ' };
  if (score >= 40)
    return { hue: 'orange', en: 'Heavy', hi: 'भारी हवा', kn: 'ಭಾರವಾದ ಗಾಳಿ' };
  return { hue: 'red', en: 'Poor', hi: 'खराब हवा', kn: 'ಕೆಟ್ಟ ಗಾಳಿ' };
}

/** Score for a single mean AQI: `100 - AQI / 2`, clamped to 0-100. */
export function airScoreFromAqi(meanAqi: number): number {
  return Math.round(clamp(100 - meanAqi / 2, 0, 100));
}

/** Per-day air scores (oldest first), skipping days without a rated mean. */
export function dailyScores(days: readonly AirDaySummary[]): number[] {
  return days
    .filter((d) => d.meanAqi != null)
    .map((d) => airScoreFromAqi(d.meanAqi as number));
}

/**
 * Air score for the period: `100 - mean(daily mean AQI) / 2`, clamped. Null when no day has data.
 * `meanAqi` is the unrounded mean of the daily means, for captions.
 */
export function airScoreFromDays(
  days: readonly AirDaySummary[],
): { score: number; meanAqi: number } | null {
  const means = days
    .map((d) => d.meanAqi)
    .filter((v): v is number => v != null);
  if (!means.length) return null;
  const meanAqi = means.reduce((a, b) => a + b, 0) / means.length;
  return { score: airScoreFromAqi(meanAqi), meanAqi: Math.round(meanAqi) };
}

/* ── Highlights ─────────────────────────────────────────────────────── */

export interface PeakInfo {
  aqi: number;
  hour: number;
  /** "past" when the peak hour has already happened; "expected" when it is still modelled ahead. */
  tense: 'past' | 'expected';
}

const hourOf = (time: string) => Number(time.slice(11, 13));

/** Local calendar date of `now`, YYYY-MM-DD. */
export function localDateStr(now: Date): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/** Highest AQI hour in the day's points. Ties resolve to the earliest hour. */
export function peakOfDay(
  points: readonly AirHistoryPoint[],
  now: Date = new Date(),
): PeakInfo | null {
  let best: AirHistoryPoint | null = null;
  for (const p of points) {
    if (p.usAqi == null) continue;
    if (!best || p.usAqi > (best.usAqi as number)) best = p;
  }
  if (!best) return null;
  const date = best.time.slice(0, 10);
  const todayLocal = localDateStr(now);
  const hour = hourOf(best.time);
  const past =
    date < todayLocal || (date === todayLocal && hour <= now.getHours());
  return { aqi: best.usAqi as number, hour, tense: past ? 'past' : 'expected' };
}

/** Lowest AQI hour in the day's points. Ties resolve to the earliest hour. */
export function lowOfDay(
  points: readonly AirHistoryPoint[],
): { aqi: number; hour: number } | null {
  let best: AirHistoryPoint | null = null;
  for (const p of points) {
    if (p.usAqi == null) continue;
    if (!best || p.usAqi < (best.usAqi as number)) best = p;
  }
  return best ? { aqi: best.usAqi as number, hour: hourOf(best.time) } : null;
}

/** "AQI peaked at 91 around 12 PM." / "AQI is expected to peak at 91 around 5 PM." */
export function peakLabel(peak: PeakInfo): string {
  const when = formatHour12(peak.hour);
  return peak.tense === 'past'
    ? `AQI peaked at ${peak.aqi} around ${when}.`
    : `AQI is modelled to peak at ${peak.aqi} around ${when}.`;
}

/** Day with the lowest mean AQI; ties go to the most recent day. Null without rated days. */
export function bestDay(
  days: readonly AirDaySummary[],
): { index: number; day: AirDaySummary; weekday: string } | null {
  let index = -1;
  days.forEach((d, i) => {
    if (d.meanAqi == null) return;
    if (index < 0 || d.meanAqi <= (days[index].meanAqi as number)) index = i;
  });
  if (index < 0) return null;
  return { index, day: days[index], weekday: weekdayLong(days[index].date) };
}

/** Day with the highest recorded AQI; ties go to the most recent day. */
export function worstDay(
  days: readonly AirDaySummary[],
): { index: number; day: AirDaySummary; weekday: string } | null {
  let index = -1;
  days.forEach((d, i) => {
    if (d.maxAqi == null) return;
    if (index < 0 || d.maxAqi >= (days[index].maxAqi as number)) index = i;
  });
  if (index < 0) return null;
  return { index, day: days[index], weekday: weekdayLong(days[index].date) };
}

export interface HourBucket {
  /** Starting hour of the bucket. */
  hour: number;
  label: string;
  /** Highest AQI inside the bucket, or null if no data. */
  value: number | null;
}

/** Buckets a day's hourly points into `step`-hour groups (default 3), using each bucket's maximum. */
export function bucketHours(
  points: readonly AirHistoryPoint[],
  step = 3,
): HourBucket[] {
  const buckets: HourBucket[] = [];
  for (let start = 0; start < 24; start += step) {
    let max: number | null = null;
    for (const p of points) {
      const h = hourOf(p.time);
      if (p.usAqi != null && h >= start && h < start + step)
        max = max == null ? p.usAqi : Math.max(max, p.usAqi);
    }
    buckets.push({ hour: start, label: formatHourShort(start), value: max });
  }
  return buckets;
}

/** Plain mean of finite values; null for an empty list. */
export function mean(values: readonly number[]): number | null {
  return values.length
    ? values.reduce((a, b) => a + b, 0) / values.length
    : null;
}

/**
 * Index of the first `step`-hour bucket that lies entirely after `now`, when the points are for today.
 * Undefined when the points belong to an earlier day (everything already happened) or are empty.
 */
export function firstFutureBucket(
  points: readonly AirHistoryPoint[],
  now: Date = new Date(),
  step = 3,
): number | undefined {
  const date = points[0]?.time.slice(0, 10);
  if (!date || date !== localDateStr(now)) return undefined;
  const idx = Math.floor(now.getHours() / step) + 1;
  return idx < Math.ceil(24 / step) ? idx : undefined;
}

/** Hourly AQI values (index = local hour) from a day's points. */
export function hourlyValues(
  points: readonly AirHistoryPoint[],
): (number | null)[] {
  const out: (number | null)[] = Array.from({ length: 24 }, () => null);
  for (const p of points) {
    const h = Number(p.time.slice(11, 13));
    if (h >= 0 && h < 24) out[h] = p.usAqi;
  }
  return out;
}
