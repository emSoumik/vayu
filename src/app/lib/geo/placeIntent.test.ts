import { describe, expect, it } from 'vitest';
import {
  isCategoryWord,
  nextMetroCity,
  parseQuery,
  tokensOf,
} from './placeIntent';

const id = (q: string) => parseQuery(q).intent?.id ?? null;

describe('parseQuery', () => {
  it('finds the category of a bare word, a plural, and "near me"', () => {
    expect(id('metro')).toBe('metro');
    expect(id('Metros')).toBe('metro');
    expect(parseQuery('nearest metro near me')).toMatchObject({
      rest: [],
      categoryWords: ['metro'],
    });
    expect(id('atm')).toBe('atm');
    expect(id('Café')).toBe('cafe');
    expect(id('hospitals')).toBe('hospital');
    expect(id('bus stop')).toBe('busStop');
    expect(id('bus stand')).toBe('busStation');
    expect(id('petrol bunk')).toBe('fuel');
    expect(id('airport')).toBe('airport');
  });
  it('prefers the longest phrase ("gas station" over "station")', () => {
    expect(id('gas station')).toBe('fuel');
    expect(id('railway station')).toBe('train');
    expect(id('metro station')).toBe('metro');
  });
  it('splits a category from a name', () => {
    expect(parseQuery('metro indiranagar')).toMatchObject({
      rest: ['indiranagar'],
      categoryWords: ['metro'],
    });
    expect(parseQuery('Indiranagar Metro')).toMatchObject({
      rest: ['indiranagar'],
      categoryWords: ['metro'],
    });
    expect(parseQuery('cubbon park')).toMatchObject({
      rest: ['cubbon'],
      categoryWords: ['park'],
    });
  });
  it('knows the Hindi and Kannada words', () => {
    expect(id('मेट्रो')).toBe('metro');
    expect(id('बस स्टॉप')).toBe('busStop');
    expect(id('अस्पताल')).toBe('hospital');
    expect(id('ಮೆಟ್ರೋ')).toBe('metro');
    expect(id('ಬಸ್ ನಿಲ್ದಾಣ')).toBe('busStation');
    expect(id('ಆಸ್ಪತ್ರೆ')).toBe('hospital');
  });
  it('matches whole words only: a name that starts like a category is a name', () => {
    expect(id('malleswaram')).toBeNull();
    expect(id('metr')).toBeNull();
    expect(id('truffles')).toBeNull();
    expect(id('parking')).toBeNull();
  });
  it('keeps Indic vowel signs inside a word', () => {
    expect(tokensOf('इंदिरा नगर')).toEqual(['इंदिरा', 'नगर']);
  });
});

describe('isCategoryWord', () => {
  it('says "metro" and "station" are words for a station, not for a cafe', () => {
    expect(isCategoryWord('metro', 'station')).toBe(true);
    expect(isCategoryWord('stations', 'station')).toBe(true);
    expect(isCategoryWord('metro', 'food')).toBe(false);
    expect(isCategoryWord('coffee', 'food')).toBe(true);
    expect(isCategoryWord('metro', undefined)).toBe(false);
    expect(isCategoryWord('met', 'station')).toBe(false);
    expect(isCategoryWord('station', 'place')).toBe(false);
  });
});

describe('nextMetroCity', () => {
  it('is the nearest metro city that is not your own', () => {
    expect(nextMetroCity({ latitude: 12.97, longitude: 77.59 })?.name).toBe(
      'Chennai',
    );
    expect(nextMetroCity({ latitude: 28.61, longitude: 77.21 })?.name).toBe(
      'Meerut',
    );
    expect(
      nextMetroCity({ latitude: 28.46, longitude: 77.03 })?.name,
    ).not.toMatch(/Delhi|Noida/);
    expect(nextMetroCity({ latitude: 12.3, longitude: 76.65 })?.name).toBe(
      'Bengaluru',
    );
  });
  it('is null far from every metro city in the list', () => {
    expect(nextMetroCity({ latitude: 51.51, longitude: -0.13 })).toBeNull();
  });
});
