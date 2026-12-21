import { describe, expect, it } from 'vitest';
import { nameQuality, popularLocality, stripSubdivision } from './localityName';
import {
  CONTEXT_FIXTURES as CTX,
  FIXTURE_POINTS as AT,
  REVERSE_FIXTURES as FX,
} from './localityName.fixtures';

const f = (properties: Record<string, unknown>) => ({
  properties,
  geometry: { type: 'Point', coordinates: [77.6, 12.9] },
});
const street = (p: Record<string, unknown>) =>
  f({
    osm_key: 'highway',
    osm_value: 'residential',
    type: 'street',
    state: 'Karnataka',
    ...p,
  });

describe('popularLocality on real Photon responses', () => {
  it('names the popular area, not the ward or the block', () => {
    // The old first-feature rule said "Indiranagar 1st Stage", "Judicial Layout", "Koramangala 4th Block", "Adarsh Nagar".
    expect(popularLocality(FX.indiranagar)).toEqual({
      name: 'Indiranagar',
      area: 'Bengaluru, Karnataka',
      street: '100 Feet Road',
    });
    expect(popularLocality(FX.yelahanka)).toMatchObject({
      name: 'Yelahanka',
      area: 'Karnataka',
    });
    expect(popularLocality(FX.kengeri)).toMatchObject({
      name: 'Kengeri',
      area: 'Bengaluru, Karnataka',
    });
    // No city field here; the district "Bangalore South" reads as the metro it belongs to.
    expect(popularLocality(FX.koramangala)).toMatchObject({
      name: 'Koramangala',
      area: 'Bengaluru, Karnataka',
    });
    expect(popularLocality(FX.bandra)).toMatchObject({
      name: 'Bandra West',
      area: 'Mumbai, Maharashtra',
    });
    expect(popularLocality(FX.connaught)).toMatchObject({
      name: 'Connaught Place',
      area: 'New Delhi, Delhi',
    });
  });
  it('reads well outside India too', () => {
    expect(popularLocality(FX.london)).toMatchObject({
      name: 'Westminster',
      area: 'London, England',
    });
    expect(popularLocality(FX.manhattan)).toMatchObject({
      name: 'Manhattan',
      area: 'New York',
    });
    // A long quartier name loses to the city.
    expect(popularLocality(FX.paris)).toMatchObject({ name: 'Paris' });
  });
  it('drops a bare "Sector 1" and, with no context, keeps the ward-level district', () => {
    expect(popularLocality(FX.hsr)).toMatchObject({
      name: 'Agara',
      area: 'Bengaluru, Karnataka',
    });
  });
  it('never puts coordinates or the raw taluk in a name or area, with or without context', () => {
    for (const key of Object.keys(FX) as (keyof typeof FX)[]) {
      for (const l of [
        popularLocality(FX[key]),
        popularLocality(FX[key], CTX[key], AT[key]),
      ]) {
        expect(l).not.toBeNull();
        expect(`${l!.name} ${l!.area}`).not.toMatch(/\d+\.\d+|taluku?/i);
        expect(l!.area.split(', ')).not.toContain(l!.name);
      }
    }
  });
});

describe('popularLocality with the suburbs, towns and stations around (two Photon calls)', () => {
  const name = (k: keyof typeof FX) => popularLocality(FX[k], CTX[k], AT[k]);
  it('names the well-known area next door, not the ward or village that holds the point', () => {
    // 12.902,77.478: inside the Hemmigepura ward, "city" Doddabele (a village). Stations, bus stands and depots all
    // around say Kengeri, which is what people call it; the old rule said "Hemmigepura" + "Doddabele, Karnataka".
    expect(name('kengeriFix')).toMatchObject({
      name: 'Kengeri',
      area: 'Bengaluru, Karnataka',
    });
    // The old HSR fixture sits in the Agara ward; HSR Layout's own shape holds the point and its bus station names it.
    expect(name('hsr')).toMatchObject({
      name: 'HSR Layout',
      area: 'Bengaluru, Karnataka',
    });
    expect(name('hsrSector3')).toMatchObject({
      name: 'HSR Layout',
      area: 'Bengaluru, Karnataka',
    });
  });
  it('keeps well-mapped areas against a busy hub nearby', () => {
    expect(name('koramangala')).toMatchObject({
      name: 'Koramangala',
      area: 'Bengaluru, Karnataka',
    });
    expect(name('indiranagar')).toMatchObject({
      name: 'Indiranagar',
      area: 'Bengaluru, Karnataka',
    });
    expect(name('kengeri')).toMatchObject({ name: 'Kengeri' });
    // 3-4 km from the Kengeri stations and bus terminal; uses the suburb's own spelling, not the ward's "Nagara".
    expect(name('rrNagar')).toMatchObject({
      name: 'Rajarajeshwari Nagar',
      area: 'Bengaluru, Karnataka',
    });
    expect(name('bandra')).toMatchObject({
      name: 'Bandra West',
      area: 'Mumbai, Maharashtra',
    });
    expect(name('connaught')).toMatchObject({
      name: 'Connaught Place',
      area: 'New Delhi, Delhi',
    });
    expect(name('raisinaHill')).toMatchObject({
      name: 'Raisina Hill',
      area: 'New Delhi, Delhi',
    });
    expect(name('yelahanka')).toMatchObject({ name: 'Yelahanka' });
  });
  it('names the suburb when every nearby street only knows the ward', () => {
    // Streets say "K/E Ward"; the old rule fell back to "Mumbai".
    expect(name('andheri')).toMatchObject({
      name: 'Andheri East',
      area: 'Mumbai, Maharashtra',
    });
  });
  it('current output where OSM has no sector shapes (Noida): the urban village the streets name, not a station', () => {
    // A data gap, not a solved case: locals would say "Sector 8x", but Photon has no sector areas within 5 km here.
    // What matters is that "Noida Sector 81" (a station) never leaks out as the name.
    expect(name('noida')).toMatchObject({
      name: 'Barola',
      area: 'Noida, Uttar Pradesh',
    });
  });
  it('names a small town rather than a sub-locality inside it', () => {
    // The old rule said "MIMS doctors quarters".
    expect(name('mandya')).toMatchObject({ name: 'Mandya', area: 'Karnataka' });
  });
  it('reads well outside India too', () => {
    expect(name('london')).toMatchObject({
      name: 'Westminster',
      area: 'London, England',
    });
    expect(name('manhattan')).toMatchObject({ name: 'Manhattan' });
    expect(name('paris')).toMatchObject({ name: 'Paris' });
  });
});

describe('popularLocality scoring', () => {
  it('lets the parent of numbered blocks beat the ward they sit in', () => {
    const payload = {
      features: [
        street({
          locality: 'Jayanagar 4th Block',
          district: 'Byrasandra Ward',
          city: 'Bengaluru',
        }),
        street({
          locality: 'Jayanagar 3rd Block',
          district: 'Byrasandra Ward',
          city: 'Bengaluru',
        }),
        street({
          locality: 'Jayanagar 9th Block',
          district: 'Byrasandra Ward',
          city: 'Bengaluru',
        }),
      ],
    };
    expect(popularLocality(payload)?.name).toBe('Jayanagar');
  });
  it('prefers the area many nearby features agree on over a one-off', () => {
    const payload = {
      features: [
        street({ district: 'Lone Patch', city: 'Pune' }),
        street({ district: 'Kothrud', city: 'Pune' }),
        street({ district: 'Kothrud', city: 'Pune' }),
        street({ district: 'Kothrud', city: 'Pune' }),
      ],
    };
    expect(popularLocality(payload)?.name).toBe('Kothrud');
  });
  it('falls back to the city when every nearby name is a ward, a layout or a cross road', () => {
    const payload = {
      features: [
        street({
          locality: 'Judicial Layout',
          district: 'Nyayanga Badavane',
          city: 'Bengaluru',
        }),
        street({
          locality: '8th Cross',
          district: 'Nyayanga Badavane',
          city: 'Bengaluru',
        }),
        street({
          locality: 'Judicial Layout',
          district: 'Nyayanga Badavane',
          city: 'Bengaluru',
        }),
      ],
    };
    expect(popularLocality(payload)).toEqual({
      name: 'Bengaluru',
      area: 'Karnataka',
    });
  });
  it('uses a plain sub-locality only when nothing broader is mapped', () => {
    expect(
      popularLocality({
        features: [
          street({
            locality: 'Gachibowli',
            city: 'Hyderabad',
            state: 'Telangana',
          }),
        ],
      }),
    ).toMatchObject({ name: 'Gachibowli', area: 'Hyderabad, Telangana' });
    expect(
      popularLocality({
        features: [
          street({
            locality: 'Adarsh Nagar',
            district: 'Bandra West',
            city: 'Mumbai',
          }),
        ],
      })?.name,
    ).toBe('Bandra West');
  });
  it('names the town a taluk is named after when there is no city', () => {
    expect(
      popularLocality({
        features: [
          street({ district: 'Sector 4 Ward', county: 'Hoskote taluk' }),
        ],
      }),
    ).toEqual({ name: 'Hoskote', area: 'Karnataka' });
  });
  it('is null over open water or a bad response', () => {
    expect(popularLocality({ features: [] })).toBeNull();
    expect(
      popularLocality({
        features: [
          f({
            osm_key: 'place',
            osm_value: 'sea',
            type: 'other',
            country: 'x',
          }),
        ],
      }),
    ).toBeNull();
    expect(popularLocality(null)).toBeNull();
    expect(popularLocality({ features: 'nope' })).toBeNull();
  });
});

describe('stripSubdivision and nameQuality', () => {
  it('strips stage, block, phase and sector suffixes', () => {
    expect(stripSubdivision('Indiranagar 1st Stage')).toBe('Indiranagar');
    expect(stripSubdivision('Koramangala 4th Block')).toBe('Koramangala');
    expect(stripSubdivision('JP Nagar 7th Phase')).toBe('JP Nagar');
    expect(stripSubdivision('HSR Layout Sector 2')).toBe('HSR Layout');
    expect(stripSubdivision('Banashankari 3rd Stage 2nd Phase')).toBe(
      'Banashankari',
    );
    expect(stripSubdivision('Sector 1')).toBe('');
    expect(stripSubdivision('Whitefield')).toBe('Whitefield');
    expect(stripSubdivision('Blockley')).toBe('Blockley');
  });
  it('penalises wards, numbering, plot words and long names, not "Nagar" or "District"', () => {
    expect(nameQuality('Indiranagar')).toBe(1);
    expect(nameQuality('Lajpat Nagar')).toBe(1);
    expect(nameQuality('Theater District')).toBe(1);
    expect(nameQuality('Nyayanga Badavane')).toBeLessThan(0.3);
    expect(nameQuality('Sri Lakshmi Devi Ward')).toBeLessThan(0.3);
    expect(nameQuality('8th Main Road')).toBeLessThan(0.3);
    expect(nameQuality('Judicial Layout')).toBeLessThan(1);
    expect(nameQuality('Bandra West')).toBeGreaterThan(
      nameQuality('Judicial Layout'),
    );
    expect(nameQuality("Saint-Germain-l'Auxerrois")).toBeLessThan(1);
  });
});
