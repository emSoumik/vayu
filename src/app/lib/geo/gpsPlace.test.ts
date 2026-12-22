import { describe, expect, it } from 'vitest';
import type { SavedPlace } from '../../data/profile';
import {
  NAMING_V,
  gpsPatch,
  gpsSubtitle,
  isGpsPlace,
  needsNaming,
} from './gpsPlace';

const base = {
  id: 'p',
  kind: 'other' as const,
  latitude: 12.9,
  longitude: 77.4,
};
const legacy: SavedPlace = {
  ...base,
  name: 'My location',
  area: '12.902, 77.478',
};
const named: SavedPlace = {
  ...base,
  name: 'Kengeri',
  area: 'Kengeri, Bengaluru',
  fromGps: true,
};
const home: SavedPlace = {
  ...base,
  name: 'Home',
  area: 'Indiranagar, Bengaluru',
  kind: 'home',
};

describe('gpsPlace', () => {
  it('recognises GPS places, including legacy and translated ones', () => {
    expect(isGpsPlace(legacy)).toBe(true);
    expect(isGpsPlace({ ...base, name: 'मेरी लोकेशन', area: 'Bengaluru' })).toBe(
      true,
    );
    expect(isGpsPlace(named)).toBe(true);
    expect(isGpsPlace(home)).toBe(false);
  });
  it('needs naming only while unnamed', () => {
    expect(needsNaming(legacy)).toBe(true);
    expect(needsNaming({ ...named, namedV: NAMING_V })).toBe(false);
    // Named by an older rule: renamed once.
    expect(needsNaming({ ...named, namedV: undefined })).toBe(true);
    expect(needsNaming(home)).toBe(false);
  });
  it('never returns coordinates as a subtitle', () => {
    expect(gpsSubtitle(legacy)).toBe('');
    expect(gpsSubtitle(named)).toBe('Kengeri, Bengaluru');
    expect(gpsSubtitle({ ...named, area: 'Bengaluru, Karnataka' })).toBe(
      'Kengeri, Bengaluru, Karnataka',
    );
  });
  it('patches a GPS duplicate but not a named place', () => {
    const incoming = {
      name: 'Kengeri',
      area: 'Kengeri, Bengaluru',
      kind: 'other' as const,
      latitude: 12.9,
      longitude: 77.4,
      fromGps: true,
    };
    expect(gpsPatch(legacy, incoming)).toEqual({
      name: 'Kengeri',
      area: 'Kengeri, Bengaluru',
      fromGps: true,
      namedV: NAMING_V,
    });
    expect(gpsPatch(home, incoming)).toBeNull();
    expect(gpsPatch(legacy, { ...incoming, fromGps: undefined })).toBeNull();
  });
});
