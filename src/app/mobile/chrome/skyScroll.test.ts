import { describe, expect, it } from 'vitest';
import { EDGE_SPAN, edgeOpacity, skyOffset, smooth } from './skyScroll';

describe('smooth', () => {
  it('is 0 before, 1 after, 0.5 in the middle, and never leaves 0..1', () => {
    expect(smooth(-50, 0, 100)).toBe(0);
    expect(smooth(0, 0, 100)).toBe(0);
    expect(smooth(50, 0, 100)).toBe(0.5);
    expect(smooth(100, 0, 100)).toBe(1);
    expect(smooth(900, 0, 100)).toBe(1);
  });
});

describe('the sky rides up with the page', () => {
  it('moves 1:1 with the scroll of Today', () => {
    expect(skyOffset(0)).toBeCloseTo(0);
    expect(skyOffset(120)).toBe(-120);
    expect(skyOffset(640)).toBe(-640);
  });
  it('is never pushed down by rubber-banding (negative scroll clamps to 0)', () => {
    expect(skyOffset(-40)).toBeCloseTo(0);
  });
  it('is untouched when Today is not the active tab (gate 0), and eases with the gate', () => {
    expect(skyOffset(400, 0)).toBeCloseTo(0);
    expect(skyOffset(400, 0.5)).toBe(-200);
  });
});

describe('top fade (status bar)', () => {
  it('stays off until the hero has left, then reaches 1 within EDGE_SPAN px', () => {
    expect(edgeOpacity(300, 440)).toBe(0);
    expect(edgeOpacity(440, 440)).toBe(0);
    expect(edgeOpacity(440 + EDGE_SPAN, 440)).toBe(1);
    expect(edgeOpacity(440 + EDGE_SPAN / 2, 440)).toBeCloseTo(0.5);
  });
  it('is off on other tabs', () => {
    expect(edgeOpacity(900, 440, 0)).toBe(0);
  });
});
