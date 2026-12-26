import { describe, expect, it } from 'vitest';
import type { AirSeries, SeriesPoint } from '../../lib/air/airSeries';
import { metricView } from '../chart/impl/metric';
import { buildSeriesView } from '../../lib/air/airSeries';
import { airColour, dayRange, hourRows, weekEnds } from './weekDays';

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
  it('gives a finished day its range and average, skipping missing hours', () => {
    const rows = hourRows(
      series((h) => (h === 3 ? null : h === 5 ? 40 : h === 18 ? 160 : 100)),
      now,
    );
    const d = dayRange(rows[2], now);
    expect(d).toMatchObject({
      low: { aqi: 40 },
      high: { aqi: 160 },
      past: { low: 40, high: 160, average: 100 },
      open: false,
    });
  });
  it('keeps what is forecast for today apart from what has passed', () => {
    const rows = hourRows(
      series((h) => (h === 20 ? 200 : 100)),
      now,
    );
    expect(dayRange(rows[6], now)).toMatchObject({
      high: { aqi: 200 },
      past: { low: 100, high: 100, average: 100 },
      open: true,
    });
  });
  it('names the cleanest and heaviest finished days, never today, and stays quiet on a flat week', () => {
    const base = series(() => 100);
    const days = (by: (day: number) => number) =>
      hourRows(
        {
          ...base,
          points: base.points.map((p, i) => ({
            ...p,
            aqi: by(Math.floor(i / 24)),
          })),
        },
        now,
      ).flatMap((r) => dayRange(r, now) ?? []);
    const ends = weekEnds(
      days((d) => [90, 120, 80, 100, 100, 100, 10][d] ?? 5),
    );
    expect(ends?.best.key).toBe('2026-12-22');
    expect(ends?.worst.key).toBe('2026-12-21');
    expect(weekEnds(days((d) => 100 + (d % 2)))).toBeNull();
  });
  it('blends its colours and holds the ends', () => {
    expect(airColour(5)).toBe(airColour(35));
    expect(airColour(500)).toBe(airColour(340));
    expect(airColour(48)).not.toBe(airColour(60));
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
