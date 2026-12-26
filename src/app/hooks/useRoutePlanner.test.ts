import { describe, expect, it } from 'vitest';
import type { SavedPlace } from '../data/profile';
import { tripStart } from './useRoutePlanner';
import { describeRouteError } from '../mobile/lib/routes-view';

describe('tripStart', () => {
  const city: SavedPlace = {
    id: 'a',
    name: 'Bengaluru',
    area: 'Bengaluru, Karnataka',
    kind: 'other',
    latitude: 12.97,
    longitude: 77.59,
  };
  const mine: SavedPlace = { ...city, name: 'Kengeri', fromGps: true };
  const device = { name: 'My location · BTM', lat: 12.91, lng: 77.61 };

  it('has no start when only a city is known', () => {
    expect(tripStart(null, null, city, 'My location')).toBeNull();
  });
  it('starts from the place saved from their own position', () => {
    expect(tripStart(null, null, mine, 'My location')).toMatchObject({
      name: 'My location · Kengeri',
      lat: 12.97,
    });
  });
  it('keeps an approximate place marked as approximate', () => {
    const start = tripStart(
      null,
      null,
      { ...mine, approximate: true },
      'My location',
    );
    expect(start?.approximate).toBe(true);
  });
  it('prefers where the device is now, and a chosen start over both', () => {
    expect(tripStart(null, device, mine, 'My location')).toBe(device);
    const chosen = { name: 'Lalbagh', lat: 12.95, lng: 77.58 };
    expect(tripStart(chosen, device, mine, 'My location')).toBe(chosen);
  });
});

describe('describeRouteError', () => {
  it('explains a missing route service in development on 404', () => {
    const v = describeRouteError('Route request failed (404).');
    expect(v.kind).toBe('service-unavailable');
    expect(v.body).toMatch(/npm run dev:api/);
  });
});
