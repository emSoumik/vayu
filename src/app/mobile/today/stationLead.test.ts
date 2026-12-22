import { describe, expect, it } from 'vitest';
import type { StationReading } from '../../../shared/control';
import { stationLead } from './stationLead';

const station = (usAqi: number | null): StationReading => ({
  name: 'Lodhi Road, Delhi - IITM',
  latitude: 28.59,
  longitude: 77.22,
  distanceKm: 3,
  measuredAt: '2026-12-22T13:30:00.000Z',
  indiaAqi: 247,
  dominant: 'PM2.5',
  usAqi,
  pm25: 100,
  pm10: 150,
});
const base = { lead: true, live: true };

describe('stationLead', () => {
  it('leads with the station when it is close to the model', () => {
    expect(stationLead({ ...base, station: station(110), model: 105 })).toEqual(
      { aqi: 110, disagree: false },
    );
  });
  it('flags a gap over 15 points', () => {
    expect(
      stationLead({ ...base, station: station(180), model: 150 }).disagree,
    ).toBe(true);
  });
  it('flags different bands even when close', () => {
    expect(
      stationLead({ ...base, station: station(102), model: 98 }).disagree,
    ).toBe(true);
  });
  it('does not flag a small gap inside one band', () => {
    expect(
      stationLead({ ...base, station: station(140), model: 130 }).disagree,
    ).toBe(false);
  });
  it('never leads without a station, a US number, a live model or the switch', () => {
    expect(stationLead({ ...base, station: null, model: 100 }).aqi).toBeNull();
    expect(
      stationLead({ ...base, station: station(null), model: 100 }).aqi,
    ).toBeNull();
    expect(
      stationLead({ ...base, live: false, station: station(110), model: 100 })
        .aqi,
    ).toBeNull();
    expect(
      stationLead({ ...base, lead: false, station: station(110), model: 100 })
        .aqi,
    ).toBeNull();
    expect(
      stationLead({ ...base, station: station(110), model: null }).aqi,
    ).toBeNull();
  });
});
