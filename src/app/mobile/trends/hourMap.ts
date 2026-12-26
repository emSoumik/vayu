/** The week as hours: one row per local day, one cell per hour, and what the days have in common. Pure. */
import type { AirSeries, SeriesPoint } from '../../lib/air/airSeries';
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
