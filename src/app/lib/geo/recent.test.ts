import { beforeEach, describe, expect, it } from 'vitest';
import { addRecent, clearRecents, readRecents } from './recent';

const spot = (id: string, lat: number) => ({
  id,
  name: id,
  area: id,
  latitude: lat,
  longitude: 77,
});

describe('recents', () => {
  beforeEach(() => window.localStorage.clear());

  it('keeps city and any-place lists apart', () => {
    addRecent('city', spot('Pune', 18.5));
    addRecent('any', spot('PG hostel', 12.9));
    expect(readRecents('city').map((p) => p.id)).toEqual(['Pune']);
    expect(readRecents('any').map((p) => p.id)).toEqual(['PG hostel']);
    clearRecents('any');
    expect(readRecents('any')).toEqual([]);
    expect(readRecents('city')).toHaveLength(1);
  });

  it('removes the legacy mixed list on first read', () => {
    window.localStorage.setItem(
      'vayu.recentSearches',
      JSON.stringify([spot('Old', 1)]),
    );
    expect(readRecents('city')).toEqual([]);
    expect(window.localStorage.getItem('vayu.recentSearches')).toBeNull();
  });
});
