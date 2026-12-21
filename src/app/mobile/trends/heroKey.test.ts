import { describe, expect, it } from 'vitest';
import { heroKey } from './heroKey';
import { LEDGER_COPY } from '../today/sections/ledgerCopy';

describe('heroKey', () => {
  it('maps the average to one headline per band', () => {
    expect(
      [0, 50, 51, 100, 101, 150, 151, 200, 201, 300, 301].map(heroKey),
    ).toEqual([
      'heroB0',
      'heroB0',
      'heroB1',
      'heroB1',
      'heroB2',
      'heroB2',
      'heroB3',
      'heroB3',
      'heroB4',
      'heroB4',
      'heroB5',
    ]);
    expect(heroKey(null)).toBe('heroB0');
  });
  it('has en, hi and kn copy for each', () => {
    for (let b = 0; b <= 5; b++) {
      const c = LEDGER_COPY[('heroB' + b) as 'heroB0'];
      expect(c.en && c.hi && c.kn).toBeTruthy();
    }
  });
});
