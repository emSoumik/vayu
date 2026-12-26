import { describe, expect, it } from 'vitest';
import {
  aroundDot,
  areaPath,
  roundTicks,
  valueRange,
  bandInk,
  chains,
  compactStops,
  curveYAt,
  colourStops,
  curveBoxes,
  deepenStops,
  intersects,
  linePath,
  monotoneSegments,
  monotoneTangents,
  nearestIndex,
  niceMax,
  placeBest,
  placeLabels,
  ribbonCells,
  runsOfValues,
  splitAt,
  thresholdsFor,
  type Box,
} from './geometry';

const xsOf = (n: number, step = 10) =>
  Array.from({ length: n }, (_, k) => k * step);

/** Sample the cubic bezier of a segment at t. */
const bez = (a: number, b: number, c: number, d: number, t: number) =>
  (1 - t) ** 3 * a +
  3 * (1 - t) ** 2 * t * b +
  3 * (1 - t) * t * t * c +
  t ** 3 * d;

describe('monotone curve', () => {
  it('never overshoots between neighbouring values', () => {
    const ys = [10, 10, 80, 20, 20, 90, 15];
    const segs = monotoneSegments(xsOf(ys.length), ys);
    expect(segs).toHaveLength(ys.length - 1);
    for (const s of segs) {
      const lo = Math.min(s.y0, s.y1) - 1e-6;
      const hi = Math.max(s.y0, s.y1) + 1e-6;
      for (let t = 0; t <= 1; t += 0.05) {
        const y = bez(s.y0, s.c1y, s.c2y, s.y1, t);
        expect(y).toBeGreaterThanOrEqual(lo);
        expect(y).toBeLessThanOrEqual(hi);
      }
    }
  });

  it('passes through every data point and is C1 at the joins', () => {
    const ys = [30, 55, 40, 70, 65];
    const xs = xsOf(ys.length);
    const segs = monotoneSegments(xs, ys);
    segs.forEach((s, k) => {
      expect([s.x0, s.y0]).toEqual([xs[k], ys[k]]);
      expect([s.x1, s.y1]).toEqual([xs[k + 1], ys[k + 1]]);
    });
    for (let k = 1; k < segs.length; k++) {
      const a = segs[k - 1];
      const b = segs[k];
      const left = (a.y1 - a.c2y) / (a.x1 - a.c2x);
      const right = (b.c1y - b.y0) / (b.c1x - b.x0);
      expect(left).toBeCloseTo(right, 6);
    }
  });

  it('is flat at local extremes', () => {
    const t = monotoneTangents(xsOf(3), [10, 60, 10]);
    expect(t[1]).toBe(0);
  });

  it('keeps a straight line straight', () => {
    const t = monotoneTangents(xsOf(4), [0, 10, 20, 30]);
    t.forEach((v) => expect(v).toBeCloseTo(1, 9));
  });

  it('handles tiny inputs', () => {
    expect(monotoneTangents([], [])).toEqual([]);
    expect(monotoneTangents([5], [5])).toEqual([0]);
    expect(monotoneSegments([0], [5])).toEqual([]);
    expect(monotoneSegments([0, 10], [5, 25])).toHaveLength(1);
  });
});

describe('holes in the data', () => {
  const ys: (number | null)[] = [20, 30, null, 50, 60, 55, null, null, 40];
  it('finds runs of consecutive values', () => {
    expect(runsOfValues(ys)).toEqual([
      [0, 1],
      [3, 5],
      [8, 8],
    ]);
  });

  it('never draws a segment across a hole, and an isolated point has no segment', () => {
    const segs = monotoneSegments(xsOf(ys.length), ys);
    expect(segs.map((s) => [s.i, s.j])).toEqual([
      [0, 1],
      [3, 4],
      [4, 5],
    ]);
  });

  it('writes one subpath per run', () => {
    const d = linePath(monotoneSegments(xsOf(ys.length), ys));
    expect(d.match(/M /g)).toHaveLength(2);
    expect(chains(monotoneSegments(xsOf(ys.length), ys))).toHaveLength(2);
  });

  it('closes the area on the baseline', () => {
    const d = areaPath(monotoneSegments(xsOf(4), [20, 40, 30, 50]), 100);
    expect(d.startsWith('M 0 100 L 0 20')).toBe(true);
    expect(d.endsWith('L 30 100 Z')).toBe(true);
  });
});

describe('past / forecast split', () => {
  it('shares the now point so the line is continuous', () => {
    const ys = [10, 20, 30, 40, 50, 60];
    const segs = monotoneSegments(xsOf(ys.length), ys);
    const { past, forecast } = splitAt(segs, 3);
    expect(past.map((s) => s.j)).toEqual([1, 2, 3]);
    expect(forecast.map((s) => s.i)).toEqual([3, 4]);
    expect(past[past.length - 1].x1).toBe(forecast[0].x0);
    expect(past[past.length - 1].y1).toBe(forecast[0].y0);
  });

  it('copes with now at either end', () => {
    const segs = monotoneSegments(xsOf(4), [1, 2, 3, 4]);
    expect(splitAt(segs, 0).past).toHaveLength(0);
    expect(splitAt(segs, 0).forecast).toHaveLength(3);
    expect(splitAt(segs, 3).forecast).toHaveLength(0);
  });
});

describe('axis', () => {
  it('niceMax is at least 100 and clears the peak by a step', () => {
    expect(niceMax(null)).toBe(100);
    expect(niceMax(20)).toBe(100);
    expect(niceMax(72)).toBe(100);
    expect(niceMax(100)).toBe(150);
    expect(niceMax(149)).toBe(150);
    expect(niceMax(170)).toBe(200);
    expect(niceMax(350)).toBe(400);
  });

  it('only draws thresholds that are inside the range', () => {
    expect(thresholdsFor(100)).toEqual([50, 100]);
    expect(thresholdsFor(150)).toEqual([50, 100, 150]);
    expect(thresholdsFor(400)).toEqual([50, 100, 150, 200, 300]);
  });
});

describe('nearestIndex', () => {
  const xs = [0, 10, 20, 30, 40];
  it('snaps to the closest hour', () => {
    expect(nearestIndex(xs, 4)).toBe(0);
    expect(nearestIndex(xs, 6)).toBe(1);
    expect(nearestIndex(xs, 24.9)).toBe(2);
    expect(nearestIndex(xs, 25.1)).toBe(3);
  });
  it('clamps outside the plot', () => {
    expect(nearestIndex(xs, -50)).toBe(0);
    expect(nearestIndex(xs, 500)).toBe(4);
  });
  it('is -1 for an empty series and works with uneven spacing', () => {
    expect(nearestIndex([], 3)).toBe(-1);
    expect(nearestIndex([0, 1, 100], 60)).toBe(2);
    expect(nearestIndex([0, 1, 100], 40)).toBe(1);
  });
});

describe('colour along time', () => {
  it('uses the band colour of each hour and blends across a change of band', () => {
    const xs = xsOf(6);
    const stops = colourStops(xs, [20, 20, 20, 120, 120, 120], 0, 50);
    expect(stops).toHaveLength(6);
    expect(stops[0].offset).toBe(0);
    expect(stops[5].offset).toBe(1);
    // far from the change: the pure band colour; next to it: a mix
    expect(stops[0].color).toBe('rgb(91,201,138)');
    expect(stops[2].color).not.toBe(stops[0].color);
    expect(stops[3].color).not.toBe(stops[5].color);
    expect(stops[5].color).toBe('rgb(242,161,75)');
  });

  it('skips hours with no value', () => {
    const stops = colourStops(xsOf(4), [20, null, 20, 20], 0, 30);
    expect(stops).toHaveLength(3);
  });

  it('compactStops collapses flat runs while preserving every transition boundary', () => {
    const flat = [
      { offset: 0, color: 'rgb(1,2,3)' },
      { offset: 0.25, color: 'rgb(1,2,3)' },
      { offset: 0.5, color: 'rgb(1,2,3)' },
      { offset: 1, color: 'rgb(1,2,3)' },
    ];
    expect(compactStops(flat)).toEqual([
      { offset: 0, color: 'rgb(1,2,3)' },
      { offset: 1, color: 'rgb(1,2,3)' },
    ]);

    const mixed = [
      { offset: 0, color: 'rgb(1,1,1)' },
      { offset: 0.1, color: 'rgb(1,1,1)' },
      { offset: 0.2, color: 'rgb(1,1,1)' },
      { offset: 0.3, color: 'rgb(2,2,2)' },
      { offset: 0.4, color: 'rgb(3,3,3)' },
      { offset: 0.5, color: 'rgb(3,3,3)' },
      { offset: 0.6, color: 'rgb(3,3,3)' },
    ];
    expect(compactStops(mixed)).toEqual([
      { offset: 0, color: 'rgb(1,1,1)' },
      { offset: 0.2, color: 'rgb(1,1,1)' },
      { offset: 0.3, color: 'rgb(2,2,2)' },
      { offset: 0.4, color: 'rgb(3,3,3)' },
      { offset: 0.6, color: 'rgb(3,3,3)' },
    ]);
  });
});

describe('ribbon', () => {
  it('centres each hour-aligned run on its points and clips to the plot', () => {
    const hour = 3_600_000;
    const x = (t: number) => (t / hour) * 10; // 10 px per hour
    const cells = ribbonCells(
      [
        { from: 0, to: 3 * hour, band: 0 },
        { from: 3 * hour, to: 6 * hour, band: 1 },
      ],
      x,
      0,
      50,
      5,
    );
    expect(cells).toEqual([
      { from: 0, to: 25, band: 0 },
      { from: 25, to: 50, band: 1 },
    ]);
  });
});

describe('label ladders', () => {
  const bounds: Box = { x: 0, y: 0, w: 200, h: 100 };
  const row = (w: number) => ({
    w,
    h: 15,
    candidates: [
      { x: 0, y: 2 },
      { x: 60, y: 2 },
      { x: 130, y: 2 },
    ],
  });

  it('falls back to the shorter text when the long one fits nowhere', () => {
    const r = placeBest([{ id: 'a', options: [row(260), row(80)] }], bounds);
    expect(r.a?.option).toBe(1);
  });

  it('keeps clear of a hairline, and only a label that may cross does', () => {
    const line: Box = { x: 90, y: 0, w: 2, h: 100 };
    const wide = {
      w: 150,
      h: 15,
      candidates: [
        { x: 20, y: 2 },
        { x: 40, y: 2 },
      ],
    };
    expect(
      placeBest([{ id: 'a', options: [wide] }], bounds, [], [line]).a,
    ).toBeNull();
    const crossing = placeBest(
      [{ id: 'a', options: [wide], crossSoft: true }],
      bounds,
      [],
      [line],
    );
    expect(crossing.a?.x).toBe(20);
  });

  it('prefers a shorter text that clears the hairline over the long one that crosses it', () => {
    const line: Box = { x: 90, y: 0, w: 2, h: 100 };
    const r = placeBest(
      [
        {
          id: 'a',
          options: [
            { w: 150, h: 15, candidates: [{ x: 20, y: 2 }] },
            { w: 60, h: 15, candidates: [{ x: 20, y: 2 }] },
          ],
          crossSoft: true,
        },
      ],
      bounds,
      [],
      [line],
    );
    expect(r.a?.option).toBe(1);
  });

  it('never overlaps a hard obstacle or an earlier label', () => {
    const hard: Box = { x: 0, y: 0, w: 40, h: 20 };
    const r = placeBest(
      [
        { id: 'a', options: [row(60)] },
        { id: 'b', options: [row(60)] },
      ],
      bounds,
      [hard],
    );
    expect(r.a?.x).toBe(60);
    expect(r.b?.x).toBe(130);
  });
});

describe('label that ignores the soft boxes', () => {
  it('takes the spot beside its column even where a hairline runs through it', () => {
    const bounds = { x: 0, y: 0, w: 200, h: 100 };
    const hairline = [{ x: 120, y: 0, w: 2, h: 100 }];
    const spec = {
      id: 'best',
      options: [{ w: 60, h: 14, candidates: [{ x: 100, y: 10 }] }],
    };
    expect(placeBest([spec], bounds, [], hairline)['best']).toBeNull();
    expect(
      placeBest([{ ...spec, ignoreSoft: true }], bounds, [], hairline)['best'],
    ).toEqual({ x: 100, y: 10, option: 0 });
  });

  it('still keeps off hard boxes', () => {
    const bounds = { x: 0, y: 0, w: 200, h: 100 };
    const spec = {
      id: 'best',
      ignoreSoft: true,
      options: [{ w: 60, h: 14, candidates: [{ x: 100, y: 10 }] }],
    };
    expect(
      placeBest([spec], bounds, [{ x: 110, y: 8, w: 20, h: 20 }], [])['best'],
    ).toBeNull();
  });
});

describe('label placement', () => {
  const bounds: Box = { x: 0, y: 0, w: 300, h: 200 };

  it('puts a label on its preferred side when free', () => {
    const spec = {
      id: 'peak',
      w: 80,
      h: 16,
      candidates: aroundDot(150, 100, 80, 16, 8, 'above'),
    };
    const r = placeLabels([spec], bounds);
    expect(r.peak).toEqual({ x: 110, y: 76 });
  });

  it('slides along the side to dodge an obstacle while keeping the dot under the label', () => {
    const wall: Box = { x: 90, y: 60, w: 40, h: 60 }; // clips the left half of a centred label
    const cands = aroundDot(150, 100, 80, 16, 8, 'above', false);
    expect(cands.every((c) => c.y === 76)).toBe(true);
    const r = placeLabels(
      [{ id: 'a', w: 80, h: 16, candidates: cands }],
      bounds,
      [wall],
    );
    expect(r.a).not.toBeNull();
    expect(intersects({ ...r.a!, w: 80, h: 16 }, wall, 3)).toBe(false);
    // the dot (x 150) is still within the label span, with a margin
    expect(r.a!.x + 6).toBeLessThanOrEqual(150);
    expect(r.a!.x + 80 - 6).toBeGreaterThanOrEqual(150);
  });

  it('only tries the other side when asked', () => {
    expect(
      aroundDot(150, 100, 80, 16, 8, 'above', false).every((c) => c.y < 100),
    ).toBe(true);
    expect(
      aroundDot(150, 100, 80, 16, 8, 'above', true).some((c) => c.y > 100),
    ).toBe(true);
  });

  it('clamps inside the bounds near the edges', () => {
    const left = placeLabels(
      [
        {
          id: 'a',
          w: 80,
          h: 16,
          candidates: aroundDot(5, 100, 80, 16, 8, 'above'),
        },
      ],
      bounds,
    );
    expect(left.a?.x).toBe(0);
    const right = placeLabels(
      [
        {
          id: 'a',
          w: 80,
          h: 16,
          candidates: aroundDot(298, 100, 80, 16, 8, 'above'),
        },
      ],
      bounds,
    );
    expect(right.a!.x + 80).toBeLessThanOrEqual(300);
  });

  it('flips below when there is no room above', () => {
    const r = placeLabels(
      [
        {
          id: 'a',
          w: 80,
          h: 16,
          candidates: aroundDot(150, 10, 80, 16, 8, 'above'),
        },
      ],
      bounds,
    );
    expect(r.a!.y).toBeGreaterThan(10);
  });

  it('never overlaps an earlier label or an obstacle; drops a label that cannot fit', () => {
    const obstacle: Box = { x: 100, y: 70, w: 100, h: 20 };
    const specs = [
      {
        id: 'one',
        w: 80,
        h: 16,
        candidates: aroundDot(150, 100, 80, 16, 8, 'above'),
      },
      {
        id: 'two',
        w: 80,
        h: 16,
        candidates: aroundDot(150, 100, 80, 16, 8, 'above'),
      },
    ];
    const r = placeLabels(specs, bounds, [obstacle]);
    const boxes = (['one', 'two'] as const).map((id) =>
      r[id] ? { ...r[id]!, w: 80, h: 16 } : null,
    );
    for (const b of boxes)
      if (b) expect(intersects(b, obstacle, 3)).toBe(false);
    if (boxes[0] && boxes[1])
      expect(intersects(boxes[0], boxes[1], 3)).toBe(false);

    const tight: Box = { x: 0, y: 0, w: 60, h: 40 };
    const none = placeLabels(
      [{ id: 'x', w: 80, h: 16, candidates: [{ x: 0, y: 0 }] }],
      tight,
    );
    expect(none.x).toBeNull();
  });
});

describe('plot scale and line colours', () => {
  it('fits the scale to the day, never tighter than 40 points and never below zero', () => {
    expect(valueRange(null, null)).toEqual({ min: 0, max: 100 });
    const flat = valueRange(79, 89);
    expect(flat.min).toBeCloseTo(50);
    expect(flat.max).toBeCloseTo(114);
    expect(valueRange(5, 20).min).toBe(0);
    const wide = valueRange(100, 300);
    expect(wide.min).toBeLessThan(100);
    expect(wide.max).toBeGreaterThan(300);
  });

  it('gives the scale two to four round numbers', () => {
    expect(roundTicks(50, 114)).toEqual([50, 100]);
    expect(roundTicks(30, 350)).toEqual([200]);
    expect(roundTicks(0, 100)).toEqual([50, 100]);
  });

  it('darkens a line colour but never the other way, and 0 is the band colour itself', () => {
    const lum = (css: string) => {
      const [r, g, b] = css.match(/\d+/g)!.map(Number);
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    for (const aqi of [20, 80, 120, 180, 250, 400])
      expect(lum(bandInk(aqi))).toBeLessThan(lum(bandInk(aqi, 0)));
    expect(bandInk(80, 0)).toBe('rgb(233,212,90)');
  });

  it('deepens gradient stops, keeps their offsets and leaves colours it cannot read alone', () => {
    const out = deepenStops([
      { offset: 0, color: 'rgb(233,212,90)' },
      { offset: 1, color: '#abcdef' },
    ]);
    expect(out.map((s) => s.offset)).toEqual([0, 1]);
    expect(out[0].color).toBe(bandInk(80));
    expect(out[1].color).toBe('#abcdef');
  });
});

describe('curve boxes', () => {
  it('string the whole line with touching boxes, ends included', () => {
    const xs = xsOf(5, 20);
    const segs = monotoneSegments(xs, [30, 60, 20, 80, 50]);
    const boxes = curveBoxes(segs, 3, 5);
    // every sample of the curve lies inside some box
    for (const s of segs) {
      for (let t = 0; t <= 1; t += 0.02) {
        const x =
          (1 - t) ** 3 * s.x0 +
          3 * (1 - t) ** 2 * t * s.c1x +
          3 * (1 - t) * t * t * s.c2x +
          t ** 3 * s.x1;
        const y = bez(s.y0, s.c1y, s.c2y, s.y1, t);
        expect(
          boxes.some(
            (b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h,
          ),
        ).toBe(true);
      }
    }
    expect(boxes[0]).toEqual({ x: xs[0] - 3, y: 30 - 3, w: 6, h: 6 });
  });

  it('keeps a label off the line it would otherwise sit on', () => {
    const segs = monotoneSegments([0, 50, 100], [40, 40, 40]);
    const boxes = curveBoxes(segs);
    const onLine: Box = { x: 30, y: 33, w: 40, h: 14 };
    const clear: Box = { x: 30, y: 52, w: 40, h: 14 };
    expect(boxes.some((b) => intersects(onLine, b, 3))).toBe(true);
    expect(boxes.some((b) => intersects(clear, b, 3))).toBe(false);
  });
});

describe('curveYAt', () => {
  const xs = [0, 10, 20, 30, 40, 50];
  const ys = [10, 30, 20, 20, 50, 40];
  const segs = monotoneSegments(xs, ys);
  it('equals the data at each point', () => {
    xs.forEach((x, i) => expect(curveYAt(segs, x)).toBeCloseTo(ys[i], 6));
  });
  it('stays between neighbouring values', () => {
    for (let i = 0; i < xs.length - 1; i++) {
      const lo = Math.min(ys[i], ys[i + 1]);
      const hi = Math.max(ys[i], ys[i + 1]);
      for (let k = 1; k < 10; k++) {
        const y = curveYAt(segs, xs[i] + k) as number;
        expect(y).toBeGreaterThanOrEqual(lo - 1e-9);
        expect(y).toBeLessThanOrEqual(hi + 1e-9);
      }
    }
  });
  it('is null in a hole and outside the ends', () => {
    const holed = monotoneSegments(xs, [10, 30, null, null, 50, 40]);
    expect(curveYAt(holed, 25)).toBeNull();
    expect(curveYAt(segs, -1)).toBeNull();
    expect(curveYAt(segs, 51)).toBeNull();
  });
});
