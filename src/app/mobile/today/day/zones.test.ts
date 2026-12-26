import { nowLines } from './words';
import { describe, expect, it } from 'vitest';
import { heightIn, hourZone, zoneCause, zoneOf, zoneSpans } from './zones';
import type { Cause, DayPlan, Stretch } from './plan';

const planOf = (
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

describe('zoneOf', () => {
  it('turns at 50, 100 and 150', () => {
    expect([0, 50, 51, 100, 101, 150, 151, 500].map(zoneOf)).toEqual([
      0, 0, 1, 1, 2, 2, 3, 3,
    ]);
  });

  it('places a number inside its zone, never outside it', () => {
    expect(heightIn(125)).toBe(0.5);
    expect(heightIn(0)).toBe(0);
    expect(heightIn(900)).toBe(1);
  });
});

describe('zoneSpans', () => {
  const day = planOf([
    [6, 16, 'caution', 138],
    [16, 22, 'avoid', 191, 'ozone'],
    [22, 24, 'caution', 140],
  ]);

  it('changes on the same hours as the lines of the day', () => {
    const spans = zoneSpans(day, 8);
    expect(spans[3]).toEqual([{ from: 16, to: 22, begun: false, last: false }]);
    expect(spans[2]).toEqual([
      { from: 14, to: 16, begun: true, last: false },
      { from: 22, to: 24, begun: false, last: true },
    ]);
    expect(spans[0]).toEqual([]);
  });

  it('knows ozone from particles, and splits clean air at 50', () => {
    expect(zoneCause(day, 3, 0)).toBe('ozone');
    expect(zoneCause(day, 2, 0)).toBe('pm');
    expect(zoneCause(day, 0, 0)).toBeNull();
    const clean = planOf([
      [6, 12, 'ok', 40],
      [12, 24, 'ok', 80],
    ]);
    expect(hourZone(clean, 0)).toBe(0);
    expect(hourZone(clean, 6)).toBe(1);
  });
});

describe('what is true right now', () => {
  const say = (k: string, v?: Record<string, unknown>) =>
    v ? `${k} ${Object.values(v).join(' ')}` : k;
  const titles = (aqi: number) =>
    nowLines(aqi, 14, say, say).map((l) => l.title);
  it('adds how far the air is past a limit only once it is past one', () => {
    expect(titles(42)).toEqual(['*nowOk*', '*sensitive*']);
    expect(titles(120)).toEqual([
      '*nowCaution*',
      '*sensitive*',
      '*overRun 20*',
    ]);
    expect(titles(265)).toEqual([
      '*nowAvoid*',
      '*sensitive*',
      '*overWalk 115*',
    ]);
  });
});
