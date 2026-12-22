import { describe, expect, it } from 'vitest';
import {
  indiaBand,
  pollutantId,
  scaleFromSubIndices,
  subIndexToConcentration,
  usAqiFromPm,
} from './cpcb';

describe('sub-index to µg/m³', () => {
  it('hits every PM2.5 breakpoint', () => {
    const si = [0, 50, 100, 200, 300, 400, 500];
    const ug = [0, 30, 60, 90, 120, 250, 380];
    si.forEach((v, i) =>
      expect(subIndexToConcentration('PM2.5', v)).toBe(ug[i]),
    );
  });
  it('hits every PM10 breakpoint', () => {
    const si = [0, 50, 100, 200, 300, 400, 500];
    const ug = [0, 50, 100, 250, 350, 430, 510];
    si.forEach((v, i) =>
      expect(subIndexToConcentration('PM10', v)).toBe(ug[i]),
    );
  });
  it('works PM2.5 sub-index 80 back to 48', () => {
    expect(subIndexToConcentration('PM2.5', 80)).toBe(48);
  });
  it('rejects values outside 0 to 500', () => {
    expect(subIndexToConcentration('PM2.5', -1)).toBeNull();
    expect(subIndexToConcentration('PM10', 501)).toBeNull();
    expect(subIndexToConcentration('PM10', Number.NaN)).toBeNull();
  });
});

describe('US AQI from PM', () => {
  it('hits the PM2.5 band edges', () => {
    expect(usAqiFromPm(9, null)).toBe(50);
    expect(usAqiFromPm(9.1, null)).toBe(51);
    expect(usAqiFromPm(35.4, null)).toBe(100);
    expect(usAqiFromPm(55.4, null)).toBe(150);
    expect(usAqiFromPm(125.4, null)).toBe(200);
    expect(usAqiFromPm(225.4, null)).toBe(300);
    expect(usAqiFromPm(325.4, null)).toBe(500);
    expect(usAqiFromPm(380, null)).toBe(500);
  });
  it('hits the PM10 band edges', () => {
    expect(usAqiFromPm(0, 54)).toBe(50);
    expect(usAqiFromPm(0, 154)).toBe(100);
    expect(usAqiFromPm(0, 254)).toBe(150);
    expect(usAqiFromPm(0, 354)).toBe(200);
    expect(usAqiFromPm(0, 424)).toBe(300);
    expect(usAqiFromPm(0, 604)).toBe(500);
  });
  it('lets the higher pollutant win and needs PM2.5', () => {
    expect(usAqiFromPm(48, 60)).toBe(usAqiFromPm(48, null));
    expect(usAqiFromPm(5, 200)).toBe(123);
    expect(usAqiFromPm(null, 200)).toBeNull();
    expect(usAqiFromPm(null, null)).toBeNull();
  });
});

describe('station scale', () => {
  const pm = (
    pollutant: 'PM2.5' | 'PM10' | 'NO2' | 'CO',
    subIndex: number,
  ) => ({
    pollutant,
    subIndex,
  });
  it('takes the highest sub-index and works the US number from the PM ones', () => {
    const s = scaleFromSubIndices([
      pm('PM2.5', 80),
      pm('PM10', 60),
      pm('NO2', 30),
    ]);
    expect(s).toMatchObject({
      indiaAqi: 80,
      dominant: 'PM2.5',
      pm25: 48,
      pm10: 60,
    });
    expect(s?.usAqi).toBe(usAqiFromPm(48, 60));
  });
  it('keeps India AQI when a gas leads, and never blends it into the US number', () => {
    const s = scaleFromSubIndices([
      pm('PM2.5', 40),
      pm('PM10', 40),
      pm('CO', 150),
    ]);
    expect(s?.indiaAqi).toBe(150);
    expect(s?.dominant).toBe('CO');
    expect(s?.usAqi).toBeLessThan(80);
  });
  it('needs three pollutants including PM', () => {
    expect(scaleFromSubIndices([pm('PM2.5', 80), pm('PM10', 60)])).toBeNull();
    expect(
      scaleFromSubIndices([pm('NO2', 20), pm('CO', 30), pm('NO2', 40)]),
    ).toBeNull();
  });
  it('drops values outside 0 to 500 instead of clamping them', () => {
    expect(
      scaleFromSubIndices([pm('PM2.5', 900), pm('PM10', 60), pm('NO2', 30)]),
    ).toBeNull();
    expect(
      scaleFromSubIndices([
        pm('PM2.5', 80),
        pm('PM10', 60),
        pm('NO2', -5),
        pm('CO', 20),
      ]),
    ).toMatchObject({ indiaAqi: 80 });
  });
});

describe('names and bands', () => {
  it('maps pollutant spellings', () => {
    expect(pollutantId('OZONE')).toBe('O3');
    expect(pollutantId('pm2.5')).toBe('PM2.5');
    expect(pollutantId('xyz')).toBeNull();
  });
  it('uses India bands', () => {
    expect(indiaBand(50)).toBe('good');
    expect(indiaBand(118)).toBe('moderate');
    expect(indiaBand(201)).toBe('poor');
    expect(indiaBand(450)).toBe('severe');
  });
});
