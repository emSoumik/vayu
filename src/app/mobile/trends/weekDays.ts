/** The week as days: the hours of each, and the range they ran through. Pure. */
import type { AirSeries, SeriesPoint } from '../../lib/air/airSeries';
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

/** An hour's AQI and when it was. */
export interface Mark {
  t: number;
  aqi: number;
}

export interface DayRange {
  key: string;
  t: number;
  /** Over the whole day, its forecast hours included. */
  low: Mark;
  high: Mark;
  /** The part already past; null just after midnight. */
  past: { low: number; high: number; average: number } | null;
  /** True when hours are still to come. */
  open: boolean;
}

export function dayRange(row: HourRow, now: number): DayRange | null {
  const all: Mark[] = row.cells.flatMap((c) =>
    c?.aqi != null ? [{ t: c.t, aqi: c.aqi }] : [],
  );
  if (!all.length) return null;
  const past = all.filter((c) => c.t <= now).map((c) => c.aqi);
  return {
    key: row.key,
    t: row.t,
    low: all.reduce((m, c) => (c.aqi < m.aqi ? c : m)),
    high: all.reduce((m, c) => (c.aqi > m.aqi ? c : m)),
    past: past.length
      ? {
          low: Math.min(...past),
          high: Math.max(...past),
          average: Math.round(past.reduce((a, b) => a + b, 0) / past.length),
        }
      : null,
    open: past.length < all.length,
  };
}

/** Closer than this and the days were really the same. */
const MIN_GAP = 5;

/** The cleanest and the heaviest finished day by average; null when no day stands out. */
export function weekEnds(
  days: readonly DayRange[],
): { best: DayRange; worst: DayRange } | null {
  const done = days.filter((d) => !d.open && d.past);
  if (done.length < 2) return null;
  const avg = (d: DayRange) => d.past?.average ?? 0;
  const best = done.reduce((m, d) => (avg(d) < avg(m) ? d : m));
  const worst = done.reduce((m, d) => (avg(d) > avg(m) ? d : m));
  return avg(worst) - avg(best) >= MIN_GAP ? { best, worst } : null;
}

/** Soft AQI colours that run into each other, so a pill shows every value between its ends. */
const RAMP: readonly (readonly [number, readonly [number, number, number]])[] =
  [
    [35, [104, 207, 151]],
    [60, [237, 217, 107]],
    [100, [243, 194, 98]],
    [125, [244, 172, 96]],
    [160, [235, 114, 104]],
    [205, [184, 104, 186]],
    [260, [150, 87, 178]],
    [340, [132, 62, 86]],
  ];

export function airColour(aqi: number): string {
  const i = RAMP.findIndex(([v]) => aqi <= v);
  if (i === 0) return `rgb(${RAMP[0][1].join(',')})`;
  if (i < 0) return `rgb(${RAMP[RAMP.length - 1][1].join(',')})`;
  const [a, from] = RAMP[i - 1];
  const [b, to] = RAMP[i];
  const k = (aqi - a) / (b - a);
  return `rgb(${from.map((c, j) => Math.round(c + (to[j] - c) * k)).join(',')})`;
}

/** Top to bottom, from the high to the low. */
export const rangeFill = (high: number, low: number): string =>
  `linear-gradient(${[0, 0.25, 0.5, 0.75, 1]
    .map((k) => `${airColour(high + (low - high) * k)} ${k * 100}%`)
    .join(', ')})`;
