import { describe, expect, it } from 'vitest';
import { deriveRouteMapData } from './route-segments';
import type { MapDataSample } from './types';

const modelled = (pm25: number) => ({
  modelled: {
    kind: 'modelled' as const,
    pm25,
    timestamp: '2026-08-13T10:00:00.000Z',
    sourceIds: ['open-meteo'],
  },
});

const unrated = () => ({ modelled: null });

function sample(
  progress: number,
  evidence: MapDataSample['evidence'],
): MapDataSample {
  return { coordinate: [progress * 10, 0], progress, weight: 0.25, evidence };
}

describe('deriveRouteMapData', () => {
  it('creates versioned immutable evidence and truthful weighted coverage', () => {
    const data = deriveRouteMapData({
      routeId: 'ors-1',
      geometry: [
        [0, 0],
        [0, 10],
        [10, 10],
      ],
      samples: [
        sample(0, modelled(10)),
        sample(0.25, modelled(25)),
        sample(0.75, unrated()),
        sample(1, modelled(50)),
      ],
      generatedAt: '2026-08-13T10:00:00.000Z',
      expiresAt: '2026-08-13T10:15:00.000Z',
      uncertaintyLevel: 'low',
    });

    expect(data).toMatchObject({
      schemaVersion: 1,
      algorithmVersion: 'route-samples-v1',
      coverage: {
        totalSamples: 4,
        ratedSamples: 3,
        unratedSamples: 1,
        ratedFraction: 0.75,
      },
    });
    expect(data.samples[0].evidence).toEqual(modelled(10));
    expect(data.samples[1].evidence).toEqual(modelled(25));
    expect(data.samples[2].evidence).toEqual(unrated());
    expect(Object.isFrozen(data.samples[0].evidence)).toBe(true);
    expect(Object.isFrozen(data.samples[0].evidence.modelled?.sourceIds)).toBe(
      true,
    );
  });

  it('keeps every intermediate provider vertex when slicing segment LineStrings', () => {
    const data = deriveRouteMapData({
      routeId: 'ors-1',
      geometry: [
        [0, 0],
        [0, 10],
        [10, 10],
      ],
      samples: [
        sample(0, modelled(10)),
        sample(0.25, modelled(20)),
        sample(0.75, modelled(40)),
        sample(1, modelled(80)),
      ],
      generatedAt: '2026-08-13T10:00:00.000Z',
      expiresAt: '2026-08-13T10:15:00.000Z',
      uncertaintyLevel: 'low',
    });

    expect(data.segments.map((segment) => segment.geometry)).toEqual([
      {
        type: 'LineString',
        coordinates: [
          [0, 0],
          [0, 5],
        ],
      },
      {
        type: 'LineString',
        coordinates: [
          [0, 5],
          [0, 10],
          [5, 10],
        ],
      },
      {
        type: 'LineString',
        coordinates: [
          [5, 10],
          [10, 10],
        ],
      },
    ]);
    expect(data.segments.map((segment) => segment.id)).toEqual([
      'ors-1:segment:1',
      'ors-1:segment:2',
      'ors-1:segment:3',
    ]);
    expect(data.segments.map((segment) => segment.rating)).toEqual([
      'lowest',
      'lowest',
      'higher',
    ]);
    expect(data.segments[1].summary).toMatchObject({
      estimatedPm25: 30,
      sourceMix: 'modelled',
      modelledSampleCount: 2,
      validAt: '2026-08-13T10:00:00.000Z',
    });
  });

  it('does not assign a relative air rating to segments without evidence', () => {
    const data = deriveRouteMapData({
      routeId: 'ors-1',
      geometry: [
        [0, 0],
        [10, 0],
      ],
      samples: [sample(0, unrated()), sample(1, unrated())],
      generatedAt: '2026-08-13T10:00:00.000Z',
      expiresAt: '2026-08-13T10:15:00.000Z',
      uncertaintyLevel: 'unrated',
    });
    expect(data.segments[0].rating).toBe('unrated');
    expect(data.coverage.ratedFraction).toBe(0);
  });

  it('keeps a segment unrated when only one endpoint has evidence', () => {
    const data = deriveRouteMapData({
      routeId: 'ors-1',
      geometry: [
        [0, 0],
        [10, 0],
      ],
      samples: [sample(0, modelled(10)), sample(1, unrated())],
      generatedAt: '2026-08-13T10:00:00.000Z',
      expiresAt: '2026-08-13T10:15:00.000Z',
      uncertaintyLevel: 'low',
    });
    expect(data.segments[0].rating).toBe('unrated');
    expect(data.segments[0].summary.estimatedPm25).toBeNull();
  });
});
