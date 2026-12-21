import { describe, expect, it } from 'vitest';
import {
  DOCK_GAP,
  TABS,
  dockGeom,
  dockHeight,
  scrubIndex,
  slotW,
  slotX,
  trackW,
} from './dockConfig';

describe('dock geometry', () => {
  it('scales height with width and clamps to 56..64', () => {
    expect(dockHeight(320)).toBe(56);
    expect(dockHeight(393)).toBe(63);
    expect(dockHeight(430)).toBe(64);
  });

  it('keeps the dock the same width whichever tab holds the capsule', () => {
    const g = dockGeom(64, 48, 400, false);
    const widths = TABS.map((_, a) =>
      TABS.map((__, i) => slotX(i, a, g) + slotW(i, a, g)).reduce(
        (m, v) => Math.max(m, v),
        0,
      ),
    );
    expect(new Set(widths).size).toBe(1);
    expect(widths[0]).toBe(trackW(g));
  });

  it('caps the capsule on narrow screens and folds it to a disc when condensed', () => {
    const narrow = dockGeom(56, 200, 260, false);
    expect(trackW(narrow)).toBeLessThanOrEqual(260);
    const condensed = dockGeom(54, 48, 400, true);
    expect(condensed.cap).toBe(condensed.s);
    expect(condensed.label).toBe(0);
  });

  it('follows a finger sliding across the dock without flickering at a boundary', () => {
    const g = dockGeom(64, 48, 400, false);
    let cur = 0;
    const seen: number[] = [];
    for (let x = 0; x <= trackW(g); x += 1) {
      cur = scrubIndex(x, cur, g);
      if (seen[seen.length - 1] !== cur) seen.push(cur);
    }
    expect(seen).toEqual([0, 1, 2, 3]);
    // Resting on the boundary between the capsule (now on 1) and slot 0 and jittering by 2px never toggles.
    cur = 1;
    const edge = slotX(1, 1, g);
    const toggles = new Set<number>();
    for (let k = 0; k < 20; k++) {
      cur = scrubIndex(edge + (k % 2 ? 2 : -2), cur, g);
      toggles.add(cur);
    }
    expect(toggles.size).toBe(1);
    expect(DOCK_GAP).toBeGreaterThan(0);
  });
});
