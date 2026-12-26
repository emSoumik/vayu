import { describe, expect, it } from 'vitest';
import { bezier, clearAt, glideMs } from './glide';

const spot = { x: 100, y: 0, w: 40, h: 30 };

describe('words that glide', () => {
  it('ease from 0 to 1 without turning back', () => {
    const ease = bezier([0.42, 0, 0.16, 1]);
    const steps = Array.from({ length: 21 }, (_, i) => ease(i / 20));
    expect(steps[0]).toBe(0);
    expect(steps[20]).toBe(1);
    steps.slice(1).forEach((p, i) => expect(p).toBeGreaterThan(steps[i]));
  });
  it('take longer for longer ways, up to a limit', () => {
    expect(glideMs(200)).toBeGreaterThan(glideMs(20));
    expect(glideMs(5000)).toBe(1050);
  });
  it('leave a spot free only once they have passed it', () => {
    const past = (t: number) => ({ ...spot, x: 200 - 200 * t });
    expect(clearAt(spot, [past])).toBeCloseTo(0.69, 1);
    expect(clearAt({ ...spot, y: 60 }, [past])).toBe(0);
  });
});
