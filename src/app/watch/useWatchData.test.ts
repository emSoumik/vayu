import { describe, expect, it } from 'vitest';
import { getSampleAirReading } from '../components/now/airReading';
import type { WatchHandoff } from './lib/handoff';
import {
  alertForAqi,
  mapAir,
  mapHandoff,
  sampleVitalsAt,
  isLiveAir,
} from './useWatchData';

describe('mapAir', () => {
  it('reports loading without inventing an AQI', () => {
    expect(mapAir(null)).toMatchObject({
      aqi: null,
      status: 'loading',
      pollutants: [],
    });
  });

  it('maps a fresh modelled reading and keeps the provenance label', () => {
    const air = mapAir({
      ...getSampleAirReading('fresh'),
      state: 'fresh',
      aqi: 83.4,
    });
    expect(air).toMatchObject({
      aqi: 83,
      status: 'modelled',
      statusLabel: 'Modelled',
    });
    expect(isLiveAir(air)).toBe(true);
    expect(air.pollutants.map((p) => p.id)).toEqual([
      'pm25',
      'pm10',
      'no2',
      'o3',
    ]);
  });

  it('never treats cached, offline or demo values as live', () => {
    for (const [state, status] of [
      ['stale', 'cached'],
      ['offline', 'offline'],
      ['demo', 'demo'],
    ] as const) {
      const air = mapAir({ ...getSampleAirReading('fresh'), state, aqi: 120 });
      expect(air.status).toBe(status);
      expect(isLiveAir(air)).toBe(false);
    }
  });

  it('reports no data when the reading has no AQI and nulls missing pollutants while preserving zero', () => {
    const base = getSampleAirReading('fresh');
    const air = mapAir({
      ...base,
      aqi: null,
      pollutants: [
        { ...base.pollutants[0], value: null },
        { ...base.pollutants[1], value: 0 },
      ],
    });
    expect(air).toMatchObject({ aqi: null, status: 'unavailable' });
    expect(air.pollutants[0].value).toBeNull();
    expect(air.pollutants[1].value).toBe(0);
  });
});

const handoff: WatchHandoff = {
  routeId: 'park',
  name: 'Park-side streets',
  durationMinutes: 29,
  distanceKm: 6.9,
  pm25: 18.4,
  sourceMix: 'observed',
  confidence: 'high',
  origin: { name: 'Indiranagar', latitude: 12.97, longitude: 77.64 },
  destination: { name: 'Cubbon Park', latitude: 12.97, longitude: 77.59 },
  sentAt: '2026-08-13T05:12:00.000Z',
};

describe('mapHandoff', () => {
  it('returns null when the phone has not sent a route', () => {
    expect(mapHandoff(null)).toBeNull();
  });

  it('maps a rated route with rounded PM2.5 and plain-language provenance', () => {
    expect(mapHandoff(handoff)).toMatchObject({
      id: 'park',
      minutes: 29,
      km: 6.9,
      pm25: 18,
      sourceLabel: 'Observed monitors',
      confidenceLabel: 'High confidence',
      from: 'Indiranagar',
      to: 'Cubbon Park',
    });
  });

  it('keeps an unrated route unrated even if a stray number is present', () => {
    const card = mapHandoff({
      ...handoff,
      pm25: 22,
      sourceMix: 'unrated',
      confidence: 'unrated',
    });
    expect(card?.pm25).toBeNull();
    expect(card?.sourceLabel).toBe('Unrated');
  });
});

describe('sampleVitalsAt', () => {
  it('stays inside plausible sample ranges over time and is deterministic', () => {
    for (let s = 0; s < 3600; s += 5) {
      const v = sampleVitalsAt(s, 80);
      expect(v.breath).toBeGreaterThanOrEqual(15);
      expect(v.breath).toBeLessThanOrEqual(19);
      expect(v.spo2).toBeGreaterThanOrEqual(96);
      expect(v.spo2).toBeLessThanOrEqual(99);
    }
    expect(sampleVitalsAt(100, 80)).toEqual(sampleVitalsAt(100, 80));
  });

  it('has no comfort score until a real AQI exists', () => {
    expect(sampleVitalsAt(0, null).comfort).toBeNull();
    expect(sampleVitalsAt(0, 40).comfort).toBeTypeOf('number');
  });
});

describe('alertForAqi', () => {
  it('fires aqi on the first reading at or above the level, and on an upward crossing', () => {
    expect(alertForAqi(null, 120, 100)).toBe('aqi');
    expect(alertForAqi(80, 101, 100)).toBe('aqi');
  });

  it('does not repeat while the air stays above the level', () => {
    expect(alertForAqi(110, 130, 100)).toBeNull();
  });

  it('respects the chosen level', () => {
    expect(alertForAqi(90, 120, 150)).toBeNull();
    expect(alertForAqi(140, 160, 150)).toBe('aqi');
  });

  it('fires clean only when air improves into the Good band, never on first load', () => {
    expect(alertForAqi(60, 45, 100)).toBe('clean');
    expect(alertForAqi(null, 30, 100)).toBeNull();
    expect(alertForAqi(40, 35, 100)).toBeNull();
  });

  it('does nothing without a value', () => {
    expect(alertForAqi(120, null, 100)).toBeNull();
  });
});
