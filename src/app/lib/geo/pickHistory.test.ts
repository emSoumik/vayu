import { beforeEach, describe, expect, it } from 'vitest';
import {
  LAST_FIX_MAX_AGE_MS,
  LAST_FIX_STORAGE_KEY,
  readLastFix,
  rememberFix,
} from './lastFix';
import {
  clearPicks,
  MAX_PICKS,
  pickToPlace,
  PICKS_STORAGE_KEY,
  readPicks,
  recordPick,
} from './pickHistory';
import { HALF_LIFE_DAYS } from './placeRank';

const NOW = 1_800_000_000_000;
const DAY = 86_400_000;
const station = {
  id: 'N1',
  name: 'Indiranagar Metro Station',
  area: 'Indiranagar 1st Stage, Bengaluru',
  latitude: 12.978,
  longitude: 77.639,
  category: 'station' as const,
  countryCode: 'IN',
};

beforeEach(() => window.localStorage.clear());

describe('pickHistory', () => {
  it('counts repeat picks with decay and remembers the words typed', () => {
    recordPick(station, 'metro', NOW);
    recordPick(station, 'Indira', NOW + HALF_LIFE_DAYS * DAY);
    const [p] = readPicks();
    expect(p).toMatchObject({
      id: 'N1',
      count: 2,
      tokens: ['indira', 'metro'],
      lastAt: NOW + HALF_LIFE_DAYS * DAY,
    });
    expect(p.score).toBeCloseTo(1.5);
  });
  it('treats the same kind of place within 150 m as the same pick (station node vs its building)', () => {
    recordPick(station, 'metro', NOW);
    recordPick(
      { ...station, id: 'W2', name: 'Indiranagar', latitude: 12.9785 },
      'metro',
      NOW,
    );
    recordPick(
      { ...station, id: 'N3', category: 'food', name: 'Beijing Bites' },
      'food',
      NOW,
    );
    expect(readPicks().map((p) => [p.id, p.count])).toEqual([
      ['W2', 2],
      ['N3', 1],
    ]);
  });
  it('ignores unreadable storage and bad entries', () => {
    window.localStorage.setItem(PICKS_STORAGE_KEY, '{not json');
    expect(readPicks()).toEqual([]);
    window.localStorage.setItem(PICKS_STORAGE_KEY, JSON.stringify({ a: 1 }));
    expect(readPicks()).toEqual([]);
    window.localStorage.setItem(
      PICKS_STORAGE_KEY,
      JSON.stringify([
        null,
        { id: 1 },
        { ...station, score: 'x', lastAt: NOW, count: 1, tokens: [] },
        {
          ...station,
          category: 'spaceport',
          score: 1,
          lastAt: NOW,
          count: 1,
          tokens: [],
        },
        { ...station, score: 1, lastAt: NOW, count: 1, tokens: ['metro', 7] },
      ]),
    );
    expect(readPicks()).toEqual([
      expect.objectContaining({ id: 'N1', tokens: ['metro'] }),
    ]);
    expect(recordPick(station, 'metro', NOW)).toHaveLength(1);
  });
  it('keeps at most MAX_PICKS, forgetting the weakest habit', () => {
    recordPick(station, 'metro', NOW);
    recordPick(station, 'metro', NOW);
    for (let i = 0; i < MAX_PICKS + 5; i += 1)
      recordPick(
        { ...station, id: `x${i}`, latitude: 10 + i * 0.01 },
        'x',
        NOW - DAY * 90,
      );
    const list = readPicks();
    expect(list).toHaveLength(MAX_PICKS);
    expect(list[0].id).toBe('N1');
  });
  it('turns a pick back into a result row, and clears', () => {
    const [p] = recordPick(station, 'metro', NOW);
    expect(pickToPlace(p)).toEqual({
      id: 'N1',
      name: station.name,
      area: station.area,
      latitude: 12.978,
      longitude: 77.639,
      kind: 'station',
      category: 'station',
      countryCode: 'IN',
    });
    clearPicks();
    expect(readPicks()).toEqual([]);
  });
});

describe('lastFix', () => {
  it('stores a fix rounded to about 1 km and reads it back while fresh', () => {
    rememberFix({ latitude: 12.97834, longitude: 77.64081 }, NOW);
    expect(
      JSON.parse(window.localStorage.getItem(LAST_FIX_STORAGE_KEY)!),
    ).toEqual({ latitude: 12.98, longitude: 77.64, at: NOW });
    expect(readLastFix(NOW + 1000)).toEqual({
      latitude: 12.98,
      longitude: 77.64,
      at: NOW,
    });
    expect(readLastFix(NOW + LAST_FIX_MAX_AGE_MS + 1)).toBeNull();
  });
  it('is null for anything unreadable', () => {
    window.localStorage.setItem(LAST_FIX_STORAGE_KEY, 'oops');
    expect(readLastFix(NOW)).toBeNull();
    window.localStorage.setItem(
      LAST_FIX_STORAGE_KEY,
      JSON.stringify({ latitude: 200, longitude: 1, at: NOW }),
    );
    expect(readLastFix(NOW)).toBeNull();
    rememberFix({ latitude: Number.NaN, longitude: 1 }, NOW);
    expect(readLastFix(NOW)).toBeNull();
  });
});
