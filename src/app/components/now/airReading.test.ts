import { describe, expect, it } from 'vitest';
import { createDemoAir } from '../../lib/air';
import { getAirReading, getSampleAirReading } from './airReading';

describe('sample air reading adapter', () => {
  it('clearly identifies the showcase sample as illustrative', () => {
    const reading = getSampleAirReading();
    expect(reading.state).toBe('fresh');
    expect(reading.aqi).toBe(76);
    expect(reading.source).toContain('Illustrative');
    expect(reading.updatedLabel).toContain('not a live reading');
  });

  it('keeps the stale, offline, and demo states distinct', () => {
    expect(getSampleAirReading('stale').updatedLabel).toContain(
      'illustrative stale',
    );
    expect(getSampleAirReading('offline')).toMatchObject({
      aqi: null,
      confidence: 'Unavailable',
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
    });
  });
});
