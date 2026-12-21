import { describe, expect, it } from 'vitest';
import { buildAirSeries, buildSeriesView } from './airSeries';
import { buildSampleHistory, createSampleAir } from './sample';
import { localDateKey, startOfLocalDay } from './time';

const bengaluru = { latitude: 12.9716, longitude: 77.5946 };
const now = new Date('2026-11-18T04:12:00Z');

describe('sample history', () => {
  it('is deterministic for a place and time', () => {
    expect(buildSampleHistory(bengaluru, now)).toEqual(
      buildSampleHistory(bengaluru, now),
    );
    const other = buildSampleHistory({ latitude: 48.85, longitude: 2.35 }, now);
    expect(other.hourly.map((p) => p.usAqi)).not.toEqual(
      buildSampleHistory(bengaluru, now).hourly.map((p) => p.usAqi),
    );
  });

  it('covers six days back, today and two days ahead in the place zone', () => {
    const h = buildSampleHistory(bengaluru, now);
    expect(h.source).toBe('sample');
    expect(h.timeZone).toBe('Asia/Kolkata');
    expect(h.hourly).toHaveLength(9 * 24);
    expect(h.hourly[0].time).toBe('2026-11-12T00:00');
    expect(h.hourly.at(-1)!.time).toBe('2026-11-20T23:00');
    expect(h.today).toHaveLength(24);
    expect(h.today[0].time).toBe('2026-11-18T00:00');
    // The Trends tab sees seven days ending today, never the forecast days.
    expect(h.days.map((d) => d.date)).toEqual([
      '2026-11-12',
      '2026-11-13',
      '2026-11-14',
      '2026-11-15',
      '2026-11-16',
      '2026-11-17',
      '2026-11-18',
    ]);
    expect(h.days.every((d) => d.meanAqi != null && d.sampleCount === 24)).toBe(
      true,
    );
  });

  it('uses the place zone when known (Los Angeles)', () => {
    const la = buildSampleHistory(
      { ...bengaluru, timeZone: 'America/Los_Angeles' },
      now,
    );
    expect(la.timeZone).toBe('America/Los_Angeles');
    // 04:12 UTC on the 18th is still the evening of the 17th there.
    expect(la.today[0].time).toBe('2026-11-17T00:00');
    expect(la.days.at(-1)!.date).toBe('2026-11-17');
  });

  it('has morning and evening rush peaks and a quieter afternoon', () => {
    const h = buildSampleHistory(bengaluru, now);
    const avg = (hour: number) => {
      const xs = h.hourly
        .filter((p) => Number(p.time.slice(11, 13)) === hour)
        .map((p) => p.pm25 as number);
      return xs.reduce((a, b) => a + b, 0) / xs.length;
    };
    expect(avg(8)).toBeGreaterThan(avg(11));
    expect(avg(19)).toBeGreaterThan(avg(14));
    expect(avg(19)).toBeGreaterThan(avg(3));
    // Ozone peaks mid-afternoon.
    const o3 = (hour: number) =>
      h.hourly
        .filter((p) => Number(p.time.slice(11, 13)) === hour)
        .reduce((a, p) => a + (p.o3 as number), 0);
    expect(o3(14)).toBeGreaterThan(o3(3));
  });

  it('has plausible, consistent values with every pollutant present', () => {
    const h = buildSampleHistory(bengaluru, now);
    for (const p of h.hourly) {
      expect(p.usAqi).toBeGreaterThanOrEqual(20);
      expect(p.usAqi).toBeLessThanOrEqual(250);
      expect(p.pm10!).toBeGreaterThan(p.pm25!);
      expect(p.no2).not.toBeNull();
      expect(p.o3).not.toBeNull();
    }
    // AQI follows PM2.5: more particles never mean a lower AQI.
    const sorted = [...h.hourly].sort((a, b) => a.pm25! - b.pm25!);
    expect(sorted.at(-1)!.usAqi!).toBeGreaterThan(sorted[0].usAqi!);
    // Real texture: it is not a flat line and not noise.
    const aqis = h.hourly.map((p) => p.usAqi!);
    expect(Math.max(...aqis) - Math.min(...aqis)).toBeGreaterThan(30);
  });

  it('feeds the series builder with no gaps', () => {
    const series = buildAirSeries(buildSampleHistory(bengaluru, now), now);
    expect(series.source).toBe('sample');
    const view = buildSeriesView(series, '3d', now);
    expect(view.points.every((p) => p.aqi != null && p.driver != null)).toBe(
      true,
    );
    expect(view.bestWindow).not.toBeNull();
    expect(view.runs.length).toBeGreaterThan(0);
    const day = buildSeriesView(series, 'day', now);
    expect(day.points).toHaveLength(24);
    expect(day.points[0].t).toBe(
      startOfLocalDay(
        localDateKey(now.getTime(), 'Asia/Kolkata'),
        'Asia/Kolkata',
      ),
    );
  });

  it('handles a daylight-saving day without gaps (Los Angeles, 1 November 2026)', () => {
    const at = new Date('2026-11-01T20:00:00Z');
    const series = buildAirSeries(
      buildSampleHistory({ ...bengaluru, timeZone: 'America/Los_Angeles' }, at),
      at,
    );
    const view = buildSeriesView(series, 'day', at);
    expect(view.points).toHaveLength(25);
    expect(view.points.every((p) => p.aqi != null)).toBe(true);
  });
});

describe('sample air', () => {
  it('is the demo source, agrees with the chart for this hour, and makes no request', () => {
    const result = createSampleAir(bengaluru, now);
    expect(result.status).toBe('Demo air data');
    expect(result.reading.source).toBe('demo');
    expect(result.reading.dataKind).toBe('demo');
    const history = buildSampleHistory(bengaluru, now);
    const nowPoint = history.today.find((p) => p.time === '2026-11-18T09:00')!;
    expect(result.reading.usAqi).toBe(nowPoint.usAqi);
    expect(result.reading.pollutants.pm2_5).toBe(nowPoint.pm25);
    expect(result.reading.pollutants.carbonMonoxide).toBe(310);
  });

  it('matches buildSampleHistory in a DST timezone (America/Los_Angeles)', () => {
    const laPlace = { ...bengaluru, timeZone: 'America/Los_Angeles' };
    const at = new Date('2026-11-01T20:15:00Z');
    const result = createSampleAir(laPlace, at);
    const history = buildSampleHistory(laPlace, at);
    const nowPoint = history.today.find((p) => p.time === '2026-11-01T12:00')!;
    expect(result.reading.usAqi).toBe(nowPoint.usAqi);
    expect(result.reading.pollutants.pm2_5).toBe(nowPoint.pm25);
    expect(result.reading.pollutants.pm10).toBe(nowPoint.pm10);
  });
});
