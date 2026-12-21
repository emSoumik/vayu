/** Time and text formatting for the chart. Every time goes through an epoch + the place's IANA zone, never the device zone. */
import {
  HOUR_MS,
  constantZoneOffsetMs,
  formatInZone,
  localDateKey,
  zoneParts,
} from '../../../lib/air/time';
import type { Lang, StringKey } from '../../../i18n/useI18n';
import { localeFor } from '../../../i18n/catalog';
import type { PollutantId, SeriesView } from '../../../lib/air/airSeries';

export const BAND_KEYS: StringKey[] = [
  'aqiGood',
  'aqiModerate',
  'aqiSensitive',
  'aqiUnhealthy',
  'aqiVeryUnhealthy',
  'aqiHazardous',
];

export function isTodayInLayout(
  t: number,
  bounds: { todayStart: number | null; todayEnd: number | null },
  view: SeriesView,
): boolean {
  if (bounds.todayStart != null && bounds.todayEnd != null) {
    return t >= bounds.todayStart && t < bounds.todayEnd;
  }
  return (
    localDateKey(t, view.timeZone) ===
    localDateKey(view.points[view.nowIndex]?.t ?? t, view.timeZone)
  );
}

/** Hindi and Kannada ICU data keep Latin am/pm, which mixes scripts: they get a 24-hour clock (same rule as COLORS/helpers.hourLabel). */
export const uses24h = (lang: Lang) => lang !== 'en';

/** "10 pm" in English, "22:00" in Hindi and Kannada. `h23` (not hour12:false) so midnight is 00:00, never 24:00. */
export function hourText(t: number, timeZone: string, lang: Lang): string {
  const text = uses24h(lang)
    ? formatInZone(
        t,
        timeZone,
        { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' },
        lang,
      )
    : formatInZone(t, timeZone, { hour: 'numeric', hour12: true }, lang);
  return noBreak(text);
}

/** Non-breaking spaces so "3 pm" never wraps between the number and the am/pm. */
export const noBreak = (text: string) => text.replace(/\s+/g, '\u00A0');

export const weekdayShort = (t: number, timeZone: string, lang: Lang) =>
  formatInZone(t, timeZone, { weekday: 'short' }, lang);

const rangeFormatters = new Map<string, Intl.DateTimeFormat>();

/** "7–9 pm" (English), "19:00–21:00" (hi, kn). `to` is exclusive: a window that ends at 9 pm covers the 7 and 8 o'clock hours. A window over midnight is "10 pm–12 am", never with dates. */
export function rangeText(
  from: number,
  to: number,
  timeZone: string,
  lang: Lang,
): string {
  if (
    uses24h(lang) ||
    localDateKey(from, timeZone) !== localDateKey(to, timeZone)
  )
    return `${hourText(from, timeZone, lang)}–${hourText(to, timeZone, lang)}`;
  const key = `${lang}|${timeZone}`;
  let f = rangeFormatters.get(key);
  if (!f) {
    try {
      f = new Intl.DateTimeFormat(localeFor(lang), {
        timeZone,
        hour: 'numeric',
        hour12: true,
      });
      rangeFormatters.set(key, f);
    } catch {
      f = undefined;
    }
  }
  if (f && typeof f.formatRange === 'function') {
    try {
      return noBreak(f.formatRange(from, to).replace(/\s*–\s*/, '–'));
    } catch {
      /* fall through */
    }
  }
  return `${hourText(from, timeZone, lang)}–${hourText(to, timeZone, lang)}`;
}

export interface Tick {
  idx: number;
  t: number;
  label: string;
}

const pad2 = (n: number) => (n < 10 ? '0' + n : String(n));

function shiftedDateKey(shiftedMs: number): string {
  const d = new Date(shiftedMs);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

/** 12 am, 6 am, 12 pm, 6 pm on the place's clock: the points that start exactly on one of those hours. */
export function dayTicks(
  points: { t: number }[],
  timeZone: string,
  lang: Lang,
  hours: readonly number[] = [0, 6, 12, 18],
): Tick[] {
  if (!points.length) return [];
  const fixedOffset = constantZoneOffsetMs(
    points[0].t,
    points[points.length - 1].t,
    timeZone,
  );
  const out: Tick[] = [];
  for (let idx = 0; idx < points.length; idx += 1) {
    const t = points[idx].t;
    let hour: number;
    let minute: number;
    if (fixedOffset != null) {
      const d = new Date(t + fixedOffset);
      hour = d.getUTCHours();
      minute = d.getUTCMinutes();
    } else {
      const z = zoneParts(t, timeZone);
      hour = z.hour;
      minute = z.minute;
    }
    if (minute === 0 && hours.includes(hour))
      out.push({ idx, t, label: hourText(t, timeZone, lang) });
  }
  return out;
}

export interface DayColumn {
  /** Index of the first point of this local day. */
  start: number;
  /** Index of the last point of this local day. */
  end: number;
  key: string;
  /** Epoch of the first point. */
  t: number;
}

/** Consecutive points that share a local calendar date. A new column starts at each local midnight. */
export function dayColumns(
  points: { t: number }[],
  timeZone: string,
): DayColumn[] {
  if (!points.length) return [];
  const fixedOffset = constantZoneOffsetMs(
    points[0].t,
    points[points.length - 1].t,
    timeZone,
  );
  const out: DayColumn[] = [];
  for (let idx = 0; idx < points.length; idx += 1) {
    const t = points[idx].t;
    const key =
      fixedOffset != null
        ? shiftedDateKey(t + fixedOffset)
        : localDateKey(t, timeZone);
    const last = out[out.length - 1];
    if (last && last.key === key) last.end = idx;
    else out.push({ start: idx, end: idx, key, t });
  }
  return out;
}

export const HOUR = HOUR_MS;

/** 2.5 under ten, whole numbers above. */
export const ratioText = (r: number) =>
  r < 10 ? String(Math.round(r * 10) / 10) : String(Math.round(r));

export const POLLUTANT_LABEL: Record<PollutantId, string> = {
  pm25: 'PM2.5',
  pm10: 'PM10',
  no2: 'NO₂',
  o3: 'O₃',
};
export const POLLUTANT_ORDER: PollutantId[] = ['pm25', 'pm10', 'no2', 'o3'];

export const weekdayLong = (t: number, timeZone: string, lang: Lang) =>
  formatInZone(t, timeZone, { weekday: 'long' }, lang);
