import { describe, expect, it } from 'vitest';
import type { AirSeries, SeriesPoint } from '../../lib/air/airSeries';
import { metricView } from '../chart/impl/metric';
import { buildSeriesView } from '../../lib/air/airSeries';
import { hourPattern, hourRows } from './hourMap';

const H = 3_600_000;
const tz = 'Asia/Kolkata';
/** Midnight in India, 20 December 2026. */
const start = Date.parse('2026-12-19T18:30:00Z');
const series = (aqi: (hour: number) => number | null): AirSeries => ({
  timeZone: tz,
  fetchedAt: '',
  source: 'live',
  points: Array.from({ length: 9 * 24 }, (_, i): SeriesPoint => ({
    t: start + i * H,
    aqi: aqi(i % 24),
    pm25: 30,
    pm10: null,
    no2: null,
    o3: null,
    kind: 'past',
    driver: null,
  })),
});
const now = start + (6 * 24 + 13) * H;

describe('the week by hour', () => {
  it('has seven local days ending today, each hour in its own column', () => {
    const rows = hourRows(
      series((h) => h),
      now,
    );
    expect(rows).toHaveLength(7);
    expect(rows[6].key).toBe('2026-12-26');
    expect(rows[0].cells.map((c) => c?.aqi)).toEqual(
      Array.from({ length: 24 }, (_, h) => h),
    );
  });
  it('names the usual best and worst hours, and stays quiet on a flat week', () => {
    const swing = series((h) =>
      h >= 14 && h < 16 ? 60 : h >= 7 && h < 9 ? 160 : 100,
    );
    expect(hourPattern(hourRows(swing, now), now)).toEqual({
      best: 14,
      worst: 7,
    });
    expect(
      hourPattern(
        hourRows(
          series(() => 90),
          now,
        ),
        now,
      ),
    ).toBeNull();
  });
});

describe('a pollutant on the chart', () => {
  it('is drawn as a share of its guide and never borrows the AQI', () => {
    const view = buildSeriesView(
      series(() => 90),
      'day',
      new Date(now),
    );
    expect(metricView(view, 'pm25').average).toBeCloseTo(50);
    expect(metricView(view, 'pm25').bestWindow).toBeNull();
    expect(metricView(view, 'no2').peak).toBeNull();
    expect(metricView(view, 'aqi')).toBe(view);
  });
});
