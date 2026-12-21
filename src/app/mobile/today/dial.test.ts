import { describe, expect, it } from 'vitest';
import {
  RISE,
  clamp,
  lerp,
  opacityAt,
  project,
  riseAt,
  rubber,
  scaleAt,
  snapTarget,
  springRate,
  turnAt,
  velocityOf,
} from './dial';

describe('dial look', () => {
  it('draws the centre hour in full and fades the drum out before its far edge', () => {
    expect(opacityAt(0)).toBe(1);
    expect(opacityAt(3)).toBe(0);
    // The visible hours either side stay readable (ink at 62% on the pale page tone is about 5:1).
    expect(opacityAt(1)).toBeGreaterThanOrEqual(0.8);
    expect(opacityAt(2)).toBeGreaterThanOrEqual(0.6);
    for (let a = 0; a < 3; a += 0.25)
      expect(opacityAt(a + 0.25)).toBeLessThanOrEqual(opacityAt(a));
  });

  it('shrinks and lifts hours as they leave the centre, and turns the two sides opposite ways', () => {
    expect(scaleAt(0)).toBe(1);
    expect(scaleAt(2)).toBeLessThan(scaleAt(1));
    expect(riseAt(0)).toBe(RISE);
    expect(riseAt(1)).toBeLessThan(riseAt(0));
    expect(turnAt(1.5)).toBe(-turnAt(-1.5));
    expect(turnAt(40)).toBeLessThanOrEqual(34);
  });

  it('interpolates between its points and stays flat beyond them', () => {
    expect(lerp(0.5, [0, 1], [10, 20])).toBe(15);
    expect(lerp(-3, [0, 1], [10, 20])).toBe(10);
    expect(lerp(9, [0, 1], [10, 20])).toBe(20);
  });
});

describe('release', () => {
  it("projects like UIScrollView's normal deceleration", () => {
    expect(project(0)).toBe(0);
    expect(project(1000)).toBeCloseTo(499, 6);
    expect(project(-1000)).toBeCloseTo(-499, 6);
  });

  it('reads the velocity over the last 100 ms, and zero when the finger rested before lifting', () => {
    const samples = [
      { t: 0, p: 10 },
      { t: 50, p: 10.2 },
      { t: 100, p: 10.6 },
      { t: 150, p: 11.2 },
    ];
    // 0.6 hours over the last 50..150 ms window: 100 ms
    expect(velocityOf(samples, 155)).toBeCloseTo(
      ((11.2 - 10.2) / 100) * 1000,
      6,
    );
    expect(velocityOf(samples, 400)).toBe(0);
    expect(velocityOf([], 10)).toBe(0);
  });

  it('settles on the nearest hour for a slow release and coasts further for a flick, never off the dial', () => {
    expect(snapTarget(14.4, 0)).toBe(14);
    expect(snapTarget(14.6, 0)).toBe(15);
    expect(snapTarget(14, 4)).toBeGreaterThan(14);
    expect(snapTarget(14, -4)).toBeLessThan(14);
    expect(snapTarget(20, 60)).toBe(23);
    expect(snapTarget(3, -60)).toBe(0);
    expect(snapTarget(-0.8, 0)).toBe(0);
  });

  it('gives a long flick a softer spring than a short snap, within bounds', () => {
    expect(springRate(0.4, 0)).toBe(18);
    expect(springRate(8, 16)).toBeLessThan(18);
    expect(springRate(8, 16)).toBeGreaterThanOrEqual(7);
    expect(springRate(20, 3)).toBe(7);
  });
});

describe('rubber band', () => {
  it('is 1:1 inside the dial and resists beyond either end, never past its limit', () => {
    expect(rubber(12)).toBe(12);
    expect(rubber(0)).toBe(0);
    expect(rubber(23)).toBe(23);
    expect(rubber(24)).toBeGreaterThan(23);
    expect(rubber(24)).toBeLessThan(24);
    expect(rubber(40)).toBeLessThan(23 + 1.5);
    expect(rubber(-1)).toBeLessThan(0);
    expect(rubber(-1)).toBeGreaterThan(-1);
    expect(clamp(rubber(-9), -1.5, 0)).toBe(rubber(-9));
  });
});
