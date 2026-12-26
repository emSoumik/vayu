/** The week as hours: one row per local day, one cell per hour, and one day told by level. Pure. */
import {
  bandForAqi,
  type AirSeries,
  type SeriesPoint,
} from '../../lib/air/airSeries';
import { localDateKey, zoneParts } from '../../lib/air/time';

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
  /** Hours above AQI 100. */
  over: number;
  /** The local hour with the lowest AQI; null when the day is too flat to name one. */
  best: number | null;
  /** Percent against the same hours of the day before, from hours already past; null without enough of them. */
  change: number | null;
}

/** Fewer shared hours than this and two days are not compared. */
const MIN_SHARED = 6;
/** Smaller than this and no hour is really the cleanest. */
const MIN_SPREAD = 5;

export function dayLevels(
  row: HourRow,
  before: HourRow | null,
  now: number,
): DayLevels {
  const runs: LevelRun[] = [];
  const time = new Map<number, number>();
  const known: { h: number; v: number }[] = [];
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
    known.push({ h, v: c.aqi });
    const was = before?.cells[h]?.aqi;
    if (was != null && c.t <= now) {
      mine += c.aqi;
      theirs += was;
      shared += 1;
    }
  });
  const values = known.map((k) => k.v);
  const low = Math.min(...values);
  return {
    runs,
    time: [...time]
      .sort((a, b) => a[0] - b[0])
      .map(([level, hours]) => ({ level, hours })),
    over: values.filter((v) => v > 100).length,
    best:
      Math.max(...values) - low >= MIN_SPREAD
        ? (known.find((k) => k.v === low)?.h ?? null)
        : null,
    change:
      shared >= MIN_SHARED && theirs > 0
        ? Math.round(((mine - theirs) / theirs) * 100)
        : null,
  };
}
