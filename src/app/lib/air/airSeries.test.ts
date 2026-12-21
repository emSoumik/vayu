import { describe, expect, it } from 'vitest';
import type { AirHistory, AirHistoryPoint } from './history';
import {
  bandForAqi,
  buildAirSeries,
  buildSeriesView,
  type AirSeries,
} from './airSeries';
import { HOUR_MS, localHourString, startOfLocalDay } from './time';

const utc = (s: string) => Date.parse(s);

/** Hourly points covering [fromKey, toKey) in a zone, with wall-clock strings the way the provider writes them. */
function hourly(
  tz: string,
  fromKey: string,
  toKey: string,
  aqiAt: (t: number, i: number) => number | null,
  extra: (t: number, i: number) => Partial<AirHistoryPoint> = () => ({}),
): AirHistoryPoint[] {
  const from = startOfLocalDay(fromKey, tz)!;
  const to = startOfLocalDay(toKey, tz)!;
  const out: AirHistoryPoint[] = [];
  let i = 0;
  for (let t = from; t < to; t += HOUR_MS, i++) {
    const aqi = aqiAt(t, i);
    out.push({
      time: localHourString(t, tz),
      usAqi: aqi,
      pm25: aqi == null ? null : Math.round(aqi / 3),
      ...extra(t, i),
    });
  }
  return out;
}

const history = (
  tz: string | undefined,
  points: AirHistoryPoint[],
): AirHistory => ({
  location: { latitude: 1, longitude: 2 },
  fetchedAt: '2026-11-18T00:00:00Z',
  source: 'live',
  hourly: points,
  timeZone: tz,
  today: [],
  days: [],
});

describe('buildAirSeries', () => {
  it('turns local wall-clock hours into epoch hour starts (Kolkata is on :30 UTC)', () => {
    const h = history('Asia/Kolkata', [
      {
        time: '2026-11-18T09:00',
        usAqi: 80,
        pm25: 30,
        pm10: 50,
        no2: 20,
        o3: 40,
      },
    ]);
    const s = buildAirSeries(h, new Date('2026-11-18T04:12:00Z'));
    expect(s.timeZone).toBe('Asia/Kolkata');
    expect(s.points[0].t).toBe(utc('2026-11-18T03:30:00Z'));
    expect(s.points[0].kind).toBe('now');
    expect(s.source).toBe('live');
    expect(s.fetchedAt).toBe('2026-11-18T00:00:00Z');
  });

  it('marks past, now and forecast by epoch', () => {
    const pts = hourly('Asia/Kolkata', '2026-11-18', '2026-11-19', () => 60);
    const s = buildAirSeries(
      history('Asia/Kolkata', pts),
      new Date('2026-11-18T04:12:00Z'),
    );
    expect(s.points.filter((p) => p.kind === 'now')).toHaveLength(1);
    expect(s.points.findIndex((p) => p.kind === 'now')).toBe(9);
    expect(s.points[8].kind).toBe('past');
    expect(s.points[10].kind).toBe('forecast');
  });

  it('names the pollutant furthest above its guide', () => {
    const h = history('UTC', [
      {
        time: '2026-11-18T00:00',
        usAqi: 90,
        pm25: 30,
        pm10: 150,
        no2: 20,
        o3: 40,
      },
      {
        time: '2026-11-18T01:00',
        usAqi: 90,
        pm25: 90,
        pm10: 100,
        no2: 20,
        o3: 40,
      },
      { time: '2026-11-18T02:00', usAqi: 90, pm25: null },
    ]);
    const s = buildAirSeries(h, new Date('2026-11-18T00:30:00Z'));
    expect(s.points[0].driver).toEqual({ id: 'pm10', ratio: 1.5 });
    expect(s.points[1].driver).toEqual({ id: 'pm25', ratio: 1.5 });
    expect(s.points[2].driver).toBeNull();
    expect(s.points[2].pm10).toBeNull();
  });

  it('treats a history with no zone as the device zone', () => {
    const s = buildAirSeries(
      history(undefined, [{ time: '2026-11-18T09:00', usAqi: 1, pm25: 1 }]),
    );
    expect(s.timeZone).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone);
  });
});

describe('buildSeriesView, Asia/Kolkata', () => {
  const tz = 'Asia/Kolkata';
  // 09:42 local on 18 November.
  const now = new Date('2026-11-18T04:12:00Z');
  // A shape with a known peak, low and trend: low at 03:00 on the 18th, high at 20:00.
  const aqiAt = (t: number) => {
    const day = Math.floor((t - startOfLocalDay('2026-11-18', tz)!) / HOUR_MS);
    const hour = ((day % 24) + 24) % 24;
    return (
      100 +
      (hour === 20 ? 80 : 0) -
      (hour === 3 ? 60 : 0) +
      (hour >= 12 && hour <= 14 ? -30 : 0)
    );
  };
  const series = buildAirSeries(
    history(tz, hourly(tz, '2026-11-14', '2026-11-21', aqiAt)),
    now,
  );

  it('day: the local calendar day in 24 slots, now at the right hour', () => {
    const v = buildSeriesView(series, 'day', now);
    expect(v.range).toBe('day');
    expect(v.timeZone).toBe(tz);
    expect(v.points).toHaveLength(24);
    expect(v.points[0].t).toBe(utc('2026-11-17T18:30:00Z'));
    expect(v.nowIndex).toBe(9);
    expect(v.points[v.nowIndex].kind).toBe('now');
    expect(v.points.at(-1)!.t).toBe(utc('2026-11-18T17:30:00Z'));
  });

  it('day: average, peak and low are over the whole view, including hours still to come', () => {
    const v = buildSeriesView(series, 'day', now);
    expect(v.peak).toEqual({ t: v.points[20].t, aqi: 180 });
    expect(v.low).toEqual({ t: v.points[3].t, aqi: 40 });
    const all = v.points.map((p) => p.aqi as number);
    expect(v.average).toBe(Math.round(all.reduce((a, b) => a + b, 0) / 24));
  });

  it('day: best window is the cleanest two upcoming hours, from now on', () => {
    const v = buildSeriesView(series, 'day', now);
    expect(v.bestWindow).toEqual({
      from: v.points[12].t,
      to: v.points[14].t,
      meanAqi: 70,
    });
    expect(v.bestWindow!.to - v.bestWindow!.from).toBe(2 * HOUR_MS);
  });

  it('day: runs group contiguous bands', () => {
    const v = buildSeriesView(series, 'day', now);
    // 40 (good) at 03, 70 (moderate) at 12-14, 100 elsewhere (moderate), 180 (unhealthy) at 20.
    const bands = v.runs.map((r) => r.band);
    expect(bands).toEqual([1, 0, 1, 3, 1]);
    expect(v.runs[0].from).toBe(v.points[0].t);
    expect(v.runs.at(-1)!.to).toBe(v.points.at(-1)!.t + HOUR_MS);
    // Runs tile the day with no gap or overlap.
    for (let i = 1; i < v.runs.length; i++)
      expect(v.runs[i].from).toBe(v.runs[i - 1].to);
  });

  it('3d: 72 hours back through the end of tomorrow', () => {
    const v = buildSeriesView(series, '3d', now);
    expect(v.nowIndex).toBe(72);
    expect(v.points[72].kind).toBe('now');
    expect(v.points[0].t).toBe(utc('2026-11-18T03:30:00Z') - 72 * HOUR_MS);
    // From 09:00 on the 18th to 00:00 on the 20th is 39 hours.
    expect(v.points).toHaveLength(72 + 39);
    expect(v.points.at(-1)!.t).toBe(
      startOfLocalDay('2026-11-20', tz)! - HOUR_MS,
    );
    expect(
      v.points.every((p, i) => i === 0 || p.t - v.points[i - 1].t === HOUR_MS),
    ).toBe(true);
  });

  it('holds its shape in a stale view: later "now" moves the kinds, not the data', () => {
    const later = new Date('2026-11-18T10:00:00Z');
    const v = buildSeriesView(series, 'day', later);
    expect(v.nowIndex).toBe(15);
    expect(v.points[14].kind).toBe('past');
    expect(v.points[16].kind).toBe('forecast');
  });
});

describe('buildSeriesView, missing hours and no data', () => {
  const tz = 'Asia/Kolkata';
  const now = new Date('2026-11-18T04:12:00Z');

  it('keeps gaps as null, never interpolates, and breaks band runs at a gap', () => {
    const pts = hourly(tz, '2026-11-18', '2026-11-19', (_t, i) =>
      i === 5 || i === 11 || i === 12 ? null : 60,
    );
    const v = buildSeriesView(
      buildAirSeries(history(tz, pts), now),
      'day',
      now,
    );
    expect(v.points).toHaveLength(24);
    expect(v.points[5].aqi).toBeNull();
    expect(v.points[5].driver).toBeNull();
    expect(v.runs).toHaveLength(3);
    expect(v.runs.map((r) => [r.from, r.to])).toEqual([
      [v.points[0].t, v.points[5].t],
      [v.points[6].t, v.points[11].t],
      [v.points[13].t, v.points.at(-1)!.t + HOUR_MS],
    ]);
  });

  it('fills hours the series does not cover with empty points', () => {
    const pts = hourly(tz, '2026-11-18', '2026-11-18', () => 1);
    const v = buildSeriesView(
      buildAirSeries(
        history(tz, [
          ...pts,
          ...hourly(tz, '2026-11-18', '2026-11-19', (_t, i) =>
            i >= 8 && i <= 10 ? 70 : null,
          ).filter((p) => p.usAqi != null),
        ]),
        now,
      ),
      'day',
      now,
    );
    expect(v.points).toHaveLength(24);
    expect(v.points.filter((p) => p.aqi != null)).toHaveLength(3);
    expect(v.points[0]).toMatchObject({
      aqi: null,
      pm25: null,
      driver: null,
      kind: 'past',
    });
    expect(v.average).toBe(70);
  });

  it('returns nulls for an empty series', () => {
    const v = buildSeriesView(
      { points: [], timeZone: tz, fetchedAt: '', source: 'live' },
      'day',
      now,
    );
    expect(v.points).toHaveLength(24);
    expect(v).toMatchObject({
      average: null,
      peak: null,
      low: null,
      bestWindow: null,
      runs: [],
      trend: 'unknown',
    });
  });

  it('has no best window when fewer than two upcoming hours have data', () => {
    const pts = hourly(tz, '2026-11-18', '2026-11-19', (_t, i) =>
      i === 9 || i === 12 ? 50 : null,
    );
    const v = buildSeriesView(
      buildAirSeries(history(tz, pts), now),
      'day',
      now,
    );
    expect(v.bestWindow).toBeNull();
  });
});

describe('buildSeriesView, trend', () => {
  const tz = 'UTC';
  const now = new Date('2026-11-18T05:30:00Z');
  const trendFor = (f: (h: number) => number | null, at = now) => {
    const pts = hourly(tz, '2026-11-18', '2026-11-19', (_t, i) => f(i));
    return buildSeriesView(buildAirSeries(history(tz, pts), at), 'day', at)
      .trend;
  };
  it('detects rising, falling and steady', () => {
    expect(trendFor((h) => (h < 3 ? 50 : 90))).toBe('worsening');
    expect(trendFor((h) => (h < 3 ? 90 : 50))).toBe('improving');
    expect(trendFor(() => 70)).toBe('steady');
  });
  it('is unknown with fewer than six hours of data', () => {
    expect(trendFor((h) => (h >= 3 ? 70 : null))).toBe('unknown');
  });
  it('looks across midnight early in the day', () => {
    const early = new Date('2026-11-18T01:30:00Z');
    const pts = hourly(tz, '2026-11-17', '2026-11-19', (t) =>
      t < Date.parse('2026-11-18T00:00:00Z') ? 50 : 90,
    );
    const v = buildSeriesView(
      buildAirSeries(history(tz, pts), early),
      'day',
      early,
    );
    expect(v.trend).toBe('worsening');
  });
  it('is unknown when the latest data is old', () => {
    const pts = hourly(tz, '2026-11-18', '2026-11-19', (_t, i) =>
      i <= 8 ? 70 : null,
    );
    expect(
      buildSeriesView(
        buildAirSeries(history(tz, pts), now),
        'day',
        new Date('2026-11-18T14:00:00Z'),
      ).trend,
    ).toBe('unknown');
  });
});

describe('buildSeriesView, other timezones', () => {
  const full = (tz: string, from: string, to: string): AirSeries =>
    buildAirSeries(
      history(
        tz,
        hourly(tz, from, to, () => 70),
      ),
      new Date('2026-11-18T00:00:00Z'),
    );

  it('Europe/London: the local day, not the device day', () => {
    const s = full('Europe/London', '2026-01-08', '2026-01-14');
    // 23:30 UTC on 10 Jan is still the 10th; 00:30 UTC on the 11th is the 11th, and so is its 00:00 local start.
    const v = buildSeriesView(s, 'day', new Date('2026-01-10T23:30:00Z'));
    expect(v.points).toHaveLength(24);
    expect(v.points[0].t).toBe(utc('2026-01-10T00:00:00Z'));
    expect(v.nowIndex).toBe(23);
  });

  it('Europe/London in summer is an hour ahead of UTC', () => {
    const s = full('Europe/London', '2026-07-08', '2026-07-14');
    const v = buildSeriesView(s, 'day', new Date('2026-07-10T23:30:00Z'));
    // 23:30 UTC is 00:30 BST on the 11th.
    expect(v.points[0].t).toBe(utc('2026-07-10T23:00:00Z'));
    expect(v.nowIndex).toBe(0);
  });

  it('America/Los_Angeles: evening in LA is already tomorrow in UTC', () => {
    const s = full('America/Los_Angeles', '2026-11-10', '2026-11-16');
    const v = buildSeriesView(s, 'day', new Date('2026-11-13T05:00:00Z'));
    expect(v.points[0].t).toBe(utc('2026-11-12T08:00:00Z'));
    expect(v.nowIndex).toBe(21);
    expect(v.points).toHaveLength(24);
  });

  it('spring-forward day has 23 real hours and no gap (London, 29 March 2026)', () => {
    const s = full('Europe/London', '2026-03-27', '2026-04-02');
    expect(
      s.points.find((p) => p.t === utc('2026-03-29T00:30:00Z')),
    ).toBeUndefined();
    const v = buildSeriesView(s, 'day', new Date('2026-03-29T12:00:00Z'));
    expect(v.points).toHaveLength(23);
    expect(v.points.every((p) => p.aqi === 70)).toBe(true);
    expect(
      v.points.every((p, i) => i === 0 || p.t - v.points[i - 1].t === HOUR_MS),
    ).toBe(true);
    expect(v.nowIndex).toBe(12);
  });

  it('fall-back day has 25 real hours with the repeated hour kept (Los Angeles, 1 November 2026)', () => {
    const s = full('America/Los_Angeles', '2026-10-30', '2026-11-04');
    const v = buildSeriesView(s, 'day', new Date('2026-11-01T20:00:00Z'));
    expect(v.points).toHaveLength(25);
    expect(v.points.every((p) => p.aqi === 70)).toBe(true);
    expect(v.points[0].t).toBe(utc('2026-11-01T07:00:00Z'));
    expect(v.points.at(-1)!.t).toBe(utc('2026-11-02T08:00:00Z') - HOUR_MS);
    // 20:00 UTC is 12:00 PST, the 13th hour after midnight PDT.
    expect(v.nowIndex).toBe(13);
  });

  it('3d across a DST change still steps in real hours', () => {
    const s = full('America/Los_Angeles', '2026-10-28', '2026-11-05');
    const v = buildSeriesView(s, '3d', new Date('2026-11-02T20:00:00Z'));
    expect(v.nowIndex).toBe(72);
    expect(v.points.every((p) => p.aqi === 70)).toBe(true);
    expect(
      v.points.every((p, i) => i === 0 || p.t - v.points[i - 1].t === HOUR_MS),
    ).toBe(true);
  });
});

describe('bandForAqi', () => {
  it('uses the US cutpoints', () => {
    expect(
      [0, 50, 51, 100, 101, 150, 151, 200, 201, 300, 301, 500].map(bandForAqi),
    ).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  });
});
