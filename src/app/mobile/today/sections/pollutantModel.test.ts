import { describe, expect, it } from 'vitest';
import { AQI_STRIP } from '../../theme';
import type { AirPollutant } from '../../../components/now/airReading';
import type {
  AirSeries,
  SeriesPoint,
  SeriesView,
} from '../../../lib/air/airSeries';
import { HOUR_MS } from '../../../lib/air/time';
import {
  DELTA_HOURS,
  dayRelation,
  deltaVsEarlier,
  formatHour,
  hourOfDayLabel,
  ratioColor,
  ratioOf,
  ribbonCells,
  shareOfGuide,
  splitPollutants,
  trendOf,
} from './pollutantModel';

const TZ = 'Asia/Kolkata';
const at = (local: string) => Date.parse(local + '+05:30');

const pol = (
  id: AirPollutant['id'],
  value: number | null,
  guide: number,
): AirPollutant => ({ id, label: id, value, unit: 'µg/m³', guide, note: '' });

describe('splitPollutants', () => {
  it('picks the highest value-to-guide ratio, not the highest raw value', () => {
    const { driver, rest } = splitPollutants([
      pol('pm25', 30, 60),
      pol('pm10', 80, 100),
      pol('no2', 20, 80),
      pol('o3', 90, 100),
    ]);
    expect(driver?.id).toBe('o3');
    expect(rest.map((p) => p.id)).toEqual(['pm25', 'pm10', 'no2']);
  });
  it('skips pollutants without a reading and keeps them in the rest', () => {
    const { driver, rest } = splitPollutants([
      pol('pm25', null, 60),
      pol('pm10', 50, 100),
      pol('no2', null, 80),
      pol('o3', 10, 100),
    ]);
    expect(driver?.id).toBe('pm10');
    expect(rest.map((p) => p.id)).toEqual(['pm25', 'no2', 'o3']);
  });
  it('keeps the first on a tie and returns no driver when nothing was measured', () => {
    expect(
      splitPollutants([pol('pm25', 30, 60), pol('pm10', 50, 100)]).driver?.id,
    ).toBe('pm25');
    const none = splitPollutants([pol('pm25', null, 60), pol('o3', null, 100)]);
    expect(none.driver).toBeNull();
    expect(none.rest).toHaveLength(2);
  });
  it('ratio is null without a value', () => {
    expect(ratioOf(pol('pm25', null, 60))).toBeNull();
    expect(ratioOf(pol('pm25', 30, 60))).toBe(0.5);
  });
});

describe('gauge mapping', () => {
  it('fills to the guide and clamps above it', () => {
    expect(shareOfGuide(null)).toBe(0);
    expect(shareOfGuide(0.4)).toBe(0.4);
    expect(shareOfGuide(2.5)).toBe(1);
    expect(shareOfGuide(-1)).toBe(0);
  });
  it('colours with the pollutant traffic light, from the AQI strip', () => {
    expect(ratioColor(0.3)).toBe(AQI_STRIP[0]);
    expect(ratioColor(0.6)).toBe(AQI_STRIP[1]);
    expect(ratioColor(0.9)).toBe(AQI_STRIP[2]);
    expect(ratioColor(1)).toBe(AQI_STRIP[3]);
    expect(ratioColor(3)).toBe(AQI_STRIP[3]);
  });
});

const point = (t: number, extra: Partial<SeriesPoint> = {}): SeriesPoint => ({
  t,
  aqi: 60,
  pm25: 30,
  pm10: 50,
  no2: 20,
  o3: 40,
  kind: 'past',
  driver: null,
  ...extra,
});
const series = (
  nowStart: number,
  over: Partial<SeriesPoint> = {},
): AirSeries => ({
  timeZone: TZ,
  fetchedAt: '2026-11-27T00:00:00Z',
  source: 'live',
  points: Array.from({ length: 12 }, (_, i) =>
    point(nowStart - 8 * HOUR_MS + i * HOUR_MS, i === 5 ? over : {}),
  ),
});

describe('deltaVsEarlier', () => {
  const now = at('2026-11-27T19:20:00');
  const nowStart = at('2026-11-27T19:00:00');
  it('compares the live value with the point exactly 3 hours before this hour', () => {
    const s = series(nowStart, { pm25: 33.4 }); // index 5 = nowStart - 3h
    expect(deltaVsEarlier('pm25', 40.2, s, now)).toBe(7);
    expect(deltaVsEarlier('pm25', 20, s, now)).toBe(-13);
    expect(DELTA_HOURS).toBe(3);
  });
  it('looks up by time, so a gap in the series cannot shift it', () => {
    const s = series(nowStart);
    s.points.splice(3, 1); // drop an older hour; index arithmetic would now be wrong
    expect(deltaVsEarlier('pm10', 60, s, now)).toBe(10);
  });
  it('is null when either side is missing', () => {
    const s = series(nowStart, { pm25: null });
    expect(deltaVsEarlier('pm25', 40, s, now)).toBeNull();
    expect(deltaVsEarlier('pm25', null, series(nowStart), now)).toBeNull();
    expect(deltaVsEarlier('pm25', 40, null, now)).toBeNull();
    expect(
      deltaVsEarlier('o3', 40, { ...series(nowStart), points: [] }, now),
    ).toBeNull();
  });
});

describe('trendOf', () => {
  it('treats small wobble as steady and scales with the value', () => {
    expect(trendOf(1, 30)).toBe('steady');
    expect(trendOf(-1, 30)).toBe('steady');
    expect(trendOf(2, 30)).toBe('up');
    expect(trendOf(-3, 30)).toBe('down');
    expect(trendOf(4, 200)).toBe('steady'); // 5% of 200 is 10
    expect(trendOf(12, 200)).toBe('up');
  });
});

describe('formatHour and dayRelation', () => {
  it('uses a 12-hour clock in English and a 24-hour clock in Hindi and Kannada', () => {
    expect(formatHour(at('2026-11-27T19:00:00'), TZ, 'en')).toBe('7 pm');
    expect(formatHour(at('2026-11-27T00:00:00'), TZ, 'en')).toBe('12 am');
    expect(formatHour(at('2026-11-27T12:00:00'), TZ, 'en')).toBe('12 pm');
    expect(formatHour(at('2026-11-27T05:00:00'), TZ, 'en')).toBe('5 am');
    expect(formatHour(at('2026-11-27T19:00:00'), TZ, 'hi')).toBe('19:00');
    expect(formatHour(at('2026-11-27T05:00:00'), TZ, 'kn')).toBe('05:00');
  });
  it('labels axis hours short', () => {
    expect(hourOfDayLabel(6, 'en')).toBe('6 am');
    expect(hourOfDayLabel(12, 'en')).toBe('12 pm');
    expect(hourOfDayLabel(18, 'en')).toBe('6 pm');
    expect(hourOfDayLabel(6, 'hi')).toBe('06');
    expect(hourOfDayLabel(18, 'kn')).toBe('18');
  });
  it('reads the hour in the place zone, not the device zone', () => {
    const t = Date.parse('2026-11-27T13:30:00Z'); // 19:00 in Kolkata, 05:30 in Los Angeles
    expect(formatHour(t, 'Asia/Kolkata', 'en')).toBe('7 pm');
    expect(formatHour(t, 'America/Los_Angeles', 'en')).toBe('5 am');
  });
  it('says whether a time is today, tomorrow or later in the place zone', () => {
    const now = at('2026-11-27T22:10:00');
    expect(dayRelation(at('2026-11-27T23:00:00'), now, TZ)).toBe('today');
    expect(dayRelation(at('2026-11-28T01:00:00'), now, TZ)).toBe('tomorrow');
    expect(dayRelation(at('2026-11-30T01:00:00'), now, TZ)).toBe('later');
  });
});

describe('ribbonCells', () => {
  const day = at('2026-11-27T00:00:00');
  const view: SeriesView = {
    range: 'day',
    timeZone: TZ,
    points: Array.from({ length: 24 }, (_, h) =>
      point(day + h * HOUR_MS, { aqi: h === 3 ? null : h < 12 ? 40 : 120 }),
    ),
    nowIndex: 10,
    average: null,
    peak: null,
    low: null,
    bestWindow: {
      from: day + 14 * HOUR_MS,
      to: day + 16 * HOUR_MS,
      meanAqi: 120,
    },
    runs: [],
    trend: 'steady',
  };
  it('flags past, now and ahead, the window hours, and hours without data', () => {
    const cells = ribbonCells(view, at('2026-11-27T10:25:00'));
    expect(cells).toHaveLength(24);
    expect(cells[9].state).toBe('past');
    expect(cells[10].state).toBe('now');
    expect(cells[11].state).toBe('ahead');
    expect(cells.filter((c) => c.inWindow).map((c) => c.t)).toEqual([
      day + 14 * HOUR_MS,
      day + 15 * HOUR_MS,
    ]);
    expect(cells[3].band).toBeNull();
    expect(cells[5].band).toBe(0);
    expect(cells[20].band).toBe(2);
  });
  it('has no window cells when there is no best window', () => {
    expect(
      ribbonCells(
        { ...view, bestWindow: null },
        at('2026-11-27T10:25:00'),
      ).some((c) => c.inWindow),
    ).toBe(false);
  });
});
