import { describe, expect, it } from 'vitest';
import {
  FACE,
  REST_LENS,
  TICK_HOUR,
  centreGap,
  glyphOffset,
  glyphOpacity,
  hourAtX,
  isPhaseStart,
  labelOpacity,
  labelOffset,
  lensActive,
  pillLabelSize,
  pillLabelY,
  pushOut,
  rimPose,
  shapeAt,
  shapePath,
  tickLength,
  tickMask,
  tickPaths,
  valueOpacity,
  barOpacity,
} from './face';
import { glyphs } from './ruler';

const segs = (d: string) =>
  [...d.matchAll(/M([\d.-]+) ([\d.-]+)L([\d.-]+) ([\d.-]+)/g)].map((m) => ({
    x: +m[1],
    y: +m[2],
    len: Math.hypot(+m[3] - +m[1], +m[4] - +m[2]),
    up: +m[4] < +m[2],
  }));

describe('the day parts along the row', () => {
  it('marks the first hour and each hour that opens a new part of the day', () => {
    const starts = Array.from({ length: 24 }, (_, h) => h).filter(isPhaseStart);
    expect(starts).toEqual([0, 5, 9, 16, 19]);
  });

  it('wears no day-part icon at rest, as the old dial', () => {
    for (let a = -4; a <= 4; a += 0.5) expect(glyphOpacity(a, true, 0)).toBe(0);
  });

  it('shows the icon only on the hours near the needle while swiping, and not under the pill', () => {
    expect(glyphOpacity(0.8, true, 1)).toBeGreaterThan(0.1);
    expect(glyphOpacity(2, true, 1)).toBe(0);
    expect(glyphOpacity(0, true, 1)).toBe(0);
  });

  it('keeps far icons fading out and never negative', () => {
    expect(glyphOpacity(4.5, true, 0)).toBe(0);
    for (let a = -5; a <= 5; a += 0.25)
      expect(glyphOpacity(a, true, 0.5)).toBeGreaterThanOrEqual(0);
    expect(glyphOffset(1, 0)).toBeLessThan(glyphOffset(0, 0));
  });
});

describe('the wider row', () => {
  it('still shows hours three away, faintly, at rest', () => {
    expect(labelOpacity(2, 0)).toBeGreaterThanOrEqual(0.8);
    expect(valueOpacity(2, 0)).toBeGreaterThanOrEqual(0.8);
    expect(labelOpacity(3, 0)).toBeGreaterThan(0.3);
    expect(valueOpacity(3, 0)).toBeGreaterThan(0.3);
    expect(labelOpacity(4.5, 0)).toBe(0);
  });

  it('fits about five hours on a phone, more fading in beyond', () => {
    const W = 375;
    expect(rimPose(2.5, 0, W).x).toBeLessThan(W);
    expect(rimPose(-2.5, 0, W).x).toBeGreaterThan(0);
  });

  it('hands an hour over to the pill before it reaches the pill’s edge, and gives it back whole one hour out', () => {
    expect(centreGap(0)).toBe(0);
    expect(centreGap(0.6)).toBe(0);
    expect(centreGap(1)).toBe(1);
    expect(centreGap(-1)).toBe(1);
    // the held pill's half-width (about 38px) is inside the gap
    expect(38 / FACE.pitch).toBeLessThan(0.72);
  });

  it('held, never repeats the pill’s own hour beside it at x.5, and lets the neighbours clear the pill', () => {
    // at x.5 the hour under the needle sits half an hour off: gone
    expect(centreGap(0.5, 1)).toBe(0);
    expect(centreGap(-0.5, 1)).toBe(0);
    expect(centreGap(0.8, 1)).toBe(1);
    // the neighbour, pushed out, stands at least the pill's half-width (about 38px) plus a gap from the needle
    expect(pushOut(0.8, 1) * FACE.pitch).toBeGreaterThan(38 + 10);
    expect(pushOut(1, 1)).toBe(1);
  });

  it('moves the numbers away as the wheel forms', () => {
    expect(valueOpacity(1, 0)).toBeGreaterThan(0.7);
    expect(valueOpacity(1, 0.6)).toBe(0);
    expect(valueOpacity(0, 0.2)).toBe(1);
  });

  it('takes the band bar away before the number, so the card is never hollow mid-fold', () => {
    expect(barOpacity(0)).toBe(1);
    expect(barOpacity(0.35)).toBe(0);
    expect(barOpacity(0.3)).toBeLessThan(valueOpacity(0, 0.3));
    expect(valueOpacity(0, 0.3)).toBeGreaterThan(0.5);
  });

  it('opens the held window at 0.58 of an hour', () => {
    expect(centreGap(0.58, 1)).toBe(0);
    expect(centreGap(0.65, 1)).toBeGreaterThan(0);
    expect(centreGap(0.65, 1)).toBeLessThan(1);
    expect(centreGap(0.8, 1)).toBe(1);
    expect(centreGap(0.65, 1)).toBeGreaterThan(centreGap(0.65, 0.5));
  });

  it('keys Now apart from an hour, and a longer number apart from a shorter one, so each rolls as a whole', () => {
    const key = (t: string, now = false) =>
      glyphs(t, now)
        .map((g) => g.key)
        .join();
    expect(key('Now', true)).not.toBe(key('7 am'));
    expect(key('9 am')).not.toBe(key('10 am'));
    expect(key('99', false)).not.toBe(key('100', false));
    expect(key('–')).not.toBe(key('5'));
    expect(key('7 am')).toBe(key('8 am'));
  });
});

describe('tap to jump', () => {
  it('lands on the hour under the finger, a pitch an hour', () => {
    expect(hourAtX(0, 5)).toBe(5);
    expect(hourAtX(FACE.pitch, 5)).toBe(6);
    expect(hourAtX(-2 * FACE.pitch, 5)).toBe(3);
    expect(hourAtX(FACE.pitch * 0.4, 5)).toBe(5);
  });

  it('agrees with where rimPose draws the hour', () => {
    const W = 390;
    for (const h of [2, 4, 7, 8])
      expect(hourAtX(rimPose(h - 5, 0, W).x - W / 2, 5)).toBe(h);
  });

  it('stays within the ring the finger can see, two hours either side', () => {
    const cur = 9;
    const tap = (x: number) =>
      Math.max(cur - 2, Math.min(cur + 2, hourAtX(x, cur)));
    expect(tap(-3 * FACE.pitch)).toBe(7);
    expect(tap(3.2 * FACE.pitch)).toBe(11);
    expect(tap(FACE.pitch)).toBe(10);
  });

  it('stays on the day', () => {
    expect(hourAtX(-400, 1)).toBe(0);
    expect(hourAtX(400, 22)).toBe(23);
  });
});

describe('the ruler lens on the rim', () => {
  it('rests at the ruler’s 70% and grows to full while held', () => {
    expect(lensActive(0)).toBeCloseTo(REST_LENS, 9);
    expect(lensActive(1)).toBe(1);
    expect(tickLength(0, true, 0) / tickLength(0, true, 1)).toBeCloseTo(0.7, 9);
    const rest = Math.max(
      ...segs(tickPaths(9, 0, 390).minor).map((s) => s.len),
    );
    const held = Math.max(
      ...segs(tickPaths(9, 1, 390).minor).map((s) => s.len),
    );
    expect(rest).toBeGreaterThan(0);
    expect(rest / held).toBeCloseTo(0.7, 1);
  });

  it('is tallest at the needle and shorter toward the edges', () => {
    expect(tickLength(0, true, 1)).toBe(TICK_HOUR);
    expect(tickLength(80, true, 1)).toBeLessThan(TICK_HOUR);
    expect(tickLength(200, true, 1)).toBeLessThan(tickLength(80, true, 1));
    expect(tickLength(200, true, 1)).toBeGreaterThan(0);
  });

  it('stands the ticks up from the rim, away from the labels', () => {
    for (const s of segs(tickPaths(9.3, 1, 390).major)) expect(s.up).toBe(true);
  });

  it('leaves out an hour tick only where the needle sits, unbroken dark ticks everywhere else', () => {
    const W = 390;
    const major = (pos: number) => segs(tickPaths(pos, 1, W).major);
    // at a whole hour no major tick lies within 3px of the needle
    expect(major(9).filter((s) => Math.abs(s.x - W / 2) < 3)).toHaveLength(0);
    // the neighbours stand at full height
    const next = major(9).find((s) => Math.abs(s.x - W / 2 - FACE.pitch) < 3);
    expect(next?.len).toBeGreaterThan(0.8 * TICK_HOUR * 0.9);
    // half an hour off, both hour ticks are drawn, 35px either side
    expect(
      major(9.5).filter(
        (s) => Math.abs(Math.abs(s.x - W / 2) - FACE.pitch / 2) < 3,
      ),
    ).toHaveLength(2);
    // an hour tick is back at near full length a quarter hour away
    const back = major(9.25).find(
      (s) => Math.abs(s.x - W / 2 + FACE.pitch * 0.25) < 3,
    );
    expect(back?.len).toBeGreaterThan(0.8 * TICK_HOUR * 0.9);
  });

  it('draws ten-minute ticks between the hours', () => {
    const W = 390;
    const minor = segs(tickPaths(9, 1, W).minor)
      .map((s) => s.x)
      .sort((a, b) => a - b);
    const near = minor.filter((x) => Math.abs(x - W / 2) < 60);
    expect(near.length).toBe(10);
  });

  it('builds a symmetric mask that is clear at both ends and full at the needle', () => {
    const a = [...tickMask(390).matchAll(/rgba\(0,0,0,([\d.]+)\)/g)].map(
      (x) => +x[1],
    );
    expect(a[0]).toBe(0);
    expect(a[a.length - 1]).toBe(0);
    expect(a[Math.floor(a.length / 2)]).toBeCloseTo(1, 2);
    expect(a[3]).toBeCloseTo(a[a.length - 4], 2);
  });
});

describe('the card folding into the pill', () => {
  it('is the old card at rest: no neck, no needle', () => {
    const s = shapeAt(0, 70, 64);
    expect(s.w).toBe(70);
    expect(s.top).toBe(FACE.pillTop - FACE.rimY);
    expect(s.bottom - s.top).toBe(FACE.pillH);
    expect(s.r).toBe(Math.min(FACE.pillR, FACE.pillH / 2));
    expect(s.neck).toBe(0);
    expect(s.tip).toBe(s.top);
  });

  it('is a stadium pill under the rim while held, its needle reaching up past the rim', () => {
    const s = shapeAt(1, 70, 64);
    expect(s.w).toBe(64);
    expect(s.r).toBe(FACE.heldH / 2);
    expect(s.top).toBeGreaterThan(0);
    expect(s.neck).toBe(1);
    expect(s.tip).toBe(FACE.tip);
    expect(s.tip).toBeLessThan(-TICK_HOUR);
  });

  it('grows the needle only once the body is nearly a pill', () => {
    expect(shapeAt(0.25, 70, 64).neck).toBe(0);
    expect(shapeAt(0.6, 70, 64).neck).toBeGreaterThan(0);
  });

  it('moves the body’s edges one way across the fold, and never sinks the needle into it', () => {
    let prev = shapeAt(0, 70, 64);
    for (let f = 0.05; f <= 1.0001; f += 0.05) {
      const s = shapeAt(f, 70, 64);
      expect(s.top).toBeGreaterThanOrEqual(prev.top);
      expect(s.bottom).toBeLessThanOrEqual(prev.bottom);
      expect(s.tip).toBeLessThanOrEqual(s.top);
      prev = s;
    }
  });

  it('draws one closed path with no NaN at every step, and a plain padded ring for focus', () => {
    for (let f = 0; f <= 1.0001; f += 0.1) {
      const d = shapePath(shapeAt(f, 70, 64));
      expect(d.startsWith('M')).toBe(true);
      expect(d.endsWith('Z')).toBe(true);
      expect(d).not.toMatch(/NaN/);
    }
    expect(shapePath(shapeAt(1, 70, 64), 3.5)).not.toMatch(/NaN/);
  });

  it('keeps the label on the card’s line at rest and centres it in the held pill, 13 → 20 px', () => {
    expect(pillLabelY(0)).toBe(FACE.labelRest);
    expect(pillLabelY(1)).toBe(FACE.heldMid);
    expect(pillLabelSize(0)).toBe(13);
    expect(pillLabelSize(1)).toBe(20);
    // the selected hour sits on the same line as its neighbours on the wheel
    expect(Math.abs(labelOffset(1, 1) - FACE.heldMid)).toBeLessThan(6);
  });
});
