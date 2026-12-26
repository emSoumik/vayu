import { describe, expect, it } from 'vitest';
import { CAUTION_UP_TO, OK_UP_TO, guideLevel } from './guide';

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
