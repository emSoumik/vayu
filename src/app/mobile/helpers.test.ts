import { describe, expect, it } from 'vitest';
import type { SavedPlace } from '../data/profile';
import { placeTitle } from './helpers';

const s = (k: string) =>
  k === 'myLocation' ? 'My location' : k === 'kindHome' ? 'Home' : k;
const base = {
  id: 'p',
  kind: 'other' as const,
  latitude: 12.9,
  longitude: 77.4,
};

describe('placeTitle', () => {
  it('shows My location with the locality for a GPS place', () => {
    const p: SavedPlace = {
      ...base,
      name: 'Kengeri',
      area: 'Kengeri, Bengaluru',
      fromGps: true,
    };
    expect(placeTitle(p, s as never)).toEqual({
      gps: true,
      title: 'My location',
      detail: 'Kengeri',
      sub: 'Kengeri, Bengaluru',
    });
  });
  it('never shows coordinates for an unnamed one', () => {
    const p: SavedPlace = {
      ...base,
      name: 'My location',
      area: '12.902, 77.478',
    };
    expect(placeTitle(p, s as never)).toEqual({
      gps: true,
      title: 'My location',
      detail: '',
      sub: '',
    });
  });
  it('keeps other places as they are', () => {
    const p: SavedPlace = {
      ...base,
      name: 'Home',
      area: 'Indiranagar, Bengaluru',
      kind: 'home',
    };
    expect(placeTitle(p, s as never)).toMatchObject({
      gps: false,
      title: 'Home',
      detail: '',
    });
  });
});
