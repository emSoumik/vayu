import { describe, expect, it } from 'vitest';
import { stripLayout } from './strip';

describe('route chooser layout', () => {
  it('scales every bar to the longest trip', () => {
    const l = stripLayout([
      { id: 'a', minutes: 23, band: 'yellow', stretches: null },
      { id: 'b', minutes: 30, band: 'green', stretches: null },
    ]);
    expect(l.rows[1].length).toBe(1);
    expect(l.rows[0].length).toBeCloseTo(23 / 30);
  });
  it('reports the minutes over the fastest route, none for the fastest', () => {
    const l = stripLayout([
      { id: 'a', minutes: 23, band: 'yellow', stretches: null },
      { id: 'b', minutes: 30, band: 'green', stretches: null },
    ]);
    expect(l.rows[0].extraMin).toBe(0);
    expect(l.rows[1].extraMin).toBe(7);
  });
  it('splits a bar by distance share and keeps one honest segment without stretches', () => {
    const l = stripLayout([
      {
        id: 'a',
        minutes: 20,
        band: 'yellow',
        stretches: [
          { id: 's0', km: 1, band: 'green' },
          { id: 's1', km: 3, band: 'orange' },
        ],
      },
      {
        id: 'b',
        minutes: 20,
        band: 'yellow',
        stretches: [{ id: 's0', km: 4, band: 'yellow' }],
      },
    ]);
    expect(l.rows[0].segments.map((s) => s.share)).toEqual([0.25, 0.75]);
    expect(l.rows[1].segments).toEqual([
      { id: 'b-whole', band: 'yellow', share: 1 },
    ]);
    expect(l.rows[1].extraMin).toBe(0);
  });
  it('handles no routes', () => {
    expect(stripLayout([]).rows).toEqual([]);
  });
});
