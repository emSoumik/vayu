import { describe, expect, it } from 'vitest';
import {
  areaName,
  mean,
  pollutantHue,
  provenanceOf,
  weekdayLong,
  weekdayShort,
} from './summary';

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

describe('mean', () => {
  it('averages or returns null', () => {
    expect(mean([2, 4])).toBe(3);
    expect(mean([])).toBeNull();
  });
});
