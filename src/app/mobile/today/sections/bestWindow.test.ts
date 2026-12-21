import { describe, expect, it } from 'vitest';
import {
  buildSeriesView,
  type AirSeries,
  type AirSeriesState,
  type SeriesPoint,
} from '../../../lib/air/airSeries';
import {
  HOUR_MS,
  localDateKey,
  shiftDateKey,
  startOfLocalDay,
} from '../../../lib/air/time';
import { airOutAt, bestTimeOf } from './bestWindow';

const TZ = 'Asia/Kolkata';
const NOW = new Date('2026-11-18T14:20:00+05:30');
const todayKey = localDateKey(NOW.getTime(), TZ);
/** Epoch of an hour of the day, `dayOffset` days from today, in the place's zone (India has no DST, so plain addition is exact). */
const at = (dayOffset: number, hour: number) =>
  (startOfLocalDay(shiftDateKey(todayKey, dayOffset), TZ) as number) +
  hour * HOUR_MS;

function series(aqiAt: (t: number) => number | null): AirSeries {
  const points: SeriesPoint[] = [];
  for (let t = at(-5, 0); t < at(2, 0); t += HOUR_MS)
    points.push({
      t,
      aqi: aqiAt(t),
      pm25: null,
      pm10: null,
      no2: null,
      o3: null,
      kind: 'forecast',
      driver: null,
    });
  return { points, timeZone: TZ, fetchedAt: NOW.toISOString(), source: 'live' };
}
const available = (s: AirSeries): AirSeriesState => ({
  status: 'available',
  series: s,
});

/** 60 all round, a clean pair of hours at 16:00-17:00 today, and an even cleaner pair at 06:00-07:00 tomorrow. */
const shaped = series((t) =>
  t === at(0, 16) || t === at(0, 17)
    ? 40
    : t === at(1, 6) || t === at(1, 7)
      ? 20
      : 60,
);

describe('bestTimeOf', () => {
  it('passes loading and error straight through', () => {
    expect(bestTimeOf({ status: 'loading' }, null, NOW)).toEqual({
      kind: 'loading',
    });
    expect(bestTimeOf({ status: 'error', message: 'x' }, null, NOW)).toEqual({
      kind: 'error',
    });
  });

  it('finds the cleanest two hours still ahead today', () => {
    const view = buildSeriesView(shaped, 'day', NOW);
    expect(bestTimeOf(available(shaped), view, NOW)).toMatchObject({
      kind: 'window',
      from: at(0, 16),
      to: at(0, 18),
      meanAqi: 40,
      fromNow: false,
      timeZone: TZ,
    });
  });

  it('stays on today when the chart is on its 3-day range, where the cleanest window is tomorrow', () => {
    const view3d = buildSeriesView(shaped, '3d', NOW);
    expect(view3d.bestWindow?.from).toBe(at(1, 6)); // the premise: the chart view looks tomorrow
    expect(bestTimeOf(available(shaped), view3d, NOW)).toMatchObject({
      kind: 'window',
      from: at(0, 16),
      to: at(0, 18),
      meanAqi: 40,
    });
  });

  it('works without a view at all (derives its own day view from the series)', () => {
    expect(bestTimeOf(available(shaped), null, NOW)).toMatchObject({
      kind: 'window',
      from: at(0, 16),
    });
  });

  it('marks a window that starts in the current hour as "now"', () => {
    const now = new Date('2026-11-18T16:20:00+05:30');
    const best = bestTimeOf(
      available(shaped),
      buildSeriesView(shaped, 'day', now),
      now,
    );
    expect(best).toMatchObject({
      kind: 'window',
      from: at(0, 16),
      fromNow: true,
    });
    expect(airOutAt(best)).toBeNull(); // already in it: nothing to wait for
  });

  it('is "none" when no pair of hours is left with data', () => {
    const past = series((t) => (t <= at(0, 14) ? 60 : null));
    expect(
      bestTimeOf(available(past), buildSeriesView(past, 'day', NOW), NOW),
    ).toEqual({ kind: 'none' });
  });

  it('passes the trend of the day view through', () => {
    const falling = series((t) =>
      t >= at(0, 9) && t <= at(0, 11)
        ? 90
        : t > at(0, 11) && t <= at(0, 14)
          ? 60
          : 70,
    );
    expect(bestTimeOf(available(falling), null, NOW)).toMatchObject({
      kind: 'window',
      trend: 'improving',
    });
  });
});

describe('airOutAt', () => {
  it('suggests the start of a clean window that is still ahead', () => {
    expect(airOutAt(bestTimeOf(available(shaped), null, NOW))).toBe(at(0, 16));
  });

  it('suggests nothing when even the cleanest window is not clean (above 100)', () => {
    const smoggy = series(() => 120);
    const best = bestTimeOf(available(smoggy), null, NOW);
    expect(best.kind).toBe('window');
    expect(airOutAt(best)).toBeNull();
  });

  it('suggests nothing without a window', () => {
    expect(airOutAt({ kind: 'loading' })).toBeNull();
    expect(airOutAt({ kind: 'error' })).toBeNull();
    expect(airOutAt({ kind: 'none' })).toBeNull();
  });
});
