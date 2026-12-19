import { describe, expect, it, vi } from 'vitest';
import { searchPlaces } from './search';
import { isWithinIndiaBounds } from '../../data/navigation';
import { findDuplicatePlace } from '../../context/PlacesContext';

const json = (body: unknown, ok = true) => {
  const impl = vi.fn(
    async (url: string) =>
      ({
        ok,
        status: ok ? 200 : 500,
        url,
        json: async () => body,
      }) as unknown as Response,
  );
  return { impl, f: impl as unknown as typeof fetch };
};

describe('searchPlaces', () => {
  it('normalises rows and drops invalid ones', async () => {
    const { f, impl } = json({
      results: [
        {
          id: 1,
          name: 'Pune',
          admin1: 'Maharashtra',
          latitude: 18.52,
          longitude: 73.85,
          feature_code: 'PPLA',
        },
        { id: 2, name: '', latitude: 1, longitude: 2 },
        { id: 3, name: 'Bad', latitude: 'x', longitude: 2 },
        { id: 4, name: 'Far', latitude: 120, longitude: 2 },
      ],
    });
    const out = await searchPlaces(' Pune ', { fetch: f });
    expect(out).toEqual([
      {
        id: '1',
        name: 'Pune',
        area: 'Maharashtra',
        latitude: 18.52,
        longitude: 73.85,
        kind: 'PPLA',
        region: 'Maharashtra',
      },
    ]);
    expect(impl.mock.calls[0][0]).not.toContain('countryCode=IN');
  });
  it('returns [] for short queries and missing results; throws on http error', async () => {
    const { f, impl } = json({});
    expect(await searchPlaces('a', { fetch: f })).toEqual([]);
    expect(impl).not.toHaveBeenCalled();
    expect(await searchPlaces('ab', { fetch: f })).toEqual([]);
    await expect(
      searchPlaces('ab', { fetch: json({}, false).f }),
    ).rejects.toThrow();
  });
});

describe('isWithinIndiaBounds', () => {
  it('accepts Indian cities and rejects others', () => {
    expect(isWithinIndiaBounds({ lat: 19.07, lng: 72.87 })).toBe(true);
    expect(isWithinIndiaBounds({ lat: 28.6, lng: 77.2 })).toBe(true);
    expect(isWithinIndiaBounds({ lat: 51.5, lng: -0.12 })).toBe(false);
    expect(isWithinIndiaBounds({ lat: Number.NaN, lng: 77 })).toBe(false);
  });
});

describe('findDuplicatePlace', () => {
  const p = {
    id: 'a',
    name: 'A',
    area: 'X',
    kind: 'home',
    latitude: 12.97841,
    longitude: 77.64081,
  } as never;
  it('dedupes on 3-decimal rounding', () => {
    expect(
      findDuplicatePlace([p], { latitude: 12.9784, longitude: 77.6408 })?.id,
    ).toBe('a');
    expect(
      findDuplicatePlace([p], { latitude: 12.99, longitude: 77.6408 }),
    ).toBeUndefined();
  });
});
