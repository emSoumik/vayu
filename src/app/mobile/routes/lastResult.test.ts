import { beforeEach, describe, expect, it } from 'vitest';
import type { RouteOption } from '../../lib/routes';
import { readTrip, resetTripsForTest, saveTrip, tripKey } from './lastResult';
import { fitPadding, fitProjector, mercator } from './mapFit';

const A = { latitude: 12.97161, longitude: 77.59461 };
const B = { latitude: 12.9784, longitude: 77.6408 };
const route = (id: string) =>
  ({
    id,
    geometry: [
      [77.59, 12.97],
      [77.64, 12.98],
    ],
  }) as unknown as RouteOption;

describe('trip cache', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetTripsForTest();
  });

  it('keys trips by mode and rounded ends, and has no key without both ends', () => {
    expect(tripKey(A, B, 'walk')).toBe(
      tripKey({ latitude: 12.97162, longitude: 77.59459 }, B, 'walk'),
    );
    expect(tripKey(A, B, 'walk')).not.toBe(tripKey(A, B, 'cycle'));
    expect(tripKey(A, B, 'walk')).not.toBe(tripKey(B, A, 'walk'));
    expect(tripKey(undefined, B, 'walk')).toBeNull();
  });

  it('returns the last routes for the same trip, from memory and after a reload', () => {
    const key = tripKey(A, B, 'walk');
    saveTrip(key, [route('ors-1'), route('ors-2')], 'Routes: openrouteservice');
    expect(readTrip(key)?.routes.map((r) => r.id)).toEqual(['ors-1', 'ors-2']);
    resetTripsForTest();
    expect(readTrip(key)?.attribution).toBe('Routes: openrouteservice');
    expect(readTrip(tripKey(A, B, 'cycle'))).toBeNull();
  });

  it('forgets the oldest trips and stale results', () => {
    for (let i = 0; i < 8; i += 1) saveTrip('k' + i, [route('r')], null, 1000);
    expect(readTrip('k0', 1000)).toBeNull();
    expect(readTrip('k7', 1000)).not.toBeNull();
    expect(readTrip('k7', 1000 + 8 * 24 * 3600_000)).toBeNull();
  });

  it('survives unreadable storage', () => {
    window.localStorage.setItem('vayu.v3.routes.last.v1', '{nope');
    expect(readTrip('k')).toBeNull();
  });
});

describe('map fit', () => {
  it('projects to the unit square', () => {
    const [x, y] = mercator([0, 0]);
    expect(x).toBeCloseTo(0.5);
    expect(y).toBeCloseTo(0.5);
  });

  it('frames the points inside the padding, centred in the padded box', () => {
    const pad = { top: 80, bottom: 400, left: 40, right: 40 };
    const at = fitProjector(
      [
        [77.59, 12.97],
        [77.64, 12.98],
      ],
      390,
      844,
      pad,
    )!;
    const [x0, y0] = at([77.59, 12.97]);
    const [x1, y1] = at([77.64, 12.98]);
    expect(Math.min(x0, x1)).toBeCloseTo(40, 0);
    expect(Math.max(x0, x1)).toBeCloseTo(350, 0);
    expect((y0 + y1) / 2).toBeCloseTo(80 + (844 - 480) / 2, 0);
  });

  it('keeps some map to frame into when the sheet is tall', () => {
    expect(
      fitPadding({ top: 80, bottom: 700, left: 40, right: 40 }, 844).bottom,
    ).toBe(844 - 80 - 96);
  });
});
