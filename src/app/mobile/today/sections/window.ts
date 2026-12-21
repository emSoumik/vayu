/** Variant A: words the cleanest upcoming 2 h window for the pull-line (the same window the chart brackets) and says whether it is worth acting on. Pure functions, no React. */
import type { Lang } from '../../../i18n/useI18n';
import type { SeriesView } from '../../../lib/air/airSeries';
import { formatInZone, localDateKey, localHour } from '../../../lib/air/time';

/** AQI a window must beat its comparison by to count as clear: 8 points, or 15% when the air is dirtier. Less than that is noise in modelled hourly data. */
export const minGain = (aqi: number) => Math.max(8, Math.round(aqi * 0.15));

export type OutlookView = Pick<
  SeriesView,
  'points' | 'nowIndex' | 'timeZone' | 'bestWindow'
>;

export type Outlook =
  | { kind: 'none' }
  | {
      kind: 'window';
      /** 'now': the window has already begun. */
      when: 'now' | 'today' | 'tomorrow';
      from: number;
      to: number;
      /** Whether it is worth planning around. 'flat': it barely beats a typical upcoming hour. 'nearNow': it does, but the air right now is almost as good. The caption says so. */
      worth: 'clear' | 'flat' | 'nearNow';
    };

const NONE: Outlook = { kind: 'none' };

/**
 * view.bestWindow, dressed for words: when it falls (place zone) and whether it stands out.
 * It is clear when it beats the typical upcoming hour by minGain and, unless it has already begun, beats the AQI right now by minGain too.
 */
export function pickOutlook(view: OutlookView): Outlook {
  const { points, nowIndex, timeZone, bestWindow: bw } = view;
  const now = points[nowIndex];
  if (!bw || !now) return NONE;

  const ahead = points
    .slice(nowIndex)
    .flatMap((p) => (p.aqi == null ? [] : [p.aqi]));
  const typical = ahead.length
    ? ahead.reduce((sum, v) => sum + v, 0) / ahead.length
    : bw.meanAqi;
  const startsNow = bw.from <= now.t;
  const worth =
    typical - bw.meanAqi < minGain(typical)
      ? 'flat'
      : !startsNow && now.aqi != null && now.aqi - bw.meanAqi < minGain(now.aqi)
        ? 'nearNow'
        : 'clear';
  const when = startsNow
    ? 'now'
    : localDateKey(bw.from, timeZone) === localDateKey(now.t, timeZone)
      ? 'today'
      : 'tomorrow';
  return { kind: 'window', when, from: bw.from, to: bw.to, worth };
}

/**
 * Hour labels for a window, in the place's zone. English reads "7" to "9 pm" (the shared period is said once);
 * Hindi and Kannada use the 24 h clock, like the hour arc, because their ICU data would mix scripts.
 */
export function windowTimes(
  from: number,
  to: number,
  timeZone: string,
  lang: Lang,
): { a: string; b: string } {
  if (lang !== 'en') {
    const hh = (t: number) =>
      String(localHour(t, timeZone)).padStart(2, '0') + ':00';
    return { a: hh(from), b: hh(to) };
  }
  const fmt = (t: number) =>
    formatInZone(t, timeZone, { hour: 'numeric' }, 'en')
      .replace(/\s+/g, ' ')
      .trim();
  const a = fmt(from);
  const b = fmt(to);
  return a.slice(-2).toLowerCase() === b.slice(-2).toLowerCase()
    ? { a: a.slice(0, -3), b }
    : { a, b };
}

/** SeriesView.trend to the existing i18n keys. 'unknown' has none: the caption is simply left out. */
export const TREND_KEY = {
  improving: 'trendImproving',
  worsening: 'trendWorsening',
  steady: 'trendSteady',
} as const;
