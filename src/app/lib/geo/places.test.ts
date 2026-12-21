import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearLocalityCache,
  nameCurrentSpot,
  reverseLocality,
  searchPlaceHits,
  type Locality,
} from './places';

const reply = (body: unknown, ok = true) =>
  vi.fn<typeof fetch>(
    async () => ({ ok, json: async () => body }) as unknown as Response,
  );

beforeEach(() => clearLocalityCache());

describe('searchPlaceHits', () => {
  it('asks /api/places with a rounded (about 100 m) bias point and maps rows to list places', async () => {
    const f = reply({
      results: [
        {
          id: 'W1',
          name: 'Indiranagar Metro Station',
          area: 'Bengaluru',
          latitude: 12.97,
          longitude: 77.64,
          category: 'station',
          countryCode: 'IN',
        },
      ],
    });
    const rows = await searchPlaceHits(' indiranagar metro ', {
      lang: 'en',
      near: { latitude: 12.97161, longitude: 77.59461 },
      fetch: f as unknown as typeof fetch,
    });
    const url = new URL(String(f.mock.calls[0]?.[0]));
    expect(url.pathname).toBe('/api/places');
    expect(url.searchParams.get('q')).toBe('indiranagar metro');
    expect(url.searchParams.get('lat')).toBe('12.972');
    expect(url.searchParams.get('lng')).toBe('77.595');
    expect(rows).toEqual([
      {
        id: 'W1',
        name: 'Indiranagar Metro Station',
        area: 'Bengaluru',
        latitude: 12.97,
        longitude: 77.64,
        kind: 'station',
        category: 'station',
        country: undefined,
        countryCode: 'IN',
      },
    ]);
  });
  it('answers [] for a one-letter query without a request and throws when the service is down', async () => {
    const f = reply({}, true);
    expect(
      await searchPlaceHits('a', { fetch: f as unknown as typeof fetch }),
    ).toEqual([]);
    expect(f).not.toHaveBeenCalled();
    await expect(
      searchPlaceHits('ab', {
        fetch: reply({}, false) as unknown as typeof fetch,
      }),
    ).rejects.toThrow();
  });
});

describe('reverseLocality', () => {
  it('names a point after its popular area and remembers the answer', async () => {
    const f = reply({
      locality: { name: 'Indiranagar', area: 'Bengaluru, Karnataka' },
    });
    const a = await reverseLocality(12.97841, 77.64082, {
      fetch: f as unknown as typeof fetch,
    });
    const b = await reverseLocality(12.978412, 77.640818, {
      fetch: f as unknown as typeof fetch,
    });
    const url = new URL(String(f.mock.calls[0]?.[0]));
    expect(url.searchParams.get('lat')).toBe('12.9784');
    expect(url.searchParams.get('v')).toBe('3');
    expect(a).toEqual({ name: 'Indiranagar', area: 'Bengaluru, Karnataka' });
    expect(b).toEqual(a);
    expect(f).toHaveBeenCalledTimes(1);
  });
  it('falls back directly to Photon when /api/reverse fails or returns non-OK', async () => {
    const f = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.includes('/api/reverse'))
        return { ok: false, json: async () => ({}) } as unknown as Response;
      return {
        ok: true,
        json: async () => ({
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: {
                osm_type: 'W',
                osm_id: 1,
                district: 'Indiranagar',
                city: 'Bengaluru',
                state: 'Karnataka',
                country: 'India',
                countrycode: 'IN',
              },
              geometry: { type: 'Point', coordinates: [77.6408, 12.9783] },
            },
          ],
        }),
      } as unknown as Response;
    });
    const out = await reverseLocality(12.9783, 77.6408, {
      fetch: f as unknown as typeof fetch,
    });
    expect(out).toEqual({ name: 'Indiranagar', area: 'Bengaluru, Karnataka' });
    expect(String(f.mock.calls[1]?.[0])).toContain('photon.komoot.io/reverse');
  });
  it('never throws: a failed, offline or empty lookup is null', async () => {
    expect(
      await reverseLocality(1, 2, {
        fetch: reply({}, false) as unknown as typeof fetch,
      }),
    ).toBeNull();
    expect(
      await reverseLocality(3, 4, {
        fetch: vi.fn(async () => {
          throw new Error('offline');
        }) as unknown as typeof fetch,
      }),
    ).toBeNull();
    expect(
      await reverseLocality(5, 6, {
        fetch: reply({ locality: null }) as unknown as typeof fetch,
      }),
    ).toBeNull();
    expect(await reverseLocality(Number.NaN, 6)).toBeNull();
  });
});

describe('nameCurrentSpot (Profile > Add place > Use current location)', () => {
  const fallback = { name: 'Current location', area: 'Near your location' };
  it('uses the popular area name and its city line', async () => {
    const reverse = vi.fn(async (): Promise<Locality | null> => ({
      name: 'Kengeri',
      area: 'Bengaluru, Karnataka',
    }));
    expect(
      await nameCurrentSpot(12.9177, 77.4833, fallback, {
        lang: 'kn',
        reverse,
      }),
    ).toEqual({ name: 'Kengeri', area: 'Bengaluru, Karnataka', named: true });
    expect(reverse).toHaveBeenCalledWith(12.9177, 77.4833, {
      lang: 'kn',
      timeoutMs: 2500,
    });
  });
  it('keeps the plain literals when the spot cannot be named, and never throws', async () => {
    expect(
      await nameCurrentSpot(1, 2, fallback, { reverse: async () => null }),
    ).toEqual({ ...fallback, named: false });
    expect(
      await nameCurrentSpot(1, 2, fallback, {
        reverse: async () => {
          throw new Error('boom');
        },
      }),
    ).toEqual({ ...fallback, named: false });
    expect(
      await nameCurrentSpot(1, 2, fallback, {
        reverse: async () => ({ name: 'Paris', area: '' }),
      }),
    ).toEqual({ name: 'Paris', area: 'Near your location', named: true });
  });
});
