import { describe, expect, it } from 'vitest';
import { parseQuery } from './placeIntent';
import {
  affinity,
  applyAffinity,
  dedupeNearby,
  distanceGuard,
  frecency,
  HALF_LIFE_DAYS,
  pickRelevance,
  rankNamed,
  rankNearest,
  rankPlaceHits,
  type PickSignal,
  type RankablePlace,
} from './placeRank';
import { INTENTS } from './placeIntent';

const BLR = { latitude: 12.97, longitude: 77.59 };
const DEL = { latitude: 28.61, longitude: 77.21 };
const metro = INTENTS.find((i) => i.id === 'metro')!;
const DAY = 86_400_000;
const NOW = 1_800_000_000_000;

let n = 0;
/** A row about `km` east of a point (1 degree of longitude near 13N is ~108 km). */
const row = (
  name: string,
  km: number,
  extra: Partial<RankablePlace> = {},
  from = BLR,
): RankablePlace => ({
  id: `n${(n += 1)}`,
  name,
  area: 'Bengaluru',
  latitude: from.latitude,
  longitude: from.longitude + km / 108,
  category: 'station',
  ...extra,
});
const CHENNAI = { latitude: 13.08, longitude: 80.27 };

describe('dedupeNearby', () => {
  it('merges a station node and its building, keeps different kinds on one spot', () => {
    const node = row('Indiranagar', 5.4);
    const building = { ...row('Indiranagar Metro Station', 5.45), id: 'w9' };
    const cafe = row('Beijing Bites', 5.4, { category: 'food' });
    expect(
      dedupeNearby([node, building, cafe, { ...node }]).map((r) => r.name),
    ).toEqual(['Indiranagar', 'Beijing Bites']);
  });
});

describe('rankNearest (a bare category word)', () => {
  const local = [
    row('Trinity', 3.2),
    row('Cubbon Park', 1.5),
    row('Mahatma Gandhi Road', 1.9),
    row('Bangalore Cantonment', 2.2),
    row('Vidhana Soudha', 1.0),
    row('Chickpete', 1.7),
    row('Lalbagh', 2.8),
    row('Jayanagar', 4.6),
  ];
  const chennai = [
    row('Egmore', 1.5, { area: 'Chennai' }, CHENNAI),
    row('Chennai Park', 0.8, { area: 'Chennai' }, CHENNAI),
    row('Chennai Central Railway Station', 0.1, { area: 'Chennai' }, CHENNAI),
  ];

  it('lists your own city nearest first, then keeps two slots for the next city', () => {
    const out = rankNearest([...chennai, ...local], metro, BLR);
    expect(out).toHaveLength(8);
    expect(out.slice(0, 6).map((r) => r.name)).toEqual([
      'Vidhana Soudha',
      'Cubbon Park',
      'Chickpete',
      'Mahatma Gandhi Road',
      'Lalbagh',
      'Trinity',
    ]);
    // Chennai Central is mainline ("Railway"): demoted inside its city.
    expect(out.slice(6).map((r) => r.name)).toEqual(['Chennai Park', 'Egmore']);
  });

  it('puts mainline stations last for "metro"', () => {
    const out = rankNearest(local, metro, BLR, 7);
    expect(out.at(-1)?.name).toBe('Jayanagar');
    expect(out.map((r) => r.name)).not.toContain('Bangalore Cantonment');
    expect(rankNearest(local, metro, BLR, 20).at(-1)?.name).toBe(
      'Bangalore Cantonment',
    );
  });

  it('never fills the list from one far city, and orders far cities by their nearest member', () => {
    const mysuru = { latitude: 12.3, longitude: 76.65 };
    const far = [
      ...chennai,
      row('Kempegowda', 0.1, {}, BLR),
      row('Majestic', 0.5, {}, BLR),
      row('Lalbagh', 2, {}, BLR),
      row('MG Road', 1, {}, BLR),
      row('Trinity', 3, {}, BLR),
      row('Peenya', 9, {}, BLR),
    ];
    const out = rankNearest(far, metro, mysuru);
    expect(out.slice(0, 4).every((r) => r.area === 'Bengaluru')).toBe(true);
    expect(out.slice(4).map((r) => r.area)).toEqual([
      'Chennai',
      'Chennai',
      'Chennai',
    ]);
    expect(out.filter((r) => r.area === 'Bengaluru')).toHaveLength(4);
  });

  it('for "metro" in a town without one (Mysuru), lists the next metro city before the local mainline stations', () => {
    const mysuru = { latitude: 12.3, longitude: 76.65 };
    const town = [
      row('Mysuru Junction', 1, { area: 'Mysuru' }, mysuru),
      row('Chamarajapuram', 3, { area: 'Mysuru' }, mysuru),
    ];
    const city = [row('Majestic', 0.5), row('MG Road', 1.5), row('Trinity', 3)];
    expect(
      rankNearest([...town, ...city], metro, mysuru).map((r) => r.name),
    ).toEqual([
      'Majestic',
      'MG Road',
      'Trinity',
      'Chamarajapuram',
      'Mysuru Junction',
    ]);
    // A train query there is about the local stations.
    expect(
      rankNearest(
        [...town, ...city],
        INTENTS.find((i) => i.id === 'train')!,
        mysuru,
      )[0].name,
    ).toBe('Mysuru Junction');
  });

  it('drops rows of another kind, and falls back to text when nothing is of that kind', () => {
    const shop = row('Metro', 0.5, { category: 'shop' });
    expect(
      rankNearest([shop, ...local], metro, BLR).map((r) => r.name),
    ).not.toContain('Metro');
    expect(rankNearest([shop], metro, BLR).map((r) => r.name)).toEqual([
      'Metro',
    ]);
  });
});

describe('rankNamed (a name)', () => {
  it('ranks text match over distance, and distance among equal matches', () => {
    const rows = [
      row('Metro', 1, { category: 'shop' }),
      row('Indira Nagar', 0.5, { area: 'Velachery' }, CHENNAI),
      row('Indiranagar Metro Station', 5.4),
      row('Indiranagar', 5.4, { id: 'node' }),
    ];
    const out = rankNamed(rows, 'metro indiranagar', BLR);
    expect(out[0].name).toBe('Indiranagar Metro Station');
    expect(out.map((r) => r.name)).not.toContain('Indiranagar');
    expect(out.indexOf(rows[1])).toBe(1);
    const truffles = [
      row('Truffles', 9, { category: 'food' }),
      row('Truffles', 2, { category: 'food' }),
      row(
        'Truffles Swansea',
        0,
        { category: 'food', area: 'Swansea' },
        { latitude: 51.6, longitude: -3.9 },
      ),
    ];
    expect(
      rankNamed(truffles, 'truffles', BLR).map((r) => r.longitude),
    ).toEqual([
      truffles[1].longitude,
      truffles[0].longitude,
      truffles[2].longitude,
    ]);
  });

  it('keeps only a short far tail once there are enough nearby matches', () => {
    const near = [
      row('Truffles', 1, { category: 'food' }),
      row('Truffles', 3, { category: 'food' }),
      row('Truffles', 5, { category: 'food' }),
    ];
    const far = [1, 2, 3].map((i) =>
      row('Truffles', i, { category: 'food' }, DEL),
    );
    expect(rankNamed([...far, ...near], 'truffles', BLR)).toHaveLength(5);
  });

  it('keeps Photon order when nothing matches as text (a Hindi query over English names)', () => {
    const rows = [row('Majestic', 4), row('Cubbon Park', 1)];
    expect(rankNamed(rows, 'मजेस्टिक', BLR).map((r) => r.name)).toEqual([
      'Majestic',
      'Cubbon Park',
    ]);
  });
});

describe('rankPlaceHits', () => {
  it('uses tiers only for a bare category word near a point', () => {
    const rows = [row('Far One', 9), row('Near One', 1)];
    expect(rankPlaceHits(rows, 'metro near me', BLR)[0].name).toBe('Near One');
    expect(rankPlaceHits(rows, 'metro', null).map((r) => r.name)).toEqual([
      'Far One',
      'Near One',
    ]);
  });
});

const pick = (
  name: string,
  picks: number,
  extra: Partial<PickSignal> = {},
): PickSignal => ({
  id: `p-${name}`,
  name,
  area: 'Indiranagar 1st Stage, Bengaluru',
  latitude: 12.978,
  longitude: 77.639,
  category: 'station',
  score: picks,
  lastAt: NOW,
  tokens: [],
  ...extra,
});

describe('frecency and guards', () => {
  it('halves every half-life', () => {
    expect(frecency(3, NOW, NOW)).toBe(3);
    expect(frecency(4, NOW - HALF_LIFE_DAYS * DAY, NOW)).toBeCloseTo(2);
    expect(frecency(4, NOW - 2 * HALF_LIFE_DAYS * DAY, NOW)).toBeCloseTo(1);
    expect(frecency(Number.NaN, NOW, NOW)).toBe(0);
  });
  it('fades the distance guard from 75 to 300 km', () => {
    expect(distanceGuard(10)).toBe(1);
    expect(distanceGuard(187.5)).toBeCloseTo(0.5);
    expect(distanceGuard(1700)).toBe(0);
  });
  it('matches the words of the name, the area, the category and earlier queries', () => {
    const p = pick('Indiranagar Metro Station', 1);
    for (const q of [
      'metro',
      'metro indira',
      'indira',
      'indiranagar metro',
      'METRO   Indiranagar',
    ])
      expect(pickRelevance(parseQuery(q), p).relevance).toBe(1);
    expect(pickRelevance(parseQuery('cafe'), p).relevance).toBe(0);
    expect(pickRelevance(parseQuery('indiranagar cafe'), p).relevance).toBe(0);
    const node = pick('Indiranagar', 1);
    expect(pickRelevance(parseQuery('metro'), node).relevance).toBe(0.7);
    expect(
      pickRelevance(parseQuery('metro'), { ...node, tokens: ['metro'] })
        .relevance,
    ).toBe(1);
    expect(
      pickRelevance(parseQuery('hood'), { ...node, area: 'Hoodi, Bengaluru' })
        .relevance,
    ).toBe(0.6);
  });
  it('names a place explicitly only with whole words', () => {
    const p = pick('Indiranagar Metro Station', 3);
    expect(pickRelevance(parseQuery('indiranagar metro'), p).explicit).toBe(
      true,
    );
    expect(pickRelevance(parseQuery('indira'), p).explicit).toBe(false);
    expect(pickRelevance(parseQuery('metro'), p).explicit).toBe(false);
    expect(affinity(parseQuery('metro'), p, DEL, NOW).value).toBe(0);
    expect(
      affinity(parseQuery('indiranagar metro'), p, DEL, NOW).value,
    ).toBeGreaterThan(0.8);
  });
});

describe('applyAffinity', () => {
  const results = () => [
    row('Vidhana Soudha', 1),
    row('Cubbon Park', 1.5),
    row('Chickpete', 1.7),
    row('Mahatma Gandhi Road', 1.9),
    row('Lalbagh', 2.8),
    row('Trinity', 3.2),
    row('Halasuru', 4),
    row('Jayanagar', 4.6),
  ];
  const toRow = (p: PickSignal): RankablePlace => ({
    id: p.id,
    name: p.name,
    area: p.area,
    latitude: p.latitude,
    longitude: p.longitude,
    category: p.category,
  });
  const run = (
    query: string,
    picks: PickSignal[],
    here = BLR,
    list = results(),
  ) =>
    applyAffinity(list, picks, { query, here, now: NOW, toRow }).map(
      (r) => r.name,
    );

  it('returns the results untouched without a relevant habit', () => {
    expect(run('metro', [])).toEqual(results().map((r) => r.name));
    expect(run('cafe', [pick('Indiranagar Metro Station', 5)])).toEqual(
      results().map((r) => r.name),
    );
  });

  it('three picks put the place first for its own words; not in Delhi', () => {
    const habit = pick('Indiranagar Metro Station', 3, { tokens: ['metro'] });
    for (const q of [
      'metro',
      'metro indiranagar',
      'indira',
      'indiranagar metro',
    ])
      expect(run(q, [habit])[0]).toBe('Indiranagar Metro Station');
    const delhi = [
      row('Seva Teerth', 0.2, {}, DEL),
      row('Central Secretariat', 0.7, {}, DEL),
    ];
    expect(run('metro', [habit], DEL, delhi)).toEqual([
      'Seva Teerth',
      'Central Secretariat',
    ]);
  });

  it('one pick lifts a little, from the bottom', () => {
    const out = run('metro', [pick('Indiranagar Metro Station', 1)]);
    expect(out).toHaveLength(9);
    const at = out.indexOf('Indiranagar Metro Station');
    expect(at).toBeGreaterThan(2);
    expect(at).toBeLessThan(8);
  });

  it('boosts a returned row instead of adding it twice (id, or same kind within 150 m)', () => {
    const list = results();
    const habit = pick('Trinity', 3, {
      id: 'other-id',
      tokens: ['metro'],
      latitude: list[5].latitude,
      longitude: list[5].longitude,
    });
    const out = run('metro', [habit], BLR, list);
    expect(out[0]).toBe('Trinity');
    expect(out.filter((x) => x === 'Trinity')).toHaveLength(1);
    expect(out).toHaveLength(8);
  });

  it('adds at most two missing places, and only for a real match', () => {
    const picks = [
      'Indiranagar Metro Station',
      'Indiranagar Bus Stop Metro',
      'Metro Hoodi',
    ].map((name, i) => pick(name, 3, { latitude: 12.978 + i * 0.01 }));
    const out = run('metro', picks);
    expect(
      out.filter((x) => !results().some((r) => r.name === x)),
    ).toHaveLength(2);
    // "metro" for a street picked as "MG Road" is a category word of another kind: no match, no row.
    expect(
      run('metro', [
        pick('MG Road', 5, { category: 'street', tokens: ['mg', 'road'] }),
      ]),
    ).toEqual(results().map((r) => r.name));
  });

  it('does not leak a habit into other words: no prefix of a category word, no catch-all "place" category', () => {
    const one = pick('Indiranagar', 1);
    for (const q of ['tra', 'nam', 'sta', 'met'])
      expect(run(q, [one])).toEqual(results().map((r) => r.name));
    const city = pick('Cubbon Park Bandstand', 3, { category: 'place' });
    for (const q of ['atm', 'petrol', 'station'])
      expect(run(q, [city])).toEqual(results().map((r) => r.name));
    // A category word alone lifts a returned row, but does not add a missing one.
    expect(run('metro', [pick('Indiranagar', 3)])).toHaveLength(8);
    expect(run('m', [pick('Indiranagar Metro Station', 3)])).toHaveLength(8);
  });

  it('a faded habit lifts less than a fresh one', () => {
    const fresh = pick('Indiranagar Metro Station', 3);
    const old = { ...fresh, lastAt: NOW - 4 * HALF_LIFE_DAYS * DAY };
    expect(run('metro', [fresh])[0]).toBe('Indiranagar Metro Station');
    expect(run('metro', [old])[0]).not.toBe('Indiranagar Metro Station');
  });
});
