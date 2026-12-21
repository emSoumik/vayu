import { describe, expect, it } from 'vitest';
import {
  createDemoAir,
  type AirHistory,
  type AirQualityReading,
} from '../../lib/air';
import {
  getAirReading,
  getSampleAirReading,
  trendFromHistory,
} from './airReading';

describe('sample air reading adapter', () => {
  it('clearly identifies the showcase sample as illustrative', () => {
    const reading = getSampleAirReading();
    expect(reading.state).toBe('fresh');
    expect(reading.aqi).toBe(76);
    expect(reading.source).toContain('Illustrative');
    expect(reading.updatedLabel).toContain('not a live reading');
    expect(reading.trend).toEqual([]);
  });

  it('keeps the stale, offline, and demo states distinct', () => {
    expect(getSampleAirReading('stale').updatedLabel).toContain(
      'illustrative stale',
    );
    expect(getSampleAirReading('offline')).toMatchObject({
      aqi: null,
      confidence: 'Unavailable',
      trend: [],
    });
    expect(getSampleAirReading('demo').source).toContain('Illustrative');
  });

  it('never presents an offline provider result as fresh', () => {
    const result = {
      reading: createDemoAir(),
      status: 'Demo air data' as const,
    };
    expect(getAirReading(result, false)).toMatchObject({
      state: 'offline',
      source: 'Illustrative Bengaluru fixture',
      observedAt: null,
      confidence: 'Unavailable',
      trend: [],
    });
  });

  it('sets observedAt to provider.modelledAt ?? null and reflects confidence correctly', () => {
    const demo = createDemoAir();
    const demoResult = { reading: demo, status: 'Demo air data' as const };
    const readingDemo = getAirReading(demoResult, true);
    expect(readingDemo.observedAt).toBeNull();
    expect(readingDemo.confidence).toBe('Unavailable');

    const liveReading: AirQualityReading = {
      ...demo,
      source: 'live',
      fetchedAt: '2026-11-17T13:00:00Z',
      modelledAt: '2026-11-17T12:00:00Z',
      usAqi: 45,
    };
    const liveResult = {
      reading: liveReading,
      status: 'Live air data' as const,
    };
    const readingLive = getAirReading(liveResult, true);
    expect(readingLive.observedAt).toBe('2026-11-17T12:00:00Z');
    expect(readingLive.confidence).toBe('Medium');

    const nullAqiReading: AirQualityReading = {
      ...liveReading,
      usAqi: null,
      europeanAqi: null,
    };
    const readingNullAqi = getAirReading(
      { reading: nullAqiReading, status: 'Live air data' },
      true,
    );
    expect(readingNullAqi.confidence).toBe('Unavailable');

    const offlineLive = getAirReading(liveResult, false);
    expect(offlineLive.confidence).toBe('Unavailable');
  });

  it('sources trend from history using trendFromHistory', () => {
    expect(trendFromHistory(null)).toEqual([]);
    expect(trendFromHistory([])).toEqual([]);

    const mockHistory: AirHistory = {
      location: { latitude: 12.97, longitude: 77.59 },
      fetchedAt: '2026-11-17T13:00:00Z',
      source: 'live',
      hourly: [],
      today: [
        { time: '2026-11-17T08:00', usAqi: 35.2, pm25: 12 },
        { time: '2026-11-17T09:00', usAqi: 48.7, pm25: 18 },
        { time: '2026-11-17T10:00', usAqi: null, pm25: null },
        { time: '2026-11-17T11:00', usAqi: 62.1, pm25: 25 },
      ],
      days: [],
    };

    const trend = trendFromHistory(mockHistory);
    expect(trend).toEqual([
      { time: '08', aqi: 35 },
      { time: '09', aqi: 49 },
      { time: '11', aqi: 62 },
    ]);

    const liveReading: AirQualityReading = {
      ...createDemoAir(),
      source: 'live',
      modelledAt: '2026-11-17T12:00:00Z',
      usAqi: 50,
    };
    const res = getAirReading(
      { reading: liveReading, status: 'Live air data' },
      true,
      mockHistory,
    );
    expect(res.trend).toEqual([
      { time: '08', aqi: 35 },
      { time: '09', aqi: 49 },
      { time: '11', aqi: 62 },
    ]);
  });

  it('preserves genuine 0 pollutant values and distinguishes them from null/missing', () => {
    const readingWithZeroAndNull: AirQualityReading = {
      ...createDemoAir(),
      source: 'live',
      pollutants: {
        ...createDemoAir().pollutants,
        pm2_5: 0,
        pm10: null,
        nitrogenDioxide: 15,
        ozone: null,
      },
    };
    const reading = getAirReading(
      { reading: readingWithZeroAndNull, status: 'Live air data' },
      true,
    );

    const pm25 = reading.pollutants.find((p) => p.id === 'pm25');
    const pm10 = reading.pollutants.find((p) => p.id === 'pm10');
    const no2 = reading.pollutants.find((p) => p.id === 'no2');
    const o3 = reading.pollutants.find((p) => p.id === 'o3');

    expect(pm25?.value).toBe(0);
    expect(pm10?.value).toBeNull();
    expect(no2?.value).toBe(15);
    expect(o3?.value).toBeNull();
  });
});
