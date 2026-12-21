import { describe, expect, it } from 'vitest';
import type { RouteOption } from '../../lib/routes';
import { compareRoutes, nameRoutes, verdictFor } from './compare';
import { buildStretches, extremes } from './stretches';

const FUTURE = new Date(Date.now() + 600_000).toISOString();

function route(
  id: string,
  minutes: number,
  pm25: number | null,
  opts: { km?: number; segPm?: (number | null)[]; expiresAt?: string } = {},
): RouteOption {
  const km = opts.km ?? 4;
  const segPm = opts.segPm;
  const n = segPm ? segPm.length : 0;
  const samples = Array.from({ length: n + 1 }, (_, i) => ({
    coordinate: [77 + i * 0.01, 12] as const,
    progress: n ? i / n : 0,
    weight: 1,
    evidence: {
      selectedSource: 'modelled' as const,
      observed: null,
      modelled: null,
    },
  }));
  return {
    id,
    name: 'Road ' + id,
    geometry: [
      [77, 12],
      [77.1, 12],
    ],
    durationSeconds: minutes * 60,
    durationMinutes: minutes,
    distanceMeters: km * 1000,
    distanceKm: km,
    pollution: {
      pm25,
      sourceMix: pm25 === null ? 'unrated' : 'modelled',
      confidence: 'low',
      sampleCount: 12,
      observedSampleCount: 0,
      modelledSampleCount: 12,
      unratedSampleCount: 0,
      monitorCount: 0,
      timestamps: { observedAt: null, modelledAt: null },
    },
    flags: { cleanest: false, fastest: false, direct: false },
    visualRole: 'standard',
    attribution: 'test',
    ...(segPm
      ? {
          mapData: {
            schemaVersion: 1 as const,
            algorithmVersion: 't',
            generatedAt: FUTURE,
            expiresAt: opts.expiresAt ?? FUTURE,
            coverage: {
              totalSamples: n + 1,
              ratedSamples: n + 1,
              observedSamples: 0,
              modelledSamples: n + 1,
              unratedSamples: 0,
              ratedFraction: 1,
              observedFraction: 0,
              modelledFraction: 1,
            },
            uncertainty: { level: 'low' as const, unratedFraction: 0 },
            samples,
            segments: segPm.map((p, i) => ({
              id: id + '-s' + i,
              geometry: {
                type: 'LineString' as const,
                coordinates: [
                  [77 + i * 0.01, 12],
                  [77 + (i + 1) * 0.01, 12],
                ] as const,
              },
              startSampleIndex: i,
              endSampleIndex: i + 1,
              rating: 'moderate' as const,
              summary: {
                estimatedPm25: p,
                sourceMix: 'modelled' as const,
                sampleCount: 2,
                observedSampleCount: 0,
                modelledSampleCount: 2,
                unratedSampleCount: 0,
                sourceIds: [],
                timestamps: { observedAt: null, modelledAt: null },
                validAt: null,
              },
            })),
          },
        }
      : {}),
  };
}

describe('buildStretches', () => {
  it('merges adjacent segments in the same band and sizes them by progress', () => {
    const r = route('a', 40, 40, {
      km: 4,
      segPm: [20, 25, 45, 50, 20, 22, 21, 20],
    });
    const s = buildStretches(r)!;
    expect(s.map((x) => x.band)).toEqual(['green', 'yellow', 'green']);
    expect(s.map((x) => x.km)).toEqual([1, 1, 2]);
    expect(s[1].segmentIds).toEqual(['a-s2', 'a-s3']);
    expect(s[2].fromKm).toBeCloseTo(2);
    expect(s[0].pm25).toBeCloseTo(22.5);
  });
  it('folds a stretch shorter than 0.2 km into the nearest neighbour', () => {
    const r = route('a', 40, 40, {
      km: 2,
      segPm: [20, 20, 45, 20, 20, 20, 20, 20, 20, 20],
    });
    const s = buildStretches(r)!;
    expect(s).toHaveLength(1);
    expect(s[0].band).toBe('green');
  });
  it('keeps unrated stretches unrated and never merges them into rated ones', () => {
    const r = route('a', 40, 40, {
      km: 4,
      segPm: [20, 20, null, null, 70, 70, 70, 70],
    });
    const s = buildStretches(r)!;
    expect(s.map((x) => x.band)).toEqual(['green', 'slate', 'orange']);
    expect(s[1].pm25).toBeNull();
  });
  it('returns null without map data or after it expires', () => {
    expect(buildStretches(route('a', 40, 40))).toBeNull();
    expect(
      buildStretches(
        route('a', 40, 40, {
          segPm: [20, 70],
          expiresAt: new Date(Date.now() - 1000).toISOString(),
        }),
      ),
    ).toBeNull();
  });
  it('reports extremes only when the bands differ', () => {
    const mixed = buildStretches(
      route('a', 40, 40, { segPm: [20, 20, 70, 70] }),
    )!;
    const e = extremes(mixed)!;
    expect(e.cleanest.band).toBe('green');
    expect(e.worst.band).toBe('orange');
    expect(
      extremes(
        buildStretches(route('b', 40, 40, { segPm: [20, 20, 20, 20] }))!,
      ),
    ).toBeNull();
  });
});

describe('compareRoutes', () => {
  it('gives no titles to one route or to routes that are effectively the same', () => {
    expect([...compareRoutes([route('a', 40, 30)]).titles.values()]).toEqual([
      null,
    ]);
    const same = compareRoutes([
      route('a', 70, 32.8),
      route('b', 70, 32.8),
      route('c', 71, 32.8),
    ]);
    expect([...same.titles.values()]).toEqual([null, null, null]);
    expect(verdictFor(route('a', 70, 32.8), same)).toEqual({ kind: 'allSame' });
  });
  it('titles cleanest / balanced / fastest from the data', () => {
    const routes = [
      route('clean', 40, 25),
      route('mid', 34, 40),
      route('fast', 30, 70),
    ];
    const c = compareRoutes(routes);
    expect(c.titles.get('clean')).toBe('cleanest');
    expect(c.titles.get('mid')).toBe('balanced');
    expect(c.titles.get('fast')).toBe('fastest');
  });
  it('merges to one title when a route is both, and does not invent Balanced', () => {
    const c = compareRoutes([
      route('a', 30, 25),
      route('b', 40, 60),
      route('c', 45, 70),
    ]);
    expect(c.titles.get('a')).toBe('both');
    expect(c.titles.get('b')).toBeNull();
    expect(verdictFor(route('a', 30, 25), c)).toEqual({ kind: 'best' });
  });
  it('never crowns an unrated route cleanest', () => {
    const c = compareRoutes([route('a', 30, null), route('b', 40, 50)]);
    expect(c.cleanest.has('a')).toBe(false);
    expect(verdictFor(route('a', 30, null), c)).toBeNull();
  });
  it('differentiates routes with identical ambient PM2.5 using corridor-adjusted exposure', () => {
    const green: RouteOption = {
      ...route('park', 42, 30),
      environment: {
        greenScore: 84,
        greenCoverRatio: 0.48,
        treeCanopyRatio: 0.25,
        highwayRatio: 0.08,
        quietWayRatio: 0.76,
        waterRatio: 0.1,
        unpavedRatio: 0,
        hotspotRatio: 0,
        ascentMeters: 12,
        steepRatio: 0,
        exposureFactor: 0.85,
        adjustedPm25: 25.5,
        context: { pm10: 32, no2: 20, ozone: 45, uvIndex: 4 },
        highlights: ['trees', 'avoids-highways'],
        sources: ['osm-tiles'],
      },
    };
    const highway: RouteOption = {
      ...route('hwy', 38, 30),
      environment: {
        greenScore: 22,
        greenCoverRatio: 0.04,
        treeCanopyRatio: 0,
        highwayRatio: 0.82,
        quietWayRatio: 0.1,
        waterRatio: 0,
        unpavedRatio: 0.1,
        hotspotRatio: 0.1,
        ascentMeters: 25,
        steepRatio: 0.05,
        exposureFactor: 1.18,
        adjustedPm25: 35.4,
        context: { pm10: 32, no2: 20, ozone: 45, uvIndex: 4 },
        highlights: ['busy-roads'],
        sources: ['osm-tiles'],
      },
    };
    const c = compareRoutes([green, highway]);
    expect(c.titles.get('park')).toBe('cleanest');
    expect(c.titles.get('hwy')).toBe('fastest');
  });
});

describe('verdictFor', () => {
  const routes = [route('clean', 40, 25), route('fast', 30, 60)];
  const c = compareRoutes(routes);
  it('says what the cleanest route costs and gains', () => {
    const v = verdictFor(routes[0], c)!;
    expect(v).toMatchObject({
      kind: 'tradeoff',
      time: { kind: 'slower', min: 10 },
      air: { kind: 'less' },
    });
    if (v.kind === 'tradeoff' && v.air?.kind === 'less')
      expect(v.air.pct).toBe(Math.round((1 - (25 * 40) / (60 * 30)) * 100));
  });
  it('says what the fastest route costs in air', () => {
    expect(verdictFor(routes[1], c)).toMatchObject({
      kind: 'tradeoff',
      time: { kind: 'saves', min: 10 },
      air: { kind: 'moreVsClean' },
    });
  });
});

describe('nameRoutes', () => {
  const nameOf = (rs: RouteOption[]) => {
    const n = nameRoutes(rs, compareRoutes(rs));
    return rs.map((r) => n.get(r.id));
  };
  it('names each route once: cleanest, balanced, fastest', () => {
    expect(
      nameOf([
        route('clean', 40, 25),
        route('mid', 34, 40),
        route('fast', 30, 70),
      ]),
    ).toEqual([
      { kind: 'cleanest' },
      { kind: 'balanced' },
      { kind: 'fastest' },
    ]);
  });
  it('never gives two routes the same title', () => {
    // 30 and 31 min are both "about the fastest": only the 30 min route is called Fastest.
    const names = nameOf([
      route('a', 31, 70),
      route('b', 30, 70),
      route('c', 45, 25),
    ]);
    expect(names).toEqual([
      { kind: 'ordinal', n: 1 },
      { kind: 'fastest' },
      { kind: 'cleanest' },
    ]);
    const titles = names
      .map((n) => (n && n.kind !== 'ordinal' ? n.kind : null))
      .filter(Boolean);
    expect(new Set(titles).size).toBe(titles.length);
  });
  it('lets a route that is both cleanest and fastest leave the others numbered', () => {
    expect(
      nameOf([route('a', 30, 25), route('b', 31, 26), route('c', 45, 70)]),
    ).toEqual([
      { kind: 'both' },
      { kind: 'ordinal', n: 2 },
      { kind: 'ordinal', n: 3 },
    ]);
  });
  it('numbers routes that earn no title and a lone route', () => {
    expect(nameOf([route('a', 70, 32.8), route('b', 70, 32.8)])).toEqual([
      { kind: 'ordinal', n: 1 },
      { kind: 'ordinal', n: 2 },
    ]);
    expect(nameOf([route('a', 40, 30)])).toEqual([{ kind: 'ordinal', n: 1 }]);
  });
});
