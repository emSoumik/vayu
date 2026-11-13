import { describe, expect, it } from 'vitest';
import { sampleRouteEvenly } from './sampling';

describe('sampleRouteEvenly', () => {
  it('includes both endpoints and caps a route at twelve evenly-spaced samples', () => {
    const samples = sampleRouteEvenly(
      Array.from({ length: 30 }, (_, index) => [index, 0] as const),
    );
    expect(samples).toHaveLength(12);
    expect(samples[0].coordinate).toEqual([0, 0]);
    expect(samples.at(-1)?.coordinate).toEqual([29, 0]);
    expect(samples[0].weight).toBeCloseTo(1 / 22);
    expect(samples[1].weight).toBeCloseTo(1 / 11);
    expect(samples.at(-1)?.weight).toBeCloseTo(1 / 22);
    expect(samples.reduce((sum, sample) => sum + sample.weight, 0)).toBeCloseTo(
      1,
    );
  });

  it('does not invent samples for an empty geometry', () => {
    expect(sampleRouteEvenly([])).toEqual([]);
  });
});
