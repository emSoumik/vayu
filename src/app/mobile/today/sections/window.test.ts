import { describe, expect, it } from 'vitest';
import {
  buildSeriesView,
  type AirSeries,
  type SeriesPoint,
  type SeriesRange,
} from '../../../lib/air/airSeries';
import { HOUR_MS } from '../../../lib/air/time';
import { minGain, pickOutlook, windowTimes } from './window';

const TZ = 'Asia/Kolkata';
/** 00:00 IST on 2026-11-27 (India is UTC+5:30, no DST). Hour h of that day, or later (24 = midnight into the 28th). */
const MIDNIGHT = Date.UTC(2026, 10, 27, 0, 0) - 5.5 * HOUR_MS;
const at = (hour: number) => MIDNIGHT + hour * HOUR_MS;

/** A view cut by the real builder: hourly points from 27 Nov 00:00 through the end of 29 Nov; aqiAt(h) gives hour h (0..71) or null. */
function viewAt(
  nowHour: number,
  aqiAt: (h: number) => number | null,
  range: SeriesRange = 'day',
) {
  const points: SeriesPoint[] = Array.from({ length: 72 }, (_, h) => ({
    t: at(h),
    aqi: aqiAt(h),
    pm25: null,
    pm10: null,
    no2: null,
    o3: null,
    kind: 'forecast',
    driver: null,
  }));
  const series: AirSeries = {
    points,
    timeZone: TZ,
    fetchedAt: new Date(at(nowHour)).toISOString(),
    source: 'sample',
  };
  return buildSeriesView(series, range, new Date(at(nowHour) + 20 * 60_000));
}

describe('pickOutlook', () => {
  it('names a clearly cleaner window later today', () => {
    // 4 pm, AQI 80, with a dip to 40 at 7 and 8 pm.
    const o = pickOutlook(viewAt(16, (h) => (h === 19 || h === 20 ? 40 : 80)));
    expect(o).toEqual({
      kind: 'window',
      when: 'today',
      from: at(19),
      to: at(21),
      worth: 'clear',
    });
  });

  it('says "now" when the cleanest window has already begun', () => {
    // Clean now, dirtier through the evening.
    const o = pickOutlook(viewAt(16, (h) => 40 + (h - 16) * 4));
    expect(o).toMatchObject({
      kind: 'window',
      when: 'now',
      from: at(16),
      to: at(18),
      worth: 'clear',
    });
  });

  it('says "tomorrow" when the best window is on the next date (three-day range)', () => {
    // 10 pm, AQI 90 all evening; 2 pm tomorrow is 45.
    const o = pickOutlook(
      viewAt(22, (h) => (h === 38 || h === 39 ? 45 : 90), '3d'),
    );
    expect(o).toMatchObject({
      kind: 'window',
      when: 'tomorrow',
      from: at(38),
      to: at(40),
      worth: 'clear',
    });
  });

  it('keeps a window that crosses midnight on the day it starts', () => {
    // 6 pm, AQI 90; 11 pm to 1 am is 40. Only the three-day view reaches past midnight.
    const o = pickOutlook(
      viewAt(18, (h) => (h === 23 || h === 24 ? 40 : 90), '3d'),
    );
    expect(o).toMatchObject({
      kind: 'window',
      when: 'today',
      from: at(23),
      to: at(25),
    });
  });

  it('still names the window on a flat day, but calls it flat', () => {
    const o = pickOutlook(viewAt(16, (h) => 55 - (h % 2)));
    expect(o).toMatchObject({ kind: 'window', worth: 'flat' });
  });

  it('is flat when the dip is under the minimum gain', () => {
    // A 47 dip in a day of 52: 5 under the typical hour, short of the 8-point minimum.
    expect(
      pickOutlook(viewAt(10, (h) => (h === 14 || h === 15 ? 47 : 52))),
    ).toMatchObject({ kind: 'window', worth: 'flat' });
  });

  it('is near-now when the window is no better than right now', () => {
    // Clean now (40) with a slightly cleaner dip later (36) in a dirty day (70).
    const o = pickOutlook(
      viewAt(10, (h) => (h === 10 ? 40 : h === 14 || h === 15 ? 36 : 70)),
    );
    expect(o).toMatchObject({
      kind: 'window',
      when: 'today',
      worth: 'nearNow',
    });
  });

  it('is none without a window (no data, or nothing left of the day)', () => {
    expect(pickOutlook(viewAt(10, () => null))).toEqual({ kind: 'none' });
    expect(
      pickOutlook({ points: [], nowIndex: 0, timeZone: TZ, bestWindow: null }),
    ).toEqual({ kind: 'none' });
    // 11 pm in the day view: no two upcoming hours remain.
    expect(pickOutlook(viewAt(23, () => 60))).toEqual({ kind: 'none' });
  });

  it('skips hours without data', () => {
    const o = pickOutlook(
      viewAt(10, (h) => (h === 12 ? null : h === 15 || h === 16 ? 30 : 80)),
    );
    expect(o).toMatchObject({
      kind: 'window',
      from: at(15),
      to: at(17),
      worth: 'clear',
    });
  });
});

describe('minGain', () => {
  it('is 8 points, or 15% when the air is dirtier', () => {
    expect(minGain(40)).toBe(8);
    expect(minGain(100)).toBe(15);
    expect(minGain(250)).toBe(38);
  });
});

describe('windowTimes', () => {
  it('says the shared period once in English', () => {
    expect(windowTimes(at(19), at(21), TZ, 'en')).toEqual({
      a: '7',
      b: '9 pm',
    });
    expect(windowTimes(at(14), at(16), TZ, 'en')).toEqual({
      a: '2',
      b: '4 pm',
    });
  });

  it('keeps both periods when the window straddles noon or midnight', () => {
    expect(windowTimes(at(11), at(13), TZ, 'en')).toEqual({
      a: '11 am',
      b: '1 pm',
    });
    expect(windowTimes(at(23), at(25), TZ, 'en')).toEqual({
      a: '11 pm',
      b: '1 am',
    });
  });

  it('uses the 24 h clock in Hindi and Kannada', () => {
    expect(windowTimes(at(19), at(21), TZ, 'hi')).toEqual({
      a: '19:00',
      b: '21:00',
    });
    expect(windowTimes(at(23), at(25), TZ, 'kn')).toEqual({
      a: '23:00',
      b: '01:00',
    });
  });

  it('formats in the place zone, not the device zone', () => {
    // 03:00 UTC to 05:00 UTC on 27 Nov is 7 pm to 9 pm the evening before in Los Angeles (UTC-8).
    const from = Date.UTC(2026, 10, 27, 3);
    expect(
      windowTimes(from, from + 2 * HOUR_MS, 'America/Los_Angeles', 'en'),
    ).toEqual({ a: '7', b: '9 pm' });
    expect(
      windowTimes(from, from + 2 * HOUR_MS, 'America/Los_Angeles', 'kn'),
    ).toEqual({ a: '19:00', b: '21:00' });
  });
});
