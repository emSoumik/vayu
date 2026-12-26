/** The week as hours: one row per local day, one cell per hour, and one day told by level. Pure. */
import {
  bandForAqi,
  type AirSeries,
  type SeriesPoint,
} from '../../lib/air/airSeries';
import { HOUR_MS, localDateKey, zoneParts } from '../../lib/air/time';

export interface HourRow {
  key: string;
  /** An epoch inside the day, for its name. */
  t: number;
  /** By local hour; null where there is no reading. */
  cells: (SeriesPoint | null)[];
}

/** The last seven local days, oldest first, today last (with its hours still to come). */
export function hourRows(series: AirSeries, now: number): HourRow[] {
  const tz = series.timeZone;
  const today = localDateKey(now, tz);
  const rows = new Map<string, HourRow>();
  for (const p of series.points) {
    const key = localDateKey(p.t, tz);
    if (key > today) break;
    let row = rows.get(key);
    if (!row) {
      row = { key, t: p.t, cells: new Array(24).fill(null) };
      rows.set(key, row);
    }
    if (p.aqi != null) row.cells[zoneParts(p.t, tz).hour] = p;
  }
  return [...rows.values()].slice(-7);
}

export interface LevelRun {
  /** Local hours, `to` exclusive. */
  from: number;
  to: number;
  level: number;
}

export interface DayLevels {
  runs: LevelRun[];
  /** Hours at each level met that day, mildest first. */
  time: { level: number; hours: number }[];
  /** Over the hours already past; null when there are none. */
  average: number | null;
  /** Hours above AQI 100. */
  over: number;
  /** The local hour with the highest AQI. */
  peak: number | null;
  /** Percent against the same hours of the day before, from hours already past; null without enough of them. */
  change: number | null;
}

/** Fewer shared hours than this and two days are not compared. */
const MIN_SHARED = 6;

export function dayLevels(
  row: HourRow,
  before: HourRow | null,
  now: number,
): DayLevels {
  const runs: LevelRun[] = [];
  const time = new Map<number, number>();
  let peak: { h: number; v: number } | null = null;
  let sum = 0;
  let past = 0;
  let over = 0;
  let mine = 0;
  let theirs = 0;
  let shared = 0;
  row.cells.forEach((c, h) => {
    if (c?.aqi == null) return;
    const level = bandForAqi(c.aqi);
    const last = runs[runs.length - 1];
    if (last && last.to === h && last.level === level) last.to = h + 1;
    else runs.push({ from: h, to: h + 1, level });
    time.set(level, (time.get(level) ?? 0) + 1);
    if (c.aqi > 100) over += 1;
    if (!peak || c.aqi > peak.v) peak = { h, v: c.aqi };
    if (c.t <= now) {
      sum += c.aqi;
      past += 1;
    }
    const was = before?.cells[h]?.aqi;
    if (was != null && c.t <= now) {
      mine += c.aqi;
      theirs += was;
      shared += 1;
    }
  });
  return {
    runs,
    time: [...time]
      .sort((a, b) => a[0] - b[0])
      .map(([level, hours]) => ({ level, hours })),
    average: past ? Math.round(sum / past) : null,
    over,
    peak: (peak as { h: number } | null)?.h ?? null,
    change:
      shared >= MIN_SHARED && theirs > 0
        ? Math.round(((mine - theirs) / theirs) * 100)
        : null,
  };
}

/** The week's average, its hours above AQI 100 and the time at each level, from hours already past. */
export function weekLevels(
  rows: readonly HourRow[],
  now: number,
): { average: number; over: number; time: DayLevels['time'] } | null {
  const xs = rows.flatMap((r) =>
    r.cells.flatMap((c) => (c?.aqi != null && c.t <= now ? [c.aqi] : [])),
  );
  if (!xs.length) return null;
  const time = new Map<number, number>();
  xs.forEach((v) =>
    time.set(bandForAqi(v), (time.get(bandForAqi(v)) ?? 0) + 1),
  );
  return {
    average: Math.round(xs.reduce((a, b) => a + b, 0) / xs.length),
    over: xs.filter((v) => v > 100).length,
    time: [...time]
      .sort((a, b) => a[0] - b[0])
      .map(([level, hours]) => ({ level, hours })),
  };
}

/** An hour needs this many days behind it before it says anything about the week. */
const MIN_DAYS = 4;
/** Smaller than this and the hours are really the same. */
const MIN_GAP = 10;

/** The two hours that are usually cleanest and the two that are usually heaviest, from hours already past; null when no hour stands out. */
export function hourPattern(
  rows: readonly HourRow[],
  now: number,
): { best: number; worst: number } | null {
  const means = Array.from({ length: 24 }, (_, h) => {
    const xs = rows.flatMap((r) => {
      const c = r.cells[h];
      return c && c.aqi != null && c.t + HOUR_MS <= now ? [c.aqi] : [];
    });
    return xs.length >= MIN_DAYS
      ? xs.reduce((a, b) => a + b, 0) / xs.length
      : null;
  });
  let best: { h: number; v: number } | null = null;
  let worst: { h: number; v: number } | null = null;
  for (let h = 0; h < 23; h += 1) {
    const a = means[h];
    const b = means[h + 1];
    if (a == null || b == null) continue;
    const v = (a + b) / 2;
    if (!best || v < best.v) best = { h, v };
    if (!worst || v > worst.v) worst = { h, v };
  }
  return best && worst && worst.v - best.v >= MIN_GAP
    ? { best: best.h, worst: worst.h }
    : null;
}
