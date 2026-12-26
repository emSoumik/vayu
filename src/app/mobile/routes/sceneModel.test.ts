import { describe, expect, it } from 'vitest';
import type { RouteOption } from '../../lib/routes';
import { LOTS, sceneOf } from './sceneModel';

const route = (env: object | null) =>
  ({ id: 'a', environment: env }) as unknown as RouteOption;
const env = (over: object) => ({
  sources: ['osm-tiles'],
  greenCoverRatio: 0,
  waterRatio: 0,
  highwayRatio: 0,
  quietWayRatio: 0,
  highlights: [],
  ...over,
});
const count = (r: RouteOption, kind: string) =>
  sceneOf(r)?.lots.filter((l) => l === kind).length;

describe('street scene', () => {
  it('draws nothing when nothing is known about the roads', () => {
    expect(sceneOf(route(null))).toBeNull();
    expect(sceneOf(route(env({ sources: [] })))).toBeNull();
  });
  it('plants trees in proportion to the green share', () => {
    expect(count(route(env({ greenCoverRatio: 0.5 })), 'tree')).toBe(LOTS / 2);
    expect(count(route(env({})), 'tree')).toBe(0);
  });
  it('has towers and cars only for busy roads', () => {
    const quiet = route(env({ quietWayRatio: 0.9 }));
    expect(count(quiet, 'tower')).toBe(0);
    expect(sceneOf(quiet)?.cars).toBe(0);
    const busy = route(env({ highwayRatio: 0.8, quietWayRatio: 0.2 }));
    expect(count(busy, 'tower')).toBeGreaterThan(count(busy, 'house') ?? 0);
    expect(sceneOf(busy)?.cars).toBeGreaterThan(0);
  });
});
