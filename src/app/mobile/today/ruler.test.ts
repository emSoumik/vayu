import { describe, expect, it } from 'vitest';
import {
  LAST,
  LENS_REACH,
  PITCH,
  glyphs,
  hourAtX,
  lensAt,
  rollDir,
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
});

describe('position and hour mapping', () => {
  it('rounds taps to a whole hour and clamps to the ruler', () => {
    expect(hourAtX(200, 10.2, 200)).toBe(10);
    expect(hourAtX(200 + PITCH, 10, 200)).toBe(11);
    expect(hourAtX(-5000, 10, 200)).toBe(0);
    expect(hourAtX(5000, 10, 200)).toBe(LAST);
  });
});

describe('readout', () => {
  it('rolls up when the value grows, down when it falls, none when equal', () => {
    expect(rollDir(3, 4)).toBe(1);
    expect(rollDir(4, 3)).toBe(-1);
    expect(rollDir(4, 4)).toBe(0);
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
