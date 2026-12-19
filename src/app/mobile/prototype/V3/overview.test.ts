import { describe, expect, it } from 'vitest';
import { PITCH, VEIL, VEIL_EASE, emphasis, rimPath, spotOf, splitLabel, visibleHours, wheelOf } from './overview';

const SPEC = { radius: 620, pitch: PITCH, spotY: 54 };
const W = 430;

describe('wheelOf', () => {
  it('hangs the circle from above the spot: its centre is over the middle, one radius higher', () => {
    const w = wheelOf(W, SPEC);
    expect(w.cx).toBe(W / 2);
    expect(w.cy).toBeCloseTo(SPEC.spotY - SPEC.radius, 6);
    expect(w.r).toBe(SPEC.radius);
  });

  it('turns by the pitch over the radius from one hour to the next', () => {
    const w = wheelOf(W, SPEC);
    expect(w.step).toBeCloseTo(SPEC.pitch / SPEC.radius, 9);
  });

  it('survives a zero width and a zero radius', () => {
    const w = wheelOf(0, { radius: 0, pitch: 40, spotY: 10 });
    expect(Number.isFinite(w.cx) && Number.isFinite(w.cy) && Number.isFinite(w.step)).toBe(true);
    expect(w.r).toBeGreaterThan(0);
  });
});

describe('spotOf', () => {
  const w = wheelOf(W, SPEC);

  it('puts the selected hour at the bottom centre, upright', () => {
    const s = spotOf(w, 0);
    expect(s.x).toBeCloseTo(W / 2, 6);
    expect(s.y).toBeCloseTo(SPEC.spotY, 6);
    expect(s.deg).toBeCloseTo(0, 9);
  });

  it('is a bowl: mirrored about the centre line, and every other hour is higher than the selected one', () => {
    for (const d of [0.5, 1, 2, 5, 9]) {
      const a = spotOf(w, d);
      const b = spotOf(w, -d);
      expect(a.y).toBeCloseTo(b.y, 6);
      expect(a.x - W / 2).toBeCloseTo(W / 2 - b.x, 6);
      expect(a.y).toBeLessThan(SPEC.spotY);
      expect(a.deg).toBeCloseTo(-b.deg, 9);
    }
  });

  it('rises with the distance from the spot, and runs left to right with the hours', () => {
    let y = SPEC.spotY;
    let x = W / 2;
    for (let d = 1; d <= 8; d++) {
      const s = spotOf(w, d);
      expect(s.y).toBeLessThan(y);
      expect(s.x).toBeGreaterThan(x);
      y = s.y;
      x = s.x;
    }
  });

  it('leans outward on both sides like a dial face: later hours turn anticlockwise, earlier ones clockwise, by the angle they are round the circle', () => {
    const right = spotOf(w, 4);
    const left = spotOf(w, -4);
    expect(right.deg).toBeLessThan(0);
    expect(left.deg).toBeGreaterThan(0);
    expect(left.deg).toBeCloseTo(((4 * w.step) * 180) / Math.PI, 9);
  });

  it('keeps hours one pitch apart along the rim (the chord is within a hair of the arc)', () => {
    const a = spotOf(w, 3);
    const b = spotOf(w, 4);
    expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeCloseTo(PITCH, 0);
  });

  it('moves a dot by about one pitch per hour near the spot, which is the distance a drag measures it in (so a dot stays under the finger)', () => {
    const a = spotOf(w, 0);
    const b = spotOf(w, 1);
    expect(b.x - a.x).toBeGreaterThan(PITCH * 0.99);
    expect(b.x - a.x).toBeLessThanOrEqual(PITCH);
  });

  it('puts a label further out on the same radial line: always exactly that far from the centre', () => {
    for (const d of [-6, -1, 0, 0.4, 3, 7]) {
      const s = spotOf(w, d, w.r + 20);
      expect(Math.hypot(s.x - w.cx, s.y - w.cy)).toBeCloseTo(w.r + 20, 6);
      const rim = spotOf(w, d);
      expect(s.deg).toBeCloseTo(rim.deg, 9);
    }
  });

  it('moves smoothly with the position, with no jump at an hour boundary', () => {
    const a = spotOf(w, 0.4999);
    const b = spotOf(w, 0.5001);
    expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(0.02);
  });
});

describe('emphasis', () => {
  it('is full on the spot and gone a whole hour away (and beyond)', () => {
    expect(emphasis(0)).toBe(1);
    expect(emphasis(1)).toBe(0);
    expect(emphasis(-1)).toBe(0);
    expect(emphasis(3.7)).toBe(0);
  });

  it('is symmetric, falls steadily with the distance, and is half way at half an hour', () => {
    expect(emphasis(0.5)).toBeCloseTo(0.5, 9);
    let last = 1;
    for (let d = 0.05; d <= 1; d += 0.05) {
      expect(emphasis(d)).toBeCloseTo(emphasis(-d), 12);
      expect(emphasis(d)).toBeLessThanOrEqual(last + 1e-12);
      last = emphasis(d);
    }
  });

  it('eases in and out of the spot (no kink at either end)', () => {
    expect(1 - emphasis(0.02)).toBeLessThan(0.002);
    expect(emphasis(0.98)).toBeLessThan(0.002);
  });
});

describe('rimPath', () => {
  const w = wheelOf(W, SPEC);
  const nums = (d: string) => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

  it('is one arc through the spot, as wide as asked and level at both ends', () => {
    const [x0, y0, rx, ry, , , , x1, y1] = nums(rimPath(w, 239));
    expect(x0).toBeCloseTo(W / 2 - 239, 0);
    expect(x1).toBeCloseTo(W / 2 + 239, 0);
    expect(y0).toBeCloseTo(y1, 6);
    expect(rx).toBe(SPEC.radius);
    expect(ry).toBe(SPEC.radius);
  });

  it('has its ends above the spot: the middle of the arc is the lowest point', () => {
    const [, y0] = nums(rimPath(w, 200));
    expect(y0).toBeLessThan(SPEC.spotY);
  });

  it('cannot reach further than the circle is wide', () => {
    expect(() => rimPath(w, 1e6)).not.toThrow();
    expect(rimPath(w, 1e6)).not.toContain('NaN');
  });
});

describe('visibleHours', () => {
  it('is the hours that can be on screen around the centre, with one to spare', () => {
    const hs = visibleHours(12, W, SPEC.pitch);
    expect(hs).toContain(12);
    expect(hs[0]).toBeLessThanOrEqual(12 - Math.ceil(W / 2 / SPEC.pitch));
    expect(hs[hs.length - 1]).toBeGreaterThanOrEqual(12 + Math.ceil(W / 2 / SPEC.pitch));
    expect(hs.length % 2).toBe(1);
  });

  it('stays inside the day, in order, and never repeats an hour', () => {
    for (const c of [0, 1, 11, 22, 23]) {
      const hs = visibleHours(c, W, SPEC.pitch);
      expect(hs.every((h) => h >= 0 && h <= 23)).toBe(true);
      expect(hs).toEqual([...hs].sort((a, b) => a - b));
      expect(new Set(hs).size).toBe(hs.length);
      expect(hs).toContain(c);
    }
  });

  it('covers the whole day on a very wide screen', () => {
    expect(visibleHours(12, 2000, SPEC.pitch)).toHaveLength(24);
  });
});

describe('splitLabel', () => {
  it('splits a clock label into the number that is drawn big and the rest', () => {
    expect(splitLabel('8 am')).toEqual({ main: '8', suffix: 'am' });
    expect(splitLabel('12 pm')).toEqual({ main: '12', suffix: 'pm' });
  });

  it('drops the ":00" of a 24-hour label, which says nothing the number does not', () => {
    expect(splitLabel('08:00')).toEqual({ main: '08', suffix: '' });
    expect(splitLabel('23:00')).toEqual({ main: '23', suffix: '' });
  });

  it('keeps a word whole', () => {
    expect(splitLabel('Now')).toEqual({ main: 'Now', suffix: '' });
    expect(splitLabel('')).toEqual({ main: '', suffix: '' });
  });
});

describe('VEIL', () => {
  it('comes in within a quarter second and goes in about a third, after a short hold', () => {
    expect(VEIL.in).toBeGreaterThanOrEqual(0.2);
    expect(VEIL.in).toBeLessThanOrEqual(0.26);
    expect(VEIL.out).toBeGreaterThanOrEqual(0.3);
    expect(VEIL.out).toBeLessThanOrEqual(0.4);
    expect(VEIL.hold).toBeGreaterThan(0);
    expect(VEIL.hold).toBeLessThanOrEqual(0.4);
  });

  it('moves the dial\'s own hours out before the wheel is fully in, and back only once the wheel is nearly gone', () => {
    expect(VEIL.strip.out).toBeLessThan(VEIL.in);
    expect(VEIL.strip.lag).toBeLessThan(VEIL.strip.out);
    // the wheel starts to leave at 0 and is done at VEIL.out; the dial's hours start to return inside that window, late in it
    expect(VEIL.strip.back).toBeGreaterThan(VEIL.out * 0.3);
    expect(VEIL.strip.back).toBeLessThan(VEIL.out);
  });

  it('has an exit curve that starts gentler than the enter curve', () => {
    expect(VEIL_EASE.out[1]).toBeLessThan(VEIL_EASE.in[1]);
  });
});
