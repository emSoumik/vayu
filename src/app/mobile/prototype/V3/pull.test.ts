import { describe, expect, it } from 'vitest';
import { ARM, REACH, fadeOf, fillOf, isArmed, stretch } from './pull';

describe('pull stretch', () => {
  it('does nothing for a finger that has not moved down', () => {
    expect(stretch(0)).toBe(0);
    expect(stretch(-30)).toBe(0);
    expect(stretch(Number.NaN)).toBe(0);
  });

  it('follows the finger closely at first, then resists more and more', () => {
    expect(stretch(10)).toBeGreaterThan(6.5);
    expect(stretch(10)).toBeLessThan(7);
    const a = stretch(60) - stretch(0);
    const b = stretch(120) - stretch(60);
    const c = stretch(180) - stretch(120);
    expect(b).toBeLessThan(a);
    expect(c).toBeLessThan(b);
  });

  it('never stretches past its reach, however far the finger goes', () => {
    expect(stretch(5000)).toBeLessThanOrEqual(REACH);
    expect(stretch(1e6)).toBeLessThanOrEqual(REACH);
  });

  it('arms after about 140 px of finger travel, not before', () => {
    expect(isArmed(stretch(100))).toBe(false);
    expect(isArmed(stretch(145))).toBe(true);
    expect(stretch(140)).toBeGreaterThanOrEqual(ARM);
  });
});

describe('pull indicator', () => {
  it('fills with the stretch and is full at the threshold', () => {
    expect(fillOf(0)).toBe(0);
    expect(fillOf(ARM / 2)).toBeCloseTo(0.5, 6);
    expect(fillOf(ARM)).toBe(1);
    expect(fillOf(ARM * 3)).toBe(1);
  });

  it('stays hidden under the status bar and is fully visible by 42 px', () => {
    expect(fadeOf(0)).toBe(0);
    expect(fadeOf(18)).toBe(0);
    expect(fadeOf(30)).toBeCloseTo(0.5, 6);
    expect(fadeOf(42)).toBe(1);
    expect(fadeOf(200)).toBe(1);
  });
});
