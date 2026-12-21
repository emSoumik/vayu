import { describe, expect, it } from 'vitest';
import {
  LAST,
  LENS_REACH,
  PITCH,
  QUARTER,
  REST_SCALE,
  TICKS,
  TICK_MAX,
  TICK_MIN,
  glyphs,
  hourAtX,
  lensAt,
  onInk,
  posAtX,
  readoutText,
  rollDir,
  tickAlpha,
  tickHeight,
  tickX,
  visibleTicks,
} from './ruler';

describe('lens', () => {
  it('peaks at the needle and bottoms out at the reach', () => {
    expect(lensAt(0)).toBe(1);
    expect(lensAt(LENS_REACH)).toBeCloseTo(0, 10);
    expect(lensAt(LENS_REACH * 3)).toBeCloseTo(0, 10);
  });
  it('is symmetric and monotone away from the needle', () => {
    for (const d of [3, 20, 80, 150]) expect(lensAt(-d)).toBe(lensAt(d));
    let prev = lensAt(0);
    for (let d = 5; d <= LENS_REACH; d += 5) {
      const v = lensAt(d);
      expect(v).toBeLessThanOrEqual(prev);
      prev = v;
    }
  });
  it('tick height spans TICK_MAX to TICK_MIN while dragging', () => {
    expect(tickHeight(0)).toBeCloseTo(TICK_MAX);
    expect(tickHeight(LENS_REACH)).toBeCloseTo(TICK_MIN);
    expect(tickHeight(-40)).toBe(tickHeight(40));
  });
  it('rests at REST_SCALE of the dragging height, blending with active', () => {
    expect(tickHeight(0, 0)).toBeCloseTo(TICK_MAX * REST_SCALE);
    expect(tickHeight(50, 0)).toBeCloseTo(tickHeight(50, 1) * REST_SCALE);
    const mid = tickHeight(50, 0.5);
    expect(mid).toBeGreaterThan(tickHeight(50, 0));
    expect(mid).toBeLessThan(tickHeight(50, 1));
  });
  it('alpha is stronger for hour ticks and fades with distance', () => {
    expect(tickAlpha(0, true)).toBeCloseTo(0.56);
    expect(tickAlpha(0, false)).toBeCloseTo(0.34);
    expect(tickAlpha(60, true)).toBeGreaterThan(tickAlpha(60, false));
    expect(tickAlpha(LENS_REACH, true)).toBeLessThan(tickAlpha(0, true));
    expect(tickAlpha(LENS_REACH, true)).toBeGreaterThan(0);
    expect(tickAlpha(-60, false)).toBe(tickAlpha(60, false));
  });
});

describe('position and hour mapping', () => {
  it('has four ticks per hour over 24 hours', () => {
    expect(QUARTER * 4).toBe(PITCH);
    expect(TICKS).toBe(96);
    expect(LAST).toBe(23);
  });
  it('puts the tick under the needle at cx', () => {
    expect(tickX(56, 14, 200)).toBe(200);
    expect(tickX(57, 14, 200)).toBe(200 + QUARTER);
    expect(tickX(55, 14, 200)).toBe(200 - QUARTER);
  });
  it('maps x to hour and back', () => {
    expect(posAtX(200, 7.5, 200)).toBe(7.5);
    expect(posAtX(200 + PITCH, 7, 200)).toBe(8);
    const x = tickX(30, 9.25, 187);
    expect(posAtX(x, 9.25, 187)).toBeCloseTo(7.5);
  });
  it('rounds taps to a whole hour and clamps to the ruler', () => {
    expect(hourAtX(200, 10.2, 200)).toBe(10);
    expect(hourAtX(200 + PITCH, 10, 200)).toBe(11);
    expect(hourAtX(-5000, 10, 200)).toBe(0);
    expect(hourAtX(5000, 10, 200)).toBe(LAST);
  });
});

describe('visibleTicks', () => {
  it('covers the width around the needle with a margin', () => {
    const [a, b] = visibleTicks(12, 400);
    const c = 48;
    expect(a).toBeLessThan(c - 200 / QUARTER);
    expect(b).toBeGreaterThan(c + 200 / QUARTER);
  });
  it('stays within 0..95', () => {
    for (const pos of [-3, 0, 0.5, 12, 23, 26]) {
      const [a, b] = visibleTicks(pos, 430);
      expect(a).toBeGreaterThanOrEqual(0);
      expect(b).toBeLessThanOrEqual(TICKS - 1);
    }
    expect(visibleTicks(0, 400)[0]).toBe(0);
    expect(visibleTicks(23, 400)[1]).toBe(TICKS - 1);
  });
});

describe('readout', () => {
  it('rolls up when the value grows, down when it falls, none when equal', () => {
    expect(rollDir(3, 4)).toBe(1);
    expect(rollDir(4, 3)).toBe(-1);
    expect(rollDir(4, 4)).toBe(0);
  });
  const label = (h: number) => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`;
  it('says Now on the current hour and the clock label elsewhere', () => {
    expect(readoutText(14, 14, 'Now', label)).toBe('Now');
    expect(readoutText(7, 14, 'Now', label)).toBe('7 am');
    expect(readoutText(0, 14, 'Now', label)).toBe('12 am');
  });
  it('splits a label into digits and suffix runs, keyed from the right', () => {
    const g = glyphs('7 am', false);
    expect(g.map((x) => x.text)).toEqual(['7', ' am']);
    expect(g.map((x) => x.digit)).toEqual([true, false]);
    expect(new Set(g.map((x) => x.key)).size).toBe(g.length);
  });
  it('keeps the units digit and suffix keys when the label grows', () => {
    const a = glyphs('9 am', false);
    const b = glyphs('10 am', false);
    expect(b.map((x) => x.text)).toEqual(['1', '0', ' am']);
    expect(b[2].key).toBe(a[1].key);
    expect(b[1].key).toBe(a[0].key);
  });
  it('treats Now as one piece keyed apart from clocks', () => {
    const g = glyphs('Now', true);
    expect(g).toEqual([{ key: 'now', text: 'Now', digit: false }]);
    expect(glyphs('7 am', false).some((x) => x.key === 'now')).toBe(false);
  });
});

describe('onInk', () => {
  const dark = '#111111';
  it('picks dark text on a light ink', () => {
    expect(onInk('#ffffff', dark)).toBe(dark);
    expect(onInk('rgb(240, 240, 235)', dark)).toBe(dark);
  });
  it('picks white on a dark ink', () => {
    expect(onInk('#101820', dark)).toBe('#FFFFFF');
    expect(onInk('rgb(10, 20, 30)', dark)).toBe('#FFFFFF');
    expect(onInk('#000000', dark, '#fafafa')).toBe('#fafafa');
  });
  it('falls back to the light colour when unparseable', () => {
    expect(onInk('nonsense', dark)).toBe('#FFFFFF');
    expect(onInk('', dark)).toBe('#FFFFFF');
  });
});
