import { describe, expect, it } from 'vitest';
import type { Verdict } from './guide';
import { guideFor } from './guide';
import { UCOPY } from './forYouCopy';
import { SHORT_VERDICT, STRIP, verdictOf } from './verdict';

const ALL: Verdict[] = [
  'good',
  'easy',
  'avoid',
  'open',
  'shut',
  'none',
  'optional',
  'n95',
  'fine',
  'care',
  'stayIn',
];

describe('short verdict copy', () => {
  it('has a non-empty en, hi and kn word for every verdict', () => {
    expect(Object.keys(SHORT_VERDICT).sort()).toEqual([...ALL].sort());
    for (const v of ALL)
      for (const lang of ['en', 'hi', 'kn'] as const)
        expect(UCOPY[SHORT_VERDICT[v]][lang].trim()).not.toBe('');
  });

  it('keeps every word short enough for a quarter-width column (two words at most)', () => {
    for (const v of ALL)
      for (const lang of ['en', 'hi', 'kn'] as const)
        expect(
          UCOPY[SHORT_VERDICT[v]][lang].trim().split(/\s+/).length,
        ).toBeLessThanOrEqual(2);
  });

  it('has labels in all three languages for the four columns', () => {
    for (const k of STRIP)
      for (const lang of ['en', 'hi', 'kn'] as const)
        expect(UCOPY[k][lang].trim()).not.toBe('');
  });
});

describe('strip columns', () => {
  it('reads the guide in column order, and nothing without an AQI', () => {
    const g = guideFor(170);
    expect(STRIP.map((k) => verdictOf(g, k))).toEqual([
      'avoid',
      'shut',
      'n95',
      'stayIn',
    ]);
    expect(STRIP.map((k) => verdictOf(null, k))).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });
});
