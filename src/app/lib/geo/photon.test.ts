import { describe, expect, it } from 'vitest';
import {
  categoryOf,
  localityFromPhoton,
  normalisePhoton,
  parsePhoton,
} from './photon';

const feat = (p: Record<string, unknown>, lon = 77.64, lat = 12.97) => ({
  properties: p,
  geometry: { type: 'Point', coordinates: [lon, lat] },
});

describe('categoryOf', () => {
  it('maps the tags real Indian places come with', () => {
    expect(
      categoryOf({
        osm_key: 'building',
        osm_value: 'train_station',
        name: 'Indiranagar Metro Station',
      }),
    ).toBe('station');
    expect(categoryOf({ osm_key: 'railway', osm_value: 'station' })).toBe(
      'station',
    );
    expect(
      categoryOf({
        osm_key: 'highway',
        osm_value: 'bus_stop',
        name: 'MG Road Metro Station',
      }),
    ).toBe('station');
    expect(
      categoryOf({
        osm_key: 'highway',
        osm_value: 'bus_stop',
        name: 'ISKCON Temple',
      }),
    ).toBe('busStop');
    expect(categoryOf({ osm_key: 'amenity', osm_value: 'fast_food' })).toBe(
      'food',
    );
    expect(categoryOf({ osm_key: 'amenity', osm_value: 'hospital' })).toBe(
      'health',
    );
    expect(categoryOf({ osm_key: 'shop', osm_value: 'mall' })).toBe('shop');
    expect(categoryOf({ osm_key: 'leisure', osm_value: 'park' })).toBe('park');
    expect(categoryOf({ osm_key: 'tourism', osm_value: 'hotel' })).toBe(
      'hotel',
    );
    expect(categoryOf({ osm_key: 'aeroway', osm_value: 'aerodrome' })).toBe(
      'airport',
    );
    expect(
      categoryOf({
        osm_key: 'highway',
        osm_value: 'unclassified',
        type: 'street',
      }),
    ).toBe('street');
    expect(
      categoryOf({
        osm_key: 'place',
        osm_value: 'neighbourhood',
        type: 'locality',
      }),
    ).toBe('area');
  });
  it('drops lines, land use, parking and map notes', () => {
    expect(categoryOf({ osm_key: 'railway', osm_value: 'subway' })).toBeNull();
    expect(
      categoryOf({ osm_key: 'railway', osm_value: 'proposed' }),
    ).toBeNull();
    expect(
      categoryOf({ osm_key: 'landuse', osm_value: 'residential' }),
    ).toBeNull();
    expect(categoryOf({ osm_key: 'amenity', osm_value: 'parking' })).toBeNull();
    expect(categoryOf({ osm_key: 'information', osm_value: 'map' })).toBeNull();
  });
});

describe('normalisePhoton', () => {
  const payload = {
    features: [
      feat({
        osm_type: 'W',
        osm_id: 1,
        name: 'Indiranagar Metro Station',
        osm_key: 'building',
        osm_value: 'train_station',
        street: 'Chinmaya Mission Hospital Road',
        district: 'Hoysala Nagara Central',
        city: 'Bengaluru',
        state: 'Karnataka',
        country: 'India',
        countrycode: 'in',
      }),
      feat({
        osm_type: 'W',
        osm_id: 2,
        name: 'Namma Metro - Reach 1',
        osm_key: 'railway',
        osm_value: 'subway',
        city: 'Bengaluru',
      }),
      feat(
        {
          osm_type: 'N',
          osm_id: 3,
          name: 'Truffles',
          osm_key: 'amenity',
          osm_value: 'cafe',
          city: 'Swansea',
        },
        -3.9,
        51.6,
      ),
      feat(
        {
          osm_type: 'N',
          osm_id: 4,
          name: 'Truffles',
          osm_key: 'amenity',
          osm_value: 'cafe',
          street: '1st A Cross Road',
          locality: 'Koramangala 7th Block',
          city: 'Bengaluru',
        },
        77.62,
        12.93,
      ),
      feat(
        {
          osm_type: 'N',
          osm_id: 5,
          name: 'Truffles',
          osm_key: 'amenity',
          osm_value: 'cafe',
          city: 'Bengaluru',
        },
        77.62,
        12.9301,
      ),
      { properties: { name: 'No coordinates' }, geometry: {} },
    ],
  };
  it('drops noise, repeats and rows without coordinates; builds the second line without repeating the name', () => {
    const rows = normalisePhoton(payload);
    expect(rows.map((r) => r.name)).toEqual([
      'Indiranagar Metro Station',
      'Truffles',
      'Truffles',
    ]);
    expect(rows[0]).toMatchObject({
      category: 'station',
      area: 'Chinmaya Mission Hospital Road, Hoysala Nagara Central, Bengaluru',
      countryCode: 'IN',
      id: 'W1',
    });
  });
  it('lists places near the bias point before the rest of the world', () => {
    const rows = normalisePhoton(payload, 8, {
      latitude: 12.97,
      longitude: 77.59,
    });
    expect(rows.map((r) => r.area.split(',').at(-1)?.trim())).toEqual([
      'Bengaluru',
      'Bengaluru',
      'Swansea',
    ]);
  });
  it('parsePhoton keeps every listable row in Photon order', () => {
    expect(parsePhoton(payload).map((r) => r.id)).toEqual(['W1', 'N3', 'N4']);
  });
  it('returns [] for anything that is not a Photon response', () => {
    expect(normalisePhoton(null)).toEqual([]);
    expect(normalisePhoton({ features: 'x' })).toEqual([]);
  });
});

describe('localityFromPhoton', () => {
  it('names the popular area (not the stage or the ward), then the district, then the city', () => {
    expect(
      localityFromPhoton({
        features: [
          feat({
            type: 'street',
            name: '100 Feet Road',
            street: '100 Feet Road',
            locality: 'Indiranagar 1st Stage',
            district: 'Hoysala Nagara Central',
            city: 'Bengaluru',
            state: 'Karnataka',
          }),
        ],
      }),
    ).toEqual({
      name: 'Indiranagar',
      area: 'Bengaluru, Karnataka',
      street: '100 Feet Road',
    });
    expect(
      localityFromPhoton({
        features: [
          feat({
            type: 'house',
            name: 'x',
            district: 'Koramangala',
            city: 'Bengaluru',
            state: 'Karnataka',
          }),
        ],
      }),
    ).toMatchObject({ name: 'Koramangala' });
    expect(
      localityFromPhoton({
        features: [
          feat({
            type: 'house',
            name: 'x',
            city: 'Pune',
            state: 'Maharashtra',
          }),
        ],
      }),
    ).toEqual({ name: 'Pune', area: 'Maharashtra' });
  });
  it('is null over open water or a bad response', () => {
    expect(localityFromPhoton({ features: [] })).toBeNull();
    expect(localityFromPhoton(null)).toBeNull();
  });
});
