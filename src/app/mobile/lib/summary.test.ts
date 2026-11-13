import { describe, expect, it } from 'vitest';
import type { AirDaySummary, AirHistoryPoint } from '../../lib/air';
import {
  airScoreFromAqi,
  airScoreFromDays,
  aqiBand,
  aqiBarHue,
  areaName,
  bestDay,
  bucketHours,
  comfortBand,
  comfortFromAqi,
  dailyScores,
  firstFutureBucket,
  formatHour12,
  hourlyValues,
  localDateStr,
  lowOfDay,
  formatHourShort,
  mean,
  peakLabel,
  peakOfDay,
  pollutantHue,
  provenanceOf,
  weekdayLong,
  weekdayShort,
  worstDay,
} from './summary';

const day = (
  date: string,
  meanAqi: number | null,
  maxAqi: number | null = meanAqi,
  peakHour: number | null = 12,
): AirDaySummary => ({
  date,
  meanAqi,
  maxAqi,
  peakHour,
  sampleCount: 24,
});
const pt = (time: string, usAqi: number | null): AirHistoryPoint => ({
  time,
  usAqi,
  pm25: null,
});

describe('formatHour12', () => {
  it('maps midnight, noon and afternoon', () => {
    expect(formatHour12(0)).toBe('12 AM');
    expect(formatHour12(1)).toBe('1 AM');
    expect(formatHour12(11)).toBe('11 AM');
    expect(formatHour12(12)).toBe('12 PM');
    expect(formatHour12(15)).toBe('3 PM');
    expect(formatHour12(23)).toBe('11 PM');
  });
  it('wraps out-of-range hours', () => {
    expect(formatHour12(24)).toBe('12 AM');
    expect(formatHour12(-1)).toBe('11 PM');
  });
  it('has a compact form', () => {
    expect(formatHourShort(0)).toBe('12a');
    expect(formatHourShort(12)).toBe('12p');
    expect(formatHourShort(18)).toBe('6p');
  });
});

describe('weekday helpers', () => {
  it('names calendar days regardless of time zone', () => {
    expect(weekdayShort('2026-11-13')).toBe('Fri');
    expect(weekdayLong('2026-11-15')).toBe('Sunday');
    expect(weekdayShort('2026-11-09')).toBe('Mon');
  });
  it('returns an empty string for garbage', () => {
    expect(weekdayShort('nope')).toBe('');
    expect(weekdayLong('')).toBe('');
  });
});

describe('areaName', () => {
  it('takes the first segment', () => {
    expect(areaName('Indiranagar, Bengaluru')).toBe('Indiranagar');
  });
  it('falls back when empty', () => {
    expect(areaName('')).toBe('Bengaluru');
    expect(areaName(undefined, 'Here')).toBe('Here');
  });
});

describe('aqiBand', () => {
  it('follows the US EPA breakpoints', () => {
    expect(aqiBand(0).en).toBe('Good');
    expect(aqiBand(50).en).toBe('Good');
    expect(aqiBand(51).en).toBe('Moderate');
    expect(aqiBand(101).en).toBe('Unhealthy for sensitive groups');
    expect(aqiBand(151).en).toBe('Unhealthy');
    expect(aqiBand(201).en).toBe('Very unhealthy');
    expect(aqiBand(301).en).toBe('Hazardous');
    expect(aqiBand(301).hue).toBe('maroon');
    expect(aqiBarHue(120)).toBe('orange');
    expect(aqiBarHue(220)).toBe('purple');
  });
});

describe('pollutantHue', () => {
  it('walks green to red by ratio to the guide', () => {
    expect(pollutantHue(0.2)).toBe('green');
    expect(pollutantHue(0.6)).toBe('yellow');
    expect(pollutantHue(0.9)).toBe('orange');
    expect(pollutantHue(1.4)).toBe('red');
  });
});

describe('provenanceOf', () => {
  it('labels modelled, cached, offline and demo', () => {
    expect(
      provenanceOf({ state: 'fresh', source: 'Open-Meteo modelled air data' }),
    ).toBe('modelled');
    expect(
      provenanceOf({
        state: 'stale',
        source: 'Cached Open-Meteo model output',
      }),
    ).toBe('cached');
    expect(
      provenanceOf({
        state: 'offline',
        source: 'Cached Open-Meteo model output',
      }),
    ).toBe('offline');
    expect(
      provenanceOf({ state: 'demo', source: 'Illustrative Bengaluru fixture' }),
    ).toBe('demo');
  });
  it('never lets a fixture look offline-cached or live', () => {
    expect(
      provenanceOf({
        state: 'offline',
        source: 'Illustrative Bengaluru fixture',
      }),
    ).toBe('demo');
    expect(
      provenanceOf({
        state: 'fresh',
        source: 'Illustrative Bengaluru fixture',
      }),
    ).toBe('demo');
  });
});

describe('comfortFromAqi', () => {
  it('is 100 - 0.4 x AQI, rounded', () => {
    expect(comfortFromAqi(0)).toBe(100);
    expect(comfortFromAqi(50)).toBe(80);
    expect(comfortFromAqi(100)).toBe(60);
    expect(comfortFromAqi(150)).toBe(40);
    expect(comfortFromAqi(42)).toBe(83);
  });
  it('clamps at both ends', () => {
    expect(comfortFromAqi(250)).toBe(0);
    expect(comfortFromAqi(500)).toBe(0);
  });
  it('is monotonic non-increasing', () => {
    let prev = 101;
    for (let aqi = 0; aqi <= 400; aqi += 7) {
      const s = comfortFromAqi(aqi) as number;
      expect(s).toBeLessThanOrEqual(prev);
      prev = s;
    }
  });
  it('returns null for missing or invalid AQI', () => {
    expect(comfortFromAqi(null)).toBeNull();
    expect(comfortFromAqi(undefined)).toBeNull();
    expect(comfortFromAqi(Number.NaN)).toBeNull();
    expect(comfortFromAqi(-5)).toBeNull();
  });
});

describe('comfortBand', () => {
  it('splits at 80, 60 and 40', () => {
    expect(comfortBand(80).en).toBe('Clear');
    expect(comfortBand(79).en).toBe('Fair');
    expect(comfortBand(60).en).toBe('Fair');
    expect(comfortBand(59).en).toBe('Heavy');
    expect(comfortBand(39).en).toBe('Poor');
  });
});

describe('air score', () => {
  it('is 100 - mean/2 for one AQI', () => {
    expect(airScoreFromAqi(0)).toBe(100);
    expect(airScoreFromAqi(60)).toBe(70);
    expect(airScoreFromAqi(400)).toBe(0);
  });
  it('averages daily means and ignores empty days', () => {
    const days = [
      day('2026-11-07', 40),
      day('2026-11-08', null),
      day('2026-11-09', 80),
    ];
    expect(airScoreFromDays(days)).toEqual({ score: 70, meanAqi: 60 });
  });
  it('is null with no data', () => {
    expect(airScoreFromDays([])).toBeNull();
    expect(airScoreFromDays([day('2026-11-07', null)])).toBeNull();
  });
  it('builds a daily series', () => {
    expect(dailyScores([day('a', 40), day('b', null), day('c', 100)])).toEqual([
      80, 50,
    ]);
  });
});

describe('peakOfDay / peakLabel', () => {
  const points = [
    pt('2026-11-13T09:00', 55),
    pt('2026-11-13T12:00', 91),
    pt('2026-11-13T15:00', 91),
    pt('2026-11-13T18:00', null),
  ];

  it('finds the first highest hour', () => {
    const peak = peakOfDay(points, new Date(2026, 10, 13, 20));
    expect(peak).toEqual({ aqi: 91, hour: 12, tense: 'past' });
  });
  it('marks a later peak as expected', () => {
    const peak = peakOfDay(points, new Date(2026, 10, 13, 10));
    expect(peak?.tense).toBe('expected');
    expect(peakLabel(peak!)).toBe(
      'AQI is modelled to peak at 91 around 12 PM.',
    );
  });
  it('treats the current hour as past and older days as past', () => {
    expect(peakOfDay(points, new Date(2026, 10, 13, 12))?.tense).toBe('past');
    expect(peakOfDay(points, new Date(2026, 10, 14, 1))?.tense).toBe('past');
  });
  it('words a past peak', () => {
    expect(peakLabel({ aqi: 91, hour: 12, tense: 'past' })).toBe(
      'AQI peaked at 91 around 12 PM.',
    );
  });
  it('returns null without rated points', () => {
    expect(peakOfDay([])).toBeNull();
    expect(peakOfDay([pt('2026-11-13T09:00', null)])).toBeNull();
  });
});

describe('bestDay / worstDay', () => {
  const days = [
    day('2026-11-09', 80, 120),
    day('2026-11-10', 45, 70),
    day('2026-11-11', null),
    day('2026-11-12', 45, 99),
    day('2026-11-13', 90, 120),
  ];
  it('picks the lowest mean, latest on ties', () => {
    const best = bestDay(days);
    expect(best?.index).toBe(3);
    expect(best?.weekday).toBe('Thursday');
  });
  it('picks the highest max, latest on ties', () => {
    const worst = worstDay(days);
    expect(worst?.index).toBe(4);
    expect(worst?.weekday).toBe('Friday');
  });
  it('is null with no rated days', () => {
    expect(bestDay([day('2026-11-09', null)])).toBeNull();
    expect(worstDay([])).toBeNull();
  });
});

describe('bucketHours', () => {
  it('uses each bucket maximum and leaves gaps null', () => {
    const buckets = bucketHours([
      pt('2026-11-13T00:00', 30),
      pt('2026-11-13T02:00', 44),
      pt('2026-11-13T13:00', 80),
    ]);
    expect(buckets).toHaveLength(8);
    expect(buckets[0]).toEqual({ hour: 0, label: '12a', value: 44 });
    expect(buckets[1].value).toBeNull();
    expect(buckets[4]).toEqual({ hour: 12, label: '12p', value: 80 });
  });
});

describe('mean', () => {
  it('averages or returns null', () => {
    expect(mean([2, 4])).toBe(3);
    expect(mean([])).toBeNull();
  });
});

describe('lowOfDay', () => {
  it('finds the first lowest hour', () => {
    expect(
      lowOfDay([
        pt('2026-11-13T03:00', 30),
        pt('2026-11-13T05:00', 30),
        pt('2026-11-13T12:00', 90),
        pt('2026-11-13T13:00', null),
      ]),
    ).toEqual({ aqi: 30, hour: 3 });
  });
  it('is null without data', () => {
    expect(lowOfDay([])).toBeNull();
  });
});

describe('localDateStr / firstFutureBucket', () => {
  it('formats the local date', () => {
    expect(localDateStr(new Date(2026, 0, 5, 23))).toBe('2026-01-05');
  });
  it('marks buckets after the current one as future on today only', () => {
    const points = [pt('2026-11-13T00:00', 40)];
    expect(firstFutureBucket(points, new Date(2026, 10, 13, 10))).toBe(4);
    expect(
      firstFutureBucket(points, new Date(2026, 10, 13, 23)),
    ).toBeUndefined();
    expect(
      firstFutureBucket(points, new Date(2026, 10, 14, 10)),
    ).toBeUndefined();
    expect(firstFutureBucket([], new Date())).toBeUndefined();
  });
});

describe('hourlyValues', () => {
  it('indexes values by local hour with gaps as null', () => {
    const v = hourlyValues([
      pt('2026-11-13T00:00', 30),
      pt('2026-11-13T05:00', 55),
    ]);
    expect(v).toHaveLength(24);
    expect(v[0]).toBe(30);
    expect(v[5]).toBe(55);
    expect(v[6]).toBeNull();
  });
});
