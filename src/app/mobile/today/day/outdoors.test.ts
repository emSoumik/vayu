import { describe, expect, it } from 'vitest';
import {
  actHours,
  actLimits,
  aqiScale,
  stepOf,
  headlineOf,
  maskIsUseless,
  spellAt,
} from './outdoors';
import type { Cause, DayPlan, Stretch } from './plan';

const plan = (
  parts: [number, number, Stretch['level'], number, Cause?][],
): DayPlan => ({
  phase: 'day',
  hours: Array.from({ length: 18 }, (_, i) => ({
    t: i,
    hour: i + 6,
    aqi: parts.find(([a, b]) => i + 6 >= a && i + 6 < b)?.[3] ?? null,
    cause: null,
  })),
  tomorrow: false,
  stretches: parts.map(([from, to, level, peak, cause = 'pm']) => ({
    from,
    to,
    level,
    peak,
    cause,
    lightest: false,
    eases: false,
  })),
  current: 0,
  next: { kind: 'steady' },
  recap: null,
  outlook: null,
  change: null,
});

describe('actLimits', () => {
  it('follows the documented table', () => {
    const scale = aqiScale(260);
    const row = (aqi: number, sensitive = false) => {
      const a = actLimits(scale, sensitive);
      const i = stepOf(aqi, scale.length);
      return [a.walk[i], a.run[i], a.windows[i], a.mask[i]].join('');
    };
    expect(row(50)).toBe('2220');
    expect(row(100)).toBe('2220');
    expect(row(101)).toBe('1001');
    expect(row(150)).toBe('1001');
    expect(row(151)).toBe('0002');
    expect(row(50, true)).toBe('2220');
    expect(row(51, true)).toBe('2120');
    expect(row(101, true)).toBe('1002');
  });

  it('reaches as far as the number needs', () => {
    expect(aqiScale(260).at(-1)).toBe(300);
    expect(aqiScale(301).at(-1)).toBe(500);
    expect(stepOf(0, 30)).toBe(0);
    expect(stepOf(900, 50)).toBe(49);
  });
});

describe('actHours', () => {
  const day = plan([
    [6, 16, 'caution', 138],
    [16, 22, 'avoid', 191, 'ozone'],
    [22, 24, 'caution', 140],
  ]);

  it('changes on the same hours as the lines of the day', () => {
    const { walk } = actHours(day, false);
    expect(walk.join('')).toBe('111111111100000011');
    expect(spellAt(walk, 0)).toEqual({ amount: 1, end: 10, always: false });
    expect(spellAt(walk, 17).end).toBeNull();
  });

  it('never asks for a mask against ozone', () => {
    expect(actHours(day, true).mask.slice(10, 16)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(maskIsUseless(day, 12)).toBe(true);
    expect(maskIsUseless(day, 0)).toBe(false);
  });
});

describe('headlineOf', () => {
  it('says what to plan around from now on', () => {
    expect(headlineOf([1, 1, 0, 0], 0)).toEqual({ kind: 'before', at: 2 });
    expect(headlineOf([0, 0, 1, 1], 0)).toEqual({ kind: 'wait', at: 2 });
    expect(headlineOf([1, 1, 2, 2], 0)).toEqual({ kind: 'cleaner', at: 2 });
    expect(headlineOf([2, 2, 0, 0], 2)).toEqual({ kind: 'stay' });
    expect(headlineOf([1, 1], 0)).toEqual({ kind: 'gentle' });
    expect(headlineOf([2, 2], 0)).toEqual({ kind: 'good' });
  });
});
