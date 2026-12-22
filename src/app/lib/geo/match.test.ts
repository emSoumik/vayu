import { describe, expect, it } from 'vitest';
import { matchRange } from './match';

describe('matchRange', () => {
  it('matches ASCII strings with word-boundary priority and whitespace folding', () => {
    expect(matchRange('New Delhi, India', 'delhi')).toEqual([4, 9]);
    expect(matchRange('abroad road', 'road')).toEqual([7, 11]);
    expect(matchRange('Bengaluru', '  bengal  ')).toEqual([0, 6]);
    expect(matchRange('Indiranagar', 'zzz')).toBeNull();
    expect(matchRange('Indiranagar', '   ')).toBeNull();
  });

  it('matches accented and Unicode strings consistently with word-boundary priority', () => {
    expect(matchRange('Café de Flore', 'cafe')).toEqual([0, 4]);
    expect(matchRange('São Paulo', 'sao')).toEqual([0, 3]);
    expect(matchRange('Bengaluru — बेंगलुरु', 'बेंगलुरु')).toEqual([12, 20]);
    expect(matchRange('Düsseldorf', 'duss')).toEqual([0, 4]);
  });
});
