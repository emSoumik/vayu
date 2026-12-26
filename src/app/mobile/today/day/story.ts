/** What the paragraph goes on to say while the screen rests on now: a few beats, each true at this moment. Pure; every number comes from the same modelled series as the plan. */
import type { AirSeries } from '../../../lib/air/airSeries';
import { HOUR_MS, localDateKey, localHour } from '../../../lib/air/time';
import type { Vars } from '../../../i18n/translate';
import { bandIndex } from '../../theme';
import { guideLevel } from '../sections/guide';
import { minGain } from '../sections/window';
import type { DayKey } from './copy';
import {
  FIRST_HOUR,
  RANK,
  causeOf,
  phaseOf,
  type DayPlan,
  type Stretch,
} from './plan';
import type { StoryKey } from './storyCopy';
import { near, spanText, type HourLabel } from './words';

export interface StoryInput {
  plan: DayPlan | null;
  series: AirSeries | null;
  /** The station and the forecast disagree: nothing modelled may be said. */
  quiet: boolean;
  /** The number on screen. */
  aqi: number;
  /** False when a station's number leads, so it is never compared with a modelled hour. */
  modelled: boolean;
  nowMs: number;
  timeZone: string;
  say: (key: StoryKey, vars?: Vars) => string;
  d: (key: DayKey, vars?: Vars) => string;
  label: HourLabel;
}

/** Before this hour the day is too young to say how it has gone. */
const TOLD_FROM = 10;
/** Half a day is not a stretch to plan around. */
const LONGEST_BEST_H = 8;

export function story(input: StoryInput): string[] {
  const { plan, series, quiet, aqi, modelled, say, d } = input;
  const { nowMs, timeZone } = input;
  const level = guideLevel(aqi) ?? 'caution';
  const time = (h: number) => input.label(h % 24).replace(/\s/g, '\u00a0');
  // A leading station reads particles only, and the line beneath already speaks to sensitive people.
  if (quiet) return level === 'ok' ? [] : [say('whyPm')];

  const beats: string[] = [];
  const nowHour = localHour(nowMs, timeZone);
  const phase = phaseOf(nowHour);
  const points = series?.points ?? [];
  const i = points.findIndex((p) => p.t <= nowMs && nowMs < p.t + HOUR_MS);
  const own = points[i]?.aqi ?? null;
  const today = localDateKey(nowMs, timeZone);

  const morning = points.findIndex(
    (p) =>
      localDateKey(p.t, timeZone) === today &&
      localHour(p.t, timeZone) === FIRST_HOUR,
  );
  const first = points[morning]?.aqi;
  if (modelled && phase === 'day' && nowHour >= TOLD_FROM && first != null) {
    const gap = aqi - first;
    const gain = minGain(Math.max(aqi, first));
    const so = { to: Math.round(aqi), time: time(FIRST_HOUR) };
    const from = Math.round(first);
    if (gap >= gain) beats.push(say('sinceHeavier', { ...so, from }));
    else if (gap <= -gain) beats.push(say('sinceLighter', { ...so, from }));
    else {
      const seen = points
        .slice(morning, i + 1)
        .flatMap((p) => (p.aqi == null ? [] : [p.aqi]));
      if (Math.max(...seen) - Math.min(...seen) < gain)
        beats.push(say('sinceSame', { ...so, to: near(aqi) }));
    }
  }

  const before = points.find((p) => p.t === points[i]?.t - 24 * HOUR_MS)?.aqi;
  if (own != null && before != null) {
    const gap = own - before;
    const n = near(Math.abs(gap));
    beats.push(
      n >= 5 && Math.abs(gap) >= minGain(Math.max(own, before))
        ? say(gap > 0 ? 'yHeavier' : 'yLighter', { n })
        : say('ySame'),
    );
  }

  const cause = i < 0 || level === 'ok' ? null : causeOf(points, i, own);
  if (cause) beats.push(say(cause === 'ozone' ? 'whyOzone' : 'whyPm'));

  if (plan?.tomorrow) {
    const best = easiest(plan.stretches);
    if (best && best.to - best.from <= LONGEST_BEST_H)
      beats.push(
        say('tomBest', { span: spanText(best.from, best.to, input.label, d) }),
      );
    const known = plan.hours.flatMap((h) =>
      h.aqi == null ? [] : [{ hour: h.hour, aqi: h.aqi }],
    );
    const top = known.reduce((m, h) => (h.aqi > m.aqi ? h : m));
    const low = Math.min(...known.map((h) => h.aqi));
    if (top.aqi - low >= minGain(top.aqi))
      beats.push(say('tomPeak', { n: near(top.aqi), time: time(top.hour) }));
  } else if (plan && !(level === 'avoid' && plan.next.kind === 'better')) {
    // While the worst part runs, the paragraph itself names the peak.
    const top = plan.hours
      .filter((h) => h.hour > nowHour)
      .reduce<{ hour: number; aqi: number } | null>(
        (m, h) =>
          h.aqi != null && (!m || h.aqi > m.aqi)
            ? { hour: h.hour, aqi: h.aqi }
            : m,
        null,
      );
    if (modelled && top && top.aqi - aqi >= minGain(top.aqi))
      beats.push(say('peakLater', { n: near(top.aqi), time: time(top.hour) }));
  }

  beats.push(say(`body${bandIndex(aqi)}` as StoryKey));
  if (plan?.tomorrow) beats.push(say(level === 'ok' ? 'sleepOk' : 'sleepShut'));
  return beats;
}

/** The mildest part of a day that has better and worse parts. */
function easiest(stretches: readonly Stretch[]): Stretch | null {
  const light = stretches.find((s) => s.lightest);
  if (light) return light;
  const ranks = stretches.map((s) => RANK[s.level]);
  const min = Math.min(...ranks);
  if (min === Math.max(...ranks)) return null;
  return stretches
    .filter((s) => RANK[s.level] === min)
    .reduce((m, s) => (s.to - s.from > m.to - m.from ? s : m));
}
