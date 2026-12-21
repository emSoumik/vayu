import { describe, expect, it } from 'vitest';
import {
  cycleDetent,
  pickDetent,
  project,
  rubber,
  stepDetent,
  velocityOf,
} from './sheetMath';

const ys = { full: 0, half: 300, peek: 560 };

describe('sheet physics', () => {
  it('projects like UIScrollView (0.998)', () => {
    expect(project(1000)).toBeCloseTo(499, 0);
    expect(project(0)).toBe(0);
  });
  it('rubber-bands only past the ends and never passes the dimension', () => {
    expect(rubber(100, 0, 560, 800)).toBe(100);
    const over = rubber(-200, 0, 560, 800);
    expect(over).toBeLessThan(0);
    expect(over).toBeGreaterThan(-200);
    expect(rubber(-1e6, 0, 560, 800)).toBeGreaterThan(-800);
    expect(rubber(660, 0, 560, 800)).toBeLessThan(660);
  });
  it('reads velocity from the last 100 ms', () => {
    expect(
      velocityOf([
        { t: 0, y: 0 },
        { t: 200, y: 0 },
        { t: 250, y: 25 },
        { t: 300, y: 50 },
      ]),
    ).toBeCloseTo(500, 0);
    expect(velocityOf([{ t: 0, y: 0 }])).toBe(0);
  });
  it('picks the nearest detent, or the projected one after a flick', () => {
    expect(pickDetent(320, 0, ys)).toBe('half');
    expect(pickDetent(420, 0, ys)).toBe('half');
    expect(pickDetent(460, 0, ys)).toBe('peek');
    expect(pickDetent(320, 900, ys)).toBe('peek');
    expect(pickDetent(320, -900, ys)).toBe('full');
  });
  it('steps and cycles', () => {
    expect(stepDetent('peek', 1)).toBe('half');
    expect(stepDetent('full', 1)).toBe('full');
    expect(stepDetent('peek', -1)).toBe('peek');
    expect(cycleDetent('peek')).toBe('half');
    expect(cycleDetent('half')).toBe('full');
    expect(cycleDetent('full')).toBe('peek');
  });
});
