import { describe, expect, it } from 'vitest';
import { healthDemo } from './healthDemo';

describe('wellbeing demo fixture', () => {
  it('keeps the demo clearly non-medical and free of physiological measures', () => {
    expect(healthDemo).toEqual({
      wellbeingCue: 78,
      insight:
        'Illustrative wellbeing demo only. It is not based on your body or health.',
    });
    expect(JSON.stringify(healthDemo)).not.toMatch(
      /breath|lung|rate|rpm|typical|clinical/i,
    );
  });
});
