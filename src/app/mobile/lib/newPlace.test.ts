import { describe, expect, it } from 'vitest';
import {
  MAX_PLACE_NAME,
  clearVayuStorage,
  composeArea,
  describeGeolocationError,
  validateNewPlace,
} from './newPlace';

const indiranagar = { name: 'Indiranagar Metro', lat: 12.97841, lng: 77.64082 };

describe('validateNewPlace', () => {
  it('requires a spot', () => {
    expect(validateNewPlace({ name: 'Gym', point: null })).toMatchObject({
      ok: false,
    });
  });

  it('accepts a point inside Bengaluru and rounds coordinates', () => {
    const result = validateNewPlace({ name: '  Gym  ', point: indiranagar });
    expect(result).toEqual({
      ok: true,
      place: {
        name: 'Gym',
        area: 'Indiranagar Metro, Bengaluru',
        kind: 'other',
        latitude: 12.9784,
        longitude: 77.6408,
      },
    });
  });

  it('falls back to the spot name when the name is blank and caps long names', () => {
    const blank = validateNewPlace({ name: '   ', point: indiranagar });
    expect(blank.ok && blank.place.name).toBe('Indiranagar Metro');
    const long = validateNewPlace({ name: 'x'.repeat(80), point: indiranagar });
    expect(long.ok && long.place.name).toHaveLength(MAX_PLACE_NAME);
  });

  it('accepts points anywhere in the world', () => {
    expect(
      validateNewPlace({
        name: 'London',
        point: { name: 'London', lat: 51.5, lng: -0.12 },
        timeZone: 'Europe/London',
      }),
    ).toMatchObject({
      ok: true,
      place: { name: 'London', timeZone: 'Europe/London' },
    });
  });

  it('rejects non-finite coordinates', () => {
    expect(
      validateNewPlace({
        name: 'x',
        point: { name: 'x', lat: Number.NaN, lng: 77.6 },
      }),
    ).toMatchObject({ ok: false });
  });
});

describe('composeArea', () => {
  it('leads with the place name so the headline never says the region', () => {
    expect(composeArea('London', 'England, United Kingdom')).toBe(
      'London, England, United Kingdom',
    );
    expect(composeArea('Pune', 'Pune, Maharashtra')).toBe('Pune, Maharashtra');
    expect(composeArea('Pune')).toBe('Pune');
    expect(composeArea('Pune', '  ')).toBe('Pune');
  });
});

describe('describeGeolocationError', () => {
  it('maps permission, unavailable and timeout codes', () => {
    expect(describeGeolocationError({ code: 1 })).toMatch(/denied/);
    expect(describeGeolocationError({ code: 2 })).toMatch(/unavailable/);
    expect(describeGeolocationError({ code: 3 })).toMatch(/too long/);
    expect(describeGeolocationError(undefined)).toMatch(/Could not/);
  });
});

describe('clearVayuStorage', () => {
  it('removes only vayu keys', () => {
    window.localStorage.clear();
    window.localStorage.setItem('vayu.language', 'kannada');
    window.localStorage.setItem('vayu.prefs', '{}');
    window.localStorage.setItem('other.key', 'keep');
    expect(clearVayuStorage(window.localStorage)).toBe(2);
    expect(window.localStorage.getItem('vayu.language')).toBeNull();
    expect(window.localStorage.getItem('other.key')).toBe('keep');
  });
});
