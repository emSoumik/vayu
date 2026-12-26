/**
 * The shape of the day: hours cut into stretches of the same advice, and the facts the paragraph, the hour bars and the useful line are worded from.
 * Pure. Every number comes from one modelled US AQI series, so the words, the bars and "Cleanest" never disagree. A missing hour stays missing.
 */
import type { AirSeries } from '../../../lib/air/airSeries';
import { usAqiFromPm } from '../../../lib/air/cpcb';
import { localDateKey, localHour, shiftDateKey } from '../../../lib/air/time';
import { guideLevel, type GuideLevel } from '../sections/guide';
import { minGain } from '../sections/window';

/** The bars cover the waking day: 6 am to midnight. */
export const FIRST_HOUR = 6;
export const END_HOUR = 24;
/** From here on the day is told as a recap, and the bars turn to tomorrow. */
export const NIGHT_FROM = 21;
/** Fewer known hours than this and there is no day to draw. */
const MIN_HOURS = 12;
/** Ozone averaged over eight hours, as US AQI reads it: from about here (µg/m³) it passes AQI 100. */
const OZONE_HIGH = 140;
/** How far the AQI must sit above what the particles alone explain before ozone is named. */
const OZONE_LIFT = 10;
/** The line under the bars looks this far ahead. */
const LOOK_AHEAD_H = 12;

export type Cause = 'pm' | 'ozone' | null;

export interface DayHour {
  t: number;
  /** Local hour, 0 to 23. */
  hour: number;
  aqi: number | null;
  cause: Cause;
}

export interface Stretch {
  /** Local hours; `to` is exclusive and can be 24. */
  from: number;
  to: number;
  level: GuideLevel;
  /** The easiest part of a day that keeps one level throughout. */
  lightest: boolean;
  /** Highest AQI in the stretch. */
  peak: number;
  cause: Cause;
  /** Follows a worse stretch. */
  eases: boolean;
}

export type Phase = 'early' | 'day' | 'night';

export type Next =
  | { kind: 'worse' | 'better'; hour: number; peakHour: number; peak: number }
  | { kind: 'light'; from: number; to: number; now: boolean }
  | { kind: 'steady' };

export interface DayPlan {
  phase: Phase;
  /** The day drawn: 18 hours, today or tomorrow. */
  hours: DayHour[];
  tomorrow: boolean;
  stretches: Stretch[];
  /** Index of the stretch that holds the current hour; 0 when the day drawn has not begun. */
  current: number;
  next: Next;
  recap: {
    peak: number;
    peakHour: number;
    eased: boolean;
    flat: boolean;
  } | null;
  outlook: {
    kind: 'steady' | 'heavier' | 'lighter' | 'same';
    aqi: number;
  } | null;
  change:
    | { kind: 'worse' | 'better' | 'lightest'; at: number }
    | { kind: 'steady' }
    | null;
}

const RANK: Record<GuideLevel, number> = { ok: 0, caution: 1, avoid: 2 };
const nums = (hs: readonly DayHour[]) =>
  hs.flatMap((h) => (h.aqi == null ? [] : [h.aqi]));
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const spread = (xs: number[]) => Math.max(...xs) - Math.min(...xs);
/** A swing smaller than this is noise in modelled hourly data. */
const swings = (xs: number[]) =>
  xs.length > 1 && spread(xs) >= Math.max(15, minGain(Math.max(...xs)));

/**
 * What carries an hour's number. US AQI reads particles as a 24-hour average and ozone as an 8-hour one, so ozone
 * is named only when the particles fall clearly short of the number and its own average is high.
 */
function causeOf(
  points: AirSeries['points'],
  i: number,
  aqi: number | null,
): Cause {
  if (aqi == null) return null;
  const avg = (id: 'pm25' | 'pm10' | 'o3', span: number) => {
    const xs = points
      .slice(Math.max(0, i - span + 1), i + 1)
      .flatMap((p) => (p[id] == null ? [] : [p[id] as number]));
    return xs.length >= span / 2 ? mean(xs) : null;
  };
  const pm = usAqiFromPm(avg('pm25', 24), avg('pm10', 24));
  if (pm == null) return null;
  const o3 = avg('o3', 8);
  if (aqi - pm >= OZONE_LIFT)
    return o3 != null && o3 >= OZONE_HIGH ? 'ozone' : null;
  return 'pm';
}

interface Run {
  from: number;
  to: number;
  level: GuideLevel;
}

/** Runs of one level over a list of hours (indexes, `to` exclusive). A lull of a single hour between worse hours is not a break worth planning around. */
function runsOf(hours: readonly DayHour[]): Run[] {
  const levels: (GuideLevel | null)[] = hours.map((h) => guideLevel(h.aqi));
  for (let i = 1; i < levels.length; i += 1) levels[i] ??= levels[i - 1];
  for (let i = levels.length - 2; i >= 0; i -= 1) levels[i] ??= levels[i + 1];
  for (let i = 1; i < levels.length - 1; i += 1) {
    const [a, b, c] = [levels[i - 1], levels[i], levels[i + 1]];
    if (a && b && c && RANK[b] < RANK[a] && RANK[b] < RANK[c])
      levels[i] = RANK[a] < RANK[c] ? a : c;
  }
  const runs: Run[] = [];
  levels.forEach((level, i) => {
    if (!level) return;
    const last = runs[runs.length - 1];
    if (last && last.level === level && last.to === i) last.to = i + 1;
    else runs.push({ from: i, to: i + 1, level });
  });
  return runs;
}

/** The easiest run of hours in a day that keeps one level, when it is clearly easier than the rest and is not most of the day. */
function lightestIn(
  hours: readonly DayHour[],
): { from: number; to: number } | null {
  const xs = nums(hours);
  if (xs.length < 4 || !swings(xs)) return null;
  const min = Math.min(...xs);
  const limit = min + spread(xs) * 0.25;
  const fits = (i: number) => {
    const v = hours[i]?.aqi;
    return v != null && v <= limit;
  };
  let from = hours.findIndex((h) => h.aqi === min);
  let to = from + 1;
  while (fits(from - 1)) from -= 1;
  while (fits(to)) to += 1;
  return to - from >= 2 && to - from <= hours.length * 0.6
    ? { from, to }
    : null;
}

function stretchesOf(
  all: readonly DayHour[],
  runs: readonly Run[],
  start: number,
  end: number,
  from: number,
): Stretch[] {
  const cut = runs
    .map((r) => ({
      ...r,
      from: Math.max(r.from, start),
      to: Math.min(r.to, end),
      lightest: false,
    }))
    .filter((r) => r.to > r.from);
  if (cut.length === 1) {
    const only = cut[0];
    const light = lightestIn(all.slice(from, end));
    if (light) {
      const a = from + light.from;
      const b = from + light.to;
      cut.splice(
        0,
        1,
        ...[
          { ...only, to: a },
          { ...only, from: a, to: b, lightest: true },
          { ...only, from: b },
        ].filter((r) => r.to > r.from),
      );
    }
  }
  return cut.map((r, i) => {
    const hs = all.slice(r.from, r.to);
    const heavy = hs.filter((h) => guideLevel(h.aqi) === r.level);
    const votes = (heavy.length ? heavy : hs).map((h) => h.cause);
    const cause = (['ozone', 'pm'] as const).find(
      (c) => votes.filter((v) => v === c).length > votes.length / 2,
    );
    const before = cut[i - 1];
    return {
      from: all[r.from].hour,
      to: all[r.to - 1].hour + 1,
      level: r.level,
      lightest: r.lightest,
      peak: Math.max(...nums(hs), 0),
      cause: cause ?? null,
      eases: !!before && RANK[before.level] > RANK[r.level],
    };
  });
}

export function phaseOf(hour: number): Phase {
  return hour < FIRST_HOUR ? 'early' : hour >= NIGHT_FROM ? 'night' : 'day';
}

export function dayPlan({
  series,
  nowMs,
  timeZone,
  nowAqi,
}: {
  series: AirSeries | null;
  nowMs: number;
  timeZone: string;
  /** The model's live number for this hour, when it is the one on screen. Null keeps the series' own hour. */
  nowAqi: number | null;
}): DayPlan | null {
  if (!series) return null;
  const today = localDateKey(nowMs, timeZone);
  const next = shiftDateKey(today, 1);
  const nowHour = localHour(nowMs, timeZone);
  const hours: DayHour[] = [];
  let split = 0;
  series.points.forEach((p, i) => {
    const key = localDateKey(p.t, timeZone);
    if (key !== today && key !== next) return;
    const isNow = key === today && localHour(p.t, timeZone) === nowHour;
    const aqi = isNow && nowAqi != null ? Math.round(nowAqi) : p.aqi;
    if (key === today) split = hours.length + 1;
    hours.push({
      t: p.t,
      hour: localHour(p.t, timeZone),
      aqi,
      cause: causeOf(series.points, i, aqi),
    });
  });
  const todayHours = hours.slice(0, split);
  const nowAt = todayHours.findIndex((h) => h.hour === nowHour);
  if (nowAt < 0) return null;
  const startOf = (list: readonly DayHour[], base: number) => {
    const i = list.findIndex((h) => h.hour >= FIRST_HOUR);
    return i < 0 ? -1 : base + i;
  };
  const runs = runsOf(hours);
  if (!runs.length) return null;

  const start = startOf(todayHours, 0);
  const start2 = startOf(hours.slice(split), split);
  const enough = (a: number, b: number) =>
    a >= 0 && nums(hours.slice(a, b)).length >= MIN_HOURS;
  const phase = phaseOf(nowHour);
  const tomorrow = phase === 'night' && enough(start2, hours.length);
  const [a, b] = tomorrow ? [start2, hours.length] : [start, split];
  if (!enough(a, b)) return null;

  const from = tomorrow ? a : Math.max(a, nowAt);
  const stretches = stretchesOf(hours, runs, a, b, from);
  const current = tomorrow
    ? 0
    : Math.max(
        0,
        stretches.findIndex((s) => nowHour >= s.from && nowHour < s.to),
      );

  return {
    phase,
    hours: hours.slice(a, b),
    tomorrow,
    stretches,
    current,
    next: nextOf(hours, runs, nowAt, split),
    recap: tomorrow ? recapOf(todayHours, nowAt) : null,
    outlook: tomorrow ? outlookOf(todayHours, nums(hours.slice(a, b))) : null,
    change: changeOf(hours, runs, nowAt),
  };
}

function nextOf(
  hours: readonly DayHour[],
  runs: readonly Run[],
  nowAt: number,
  end: number,
): Next {
  const i = runs.findIndex((r) => nowAt >= r.from && nowAt < r.to);
  const cur = runs[i];
  const after = runs[i + 1];
  if (cur && after && after.from < end) {
    const worse = RANK[after.level] > RANK[cur.level];
    // For "better" the whole day so far counts, so a peak that has passed is never announced again.
    const [a, b] = worse ? [after.from, Math.min(after.to, end)] : [0, end];
    const top = hours
      .slice(a, b)
      .reduce((m, h) => ((h.aqi ?? 0) > (m.aqi ?? 0) ? h : m));
    return {
      kind: worse ? 'worse' : 'better',
      hour: hours[after.from].hour,
      peakHour: top.hour,
      peak: top.aqi ?? 0,
    };
  }
  const light = lightestIn(hours.slice(nowAt, end));
  if (light)
    return {
      kind: 'light',
      from: hours[nowAt + light.from].hour,
      to: hours[nowAt + light.to - 1].hour + 1,
      now: light.from === 0,
    };
  return { kind: 'steady' };
}

function recapOf(today: readonly DayHour[], nowAt: number): DayPlan['recap'] {
  const past = today.slice(0, nowAt + 1).filter((h) => h.hour >= FIRST_HOUR);
  const xs = nums(past);
  if (xs.length < 6) return null;
  const top = past.reduce((m, h) => ((h.aqi ?? 0) > (m.aqi ?? 0) ? h : m));
  const peak = top.aqi ?? 0;
  const now = today[nowAt].aqi;
  return {
    peak,
    peakHour: top.hour,
    eased: now != null && peak - now >= minGain(peak),
    flat: !swings(xs),
  };
}

function outlookOf(
  today: readonly DayHour[],
  ahead: number[],
): DayPlan['outlook'] {
  const waking = nums(today.filter((h) => h.hour >= FIRST_HOUR));
  if (!ahead.length || !waking.length) return null;
  const avg = Math.round(mean(ahead));
  const top = Math.max(...ahead);
  const gap = avg - mean(waking);
  const gain = minGain(mean(waking));
  if (gap >= gain) return { kind: 'heavier', aqi: avg };
  if (gap <= -gain) return { kind: 'lighter', aqi: avg };
  if (top - Math.max(...waking) >= minGain(Math.max(...waking)))
    return { kind: 'heavier', aqi: top };
  return { kind: swings(ahead) ? 'same' : 'steady', aqi: avg };
}

function changeOf(
  hours: readonly DayHour[],
  runs: readonly Run[],
  nowAt: number,
): DayPlan['change'] {
  const i = runs.findIndex((r) => nowAt >= r.from && nowAt < r.to);
  const cur = runs[i];
  const after = runs[i + 1];
  if (!cur) return null;
  if (after && after.from - nowAt <= LOOK_AHEAD_H)
    return {
      kind: RANK[after.level] > RANK[cur.level] ? 'worse' : 'better',
      at: hours[after.from].t,
    };
  const ahead = hours.slice(nowAt, nowAt + LOOK_AHEAD_H);
  if (ahead.length < LOOK_AHEAD_H) return null;
  if (!swings(nums(ahead))) return { kind: 'steady' };
  const light = lightestIn(ahead);
  return light && light.from > 0
    ? { kind: 'lightest', at: ahead[light.from].t }
    : null;
}

/** Bar height, 0 to 1, over the day's own range. A nearly flat day is given a wider range, so a few points never look like a peak. */
export function barScale(hours: readonly DayHour[], minSpan = 60) {
  const xs = nums(hours);
  if (!xs.length) return () => 0;
  let lo = Math.min(...xs);
  let hi = Math.max(...xs);
  if (hi - lo < minSpan) {
    lo = Math.max(0, (hi + lo - minSpan) / 2);
    hi = lo + minSpan;
  }
  return (aqi: number) => Math.min(1, Math.max(0, (aqi - lo) / (hi - lo)));
}

/** One continuous colour for an AQI, soft enough for a bar: green, yellow, orange, coral, purple, maroon, meeting at the band edges. */
const RAMP: readonly [number, readonly [number, number, number]][] = [
  [20, [142, 222, 172]],
  [45, [176, 226, 164]],
  [65, [244, 226, 138]],
  [100, [255, 214, 140]],
  [130, [255, 205, 140]],
  [150, [253, 178, 104]],
  [168, [246, 140, 104]],
  [192, [236, 110, 102]],
  [250, [178, 104, 196]],
  [310, [150, 70, 118]],
  [400, [122, 46, 69]],
];

export function hourColour(aqi: number): [number, number, number] {
  let i = 0;
  while (i < RAMP.length - 2 && aqi > RAMP[i + 1][0]) i += 1;
  const [x, p] = RAMP[i];
  const [y, q] = RAMP[i + 1];
  const t = Math.min(1, Math.max(0, (aqi - x) / (y - x)));
  return [0, 1, 2].map((k) => Math.round(p[k] + (q[k] - p[k]) * t)) as [
    number,
    number,
    number,
  ];
}

/** The start of the day and each hour the advice changes, leaving out any that would touch its neighbour. */
export function tickHours(plan: DayPlan): number[] {
  const out = [FIRST_HOUR];
  for (const s of plan.stretches.slice(1))
    if (s.from - out[out.length - 1] >= 3) out.push(s.from);
  if (out.length === 1) out.push(12, 18);
  return out;
}
