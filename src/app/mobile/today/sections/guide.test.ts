import { describe, expect, it } from 'vitest';
import { CAUTION_UP_TO, OK_UP_TO, guideFor, guideLevel } from './guide';

describe('guide cut-offs', () => {
  it('keeps the documented numbers', () => {
    expect(OK_UP_TO).toBe(100);
    expect(CAUTION_UP_TO).toBe(150);
  });
});

describe('guideLevel', () => {
  it('is null without a usable number', () => {
    for (const v of [null, undefined, NaN, Infinity, -Infinity])
      expect(guideLevel(v)).toBeNull();
  });

  it('switches exactly at 100/101 and 150/151', () => {
    expect(guideLevel(0)).toBe('ok');
    expect(guideLevel(100)).toBe('ok');
    expect(guideLevel(101)).toBe('caution');
    expect(guideLevel(150)).toBe('caution');
    expect(guideLevel(151)).toBe('avoid');
    expect(guideLevel(500)).toBe('avoid');
  });

  it('rounds first, so the verdict agrees with the number the hero shows', () => {
    expect(guideLevel(100.4)).toBe('ok'); // hero shows 100
    expect(guideLevel(100.6)).toBe('caution'); // hero shows 101
    expect(guideLevel(150.4)).toBe('caution'); // hero shows 150
    expect(guideLevel(150.6)).toBe('avoid'); // hero shows 151
  });
});

describe('guideFor', () => {
  it('is null without a usable AQI', () => {
    expect(guideFor(null)).toBeNull();
    expect(guideFor(undefined)).toBeNull();
    expect(guideFor(NaN)).toBeNull();
  });

  it('fine up to AQI 100: walk good, windows open, no mask, sensitive groups fine', () => {
    for (const aqi of [0, 40, 90, 100]) {
      expect(guideFor(aqi)).toEqual({
        level: 'ok',
        walk: 'good',
        windows: 'open',
        mask: 'none',
        sensitive: 'fine',
      });
    }
  });

  it('101 to 150: go easy, windows shut, mask optional, sensitive groups take care', () => {
    for (const aqi of [101, 130, 150]) {
      expect(guideFor(aqi)).toEqual({
        level: 'caution',
        walk: 'easy',
        windows: 'shut',
        mask: 'optional',
        sensitive: 'care',
      });
    }
  });

  it('above 150: avoid, windows shut, N95 advised, sensitive groups stay in', () => {
    for (const aqi of [151, 170, 250, 350, 500]) {
      expect(guideFor(aqi)).toEqual({
        level: 'avoid',
        walk: 'avoid',
        windows: 'shut',
        mask: 'n95',
        sensitive: 'stayIn',
      });
    }
  });

  it('closes the windows from 101 (the brief) and asks for N95 only above 150', () => {
    expect(guideFor(100)?.windows).toBe('open');
    expect(guideFor(101)?.windows).toBe('shut');
    expect(guideFor(150)?.mask).not.toBe('n95');
    expect(guideFor(151)?.mask).toBe('n95');
  });
});
