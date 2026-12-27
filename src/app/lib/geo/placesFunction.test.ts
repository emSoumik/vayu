import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  onRequestGet as places,
  resetPhotonPause,
} from '../../../../functions/api/places';
import { onRequestGet as reverse } from '../../../../functions/api/reverse';
import { REVERSE_FIXTURES } from './localityName.fixtures';

const get = (path: string) => ({ request: new Request(`http://x${path}`) });
const mockPhoton = (body: unknown, ok = true) => {
  const f = vi.fn(
    async () => new Response(JSON.stringify(body), { status: ok ? 200 : 500 }),
  );
  vi.stubGlobal('fetch', f);
  return f;
};
const feature = (props: Record<string, unknown>, lon = 77.64, lat = 12.97) => ({
  properties: props,
  geometry: { type: 'Point', coordinates: [lon, lat] },
});

afterEach(() => {
  vi.unstubAllGlobals();
  resetPhotonPause();
});

describe('/api/places', () => {
  it('stops asking Photon for a while once it says to slow down', async () => {
    const f = vi.fn(async () => new Response('', { status: 429 }));
    vi.stubGlobal('fetch', f);
    expect((await places(get('/api/places?q=truffles'))).status).toBe(502);
    expect((await places(get('/api/places?q=cubbon'))).status).toBe(502);
    expect(f).toHaveBeenCalledTimes(1);
  });
  it('shares an answer, so the same search asks Photon once', async () => {
    const store = new Map<string, Response>();
    vi.stubGlobal('caches', {
      open: async () => ({
        match: async (k: string) => store.get(k)?.clone(),
        put: async (k: string, r: Response) => void store.set(k, r),
      }),
    });
    const f = mockPhoton({
      features: [feature({ osm_type: 'N', osm_id: 9, name: 'Truffles' })],
    });
    const jobs: Promise<unknown>[] = [];
    const ask = () =>
      places({
        ...get('/api/places?q=truffles'),
        waitUntil: (job) => void jobs.push(job),
      });
    const first = await (await ask()).json();
    await Promise.all(jobs);
    expect(await (await ask()).json()).toEqual(first);
    expect(f).toHaveBeenCalledTimes(1);
  });
  it('answers [] for a missing or too-short query without calling Photon', async () => {
    const f = mockPhoton({});
    expect(await (await places(get('/api/places?q=a'))).json()).toEqual({
      results: [],
    });
    expect(await (await places(get('/api/places'))).json()).toEqual({
      results: [],
    });
    expect(f).not.toHaveBeenCalled();
  });
  it('asks Photon with a rounded bias point and returns normalised rows', async () => {
    const f = mockPhoton({
      features: [
        feature({
          osm_type: 'N',
          osm_id: 9,
          name: 'Truffles',
          osm_key: 'amenity',
          osm_value: 'cafe',
          city: 'Bengaluru',
        }),
      ],
    });
    const res = await places(
      get('/api/places?q=truffles&lat=12.97161&lng=77.59461&lang=en'),
    );
    const url = new URL(String((f.mock.calls[0] as unknown[])[0]));
    expect(url.origin + url.pathname).toBe('https://photon.komoot.io/api/');
    expect(url.searchParams.get('q')).toBe('truffles');
    expect(url.searchParams.get('lat')).toBe('12.97');
    expect(url.searchParams.get('lon')).toBe('77.59');
    expect(url.searchParams.get('lang')).toBe('en');
    expect(res.headers.get('cache-control')).toBe('public, max-age=300');
    expect(await res.json()).toEqual({
      results: [
        expect.objectContaining({
          name: 'Truffles',
          category: 'food',
          area: 'Bengaluru',
        }),
      ],
    });
  });
  it('uses local names for Hindi, and ignores an invalid bias point', async () => {
    const f = mockPhoton({ features: [] });
    await places(get('/api/places?q=metro&lat=999&lng=77&lang=hi'));
    const url = new URL(String((f.mock.calls[0] as unknown[])[0]));
    expect(url.searchParams.get('lang')).toBe('default');
    expect(url.searchParams.has('lat')).toBe(false);
  });
  it('is a 502 when Photon fails', async () => {
    mockPhoton({}, false);
    expect((await places(get('/api/places?q=metro'))).status).toBe(502);
  });
});

describe('/api/places category queries', () => {
  /** Answers by path and by the point asked about; `fail` lists paths that answer 500. */
  const route = (bodies: Record<string, unknown>, fail: string[] = []) => {
    const f = vi.fn(async (input: URL | string) => {
      const url = new URL(String(input));
      const key =
        url.pathname === '/reverse'
          ? `/reverse@${url.searchParams.get('lat')}`
          : `/api@${url.searchParams.get('q')}`;
      if (fail.includes(key)) return new Response('{}', { status: 500 });
      return new Response(JSON.stringify(bodies[key] ?? { features: [] }), {
        status: 200,
      });
    });
    vi.stubGlobal('fetch', f);
    return f;
  };
  const urls = (f: ReturnType<typeof route>) =>
    f.mock.calls.map((c) => new URL(String((c as unknown[])[0])));
  const station = (
    id: number,
    name: string,
    lon: number,
    lat: number,
    city: string,
  ) =>
    feature(
      {
        osm_type: 'N',
        osm_id: id,
        name,
        osm_key: 'railway',
        osm_value: 'station',
        city,
      },
      lon,
      lat,
    );
  const bengaluru = {
    features: [
      station(1, 'Trinity', 77.619, 12.973, 'Bengaluru'),
      station(2, 'Cubbon Park', 77.598, 12.981, 'Bengaluru'),
      station(3, 'Bangalore Cantonment', 77.6, 12.99, 'Bengaluru'),
    ],
  };
  const chennai = {
    features: [
      station(4, 'Egmore', 80.263, 13.08, 'Chennai'),
      station(5, 'Chennai Park', 80.273, 13.081, 'Chennai'),
    ],
  };

  it('"metro" near a point: the nearest stations by tag, then the next metro city', async () => {
    const f = route({ '/reverse@12.97': bengaluru, '/reverse@13.08': chennai });
    const res = await places(
      get('/api/places?q=metro&lat=12.97&lng=77.59&lang=en'),
    );
    const [here, next] = urls(f);
    expect(f).toHaveBeenCalledTimes(2);
    expect(here.pathname).toBe('/reverse');
    expect(here.searchParams.getAll('osm_tag')).toEqual(['railway:station']);
    expect(here.searchParams.get('radius')).toBe('15');
    expect(next.searchParams.get('lat')).toBe('13.08');
    expect(res.headers.get('cache-control')).toBe('public, max-age=300');
    const body = (await res.json()) as { results: { name: string }[] };
    expect(body.results.map((r) => r.name)).toEqual([
      'Cubbon Park',
      'Trinity',
      'Bangalore Cantonment',
      'Egmore',
      'Chennai Park',
    ]);
  });

  it('a bare category with no next city searches its own words as text', async () => {
    const f = route({});
    await places(get('/api/places?q=atm&lat=12.97&lng=77.59'));
    expect(
      urls(f).map(
        (u) =>
          `${u.pathname}:${u.searchParams.get('q') ?? u.searchParams.getAll('osm_tag').join()}`,
      ),
    ).toEqual(['/reverse:amenity:atm', '/api/:atm']);
  });

  it('a category and a name: the text search, plus the name filtered to that category', async () => {
    const f = route({
      '/api@indiranagar': {
        features: [station(6, 'Indiranagar', 77.64, 12.978, 'Bengaluru')],
      },
    });
    const res = await places(
      get('/api/places?q=metro%20indiranagar&lat=12.97&lng=77.59'),
    );
    const [text, named] = urls(f);
    expect(text.searchParams.get('q')).toBe('metro indiranagar');
    expect(named.searchParams.get('q')).toBe('indiranagar');
    expect(named.searchParams.getAll('osm_tag')).toEqual([
      'railway:station',
      'building:train_station',
    ]);
    expect(
      ((await res.json()) as { results: { name: string }[] }).results[0].name,
    ).toBe('Indiranagar');
  });

  it('answers with what arrived when one lookup fails, cached briefly; 502 only when both fail', async () => {
    route({ '/reverse@13.08': chennai }, ['/reverse@12.97']);
    const res = await places(get('/api/places?q=metro&lat=12.97&lng=77.59'));
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('public, max-age=60');
    expect(((await res.json()) as { results: unknown[] }).results).toHaveLength(
      2,
    );
    route({}, ['/reverse@12.97', '/reverse@13.08']);
    expect(
      (await places(get('/api/places?q=metro&lat=12.97&lng=77.59'))).status,
    ).toBe(502);
  });
});

describe('/api/reverse', () => {
  it('asks Photon for ten nearby features and names the popular area', async () => {
    const f = mockPhoton({
      features: [
        feature({
          type: 'street',
          name: '100 Feet Road',
          street: '100 Feet Road',
          locality: 'Indiranagar 1st Stage',
          city: 'Bengaluru',
          state: 'Karnataka',
        }),
      ],
    });
    const res = await reverse(get('/api/reverse?lat=12.978412&lng=77.640818'));
    const url = new URL(String((f.mock.calls[0] as unknown[])[0]));
    expect(url.pathname).toBe('/reverse');
    expect(url.searchParams.get('lat')).toBe('12.9784');
    expect(url.searchParams.get('limit')).toBe('10');
    expect(url.searchParams.get('radius')).toBe('3');
    expect(res.headers.get('cache-control')).toBe('public, max-age=86400');
    expect(await res.json()).toEqual({
      locality: {
        name: 'Indiranagar',
        area: 'Bengaluru, Karnataka',
        street: '100 Feet Road',
      },
    });
    // The second call, in parallel: suburbs, towns and stations within 5 km.
    expect(f).toHaveBeenCalledTimes(2);
    const around = new URL(String((f.mock.calls[1] as unknown[])[0]));
    expect(around.searchParams.get('radius')).toBe('5');
    expect(around.searchParams.getAll('osm_tag')).toEqual(
      expect.arrayContaining(['place:suburb', 'place:town', 'railway:station']),
    );
  });
  it('still names the point from the nearby features when the second call fails', async () => {
    const body = {
      features: [
        feature({
          type: 'street',
          name: '100 Feet Road',
          district: 'Indiranagar',
          city: 'Bengaluru',
          state: 'Karnataka',
        }),
      ],
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: URL | string) =>
        new URL(String(input)).searchParams.has('osm_tag')
          ? new Response('{}', { status: 500 })
          : new Response(JSON.stringify(body), { status: 200 }),
      ),
    );
    const res = await reverse(get('/api/reverse?lat=12.97&lng=77.64'));
    expect(await res.json()).toEqual({
      locality: {
        name: 'Indiranagar',
        area: 'Bengaluru, Karnataka',
        street: '100 Feet Road',
      },
    });
    expect(res.headers.get('cache-control')).toBe('public, max-age=300');
  });
  it('falls back to the context call when the primary call fails', async () => {
    const contextBody = {
      features: [
        feature({
          type: 'district',
          name: 'Indiranagar',
          district: 'Indiranagar',
          city: 'Bengaluru',
          state: 'Karnataka',
        }),
      ],
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: URL | string) =>
        new URL(String(input)).searchParams.has('osm_tag')
          ? new Response(JSON.stringify(contextBody), { status: 200 })
          : new Response('{}', { status: 502 }),
      ),
    );
    const res = await reverse(get('/api/reverse?lat=12.97&lng=77.64'));
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('public, max-age=300');
    expect(await res.json()).toEqual({
      locality: { name: 'Indiranagar', area: 'Bengaluru, Karnataka' },
    });
  });
  it('names real Photon responses the way a local would', async () => {
    mockPhoton(REVERSE_FIXTURES.yelahanka);
    expect(
      await (await reverse(get('/api/reverse?lat=13.0827&lng=77.5877'))).json(),
    ).toEqual({
      locality: {
        name: 'Yelahanka',
        area: 'Karnataka',
        street: '14th Cross Road',
      },
    });
  });
  it('is null over open water, 400 for bad coordinates, 502 when Photon fails', async () => {
    mockPhoton({ features: [] });
    expect(
      await (await reverse(get('/api/reverse?lat=0&lng=-30'))).json(),
    ).toEqual({ locality: null });
    expect((await reverse(get('/api/reverse?lat=abc&lng=1'))).status).toBe(400);
    expect((await reverse(get('/api/reverse?lat=95&lng=1'))).status).toBe(400);
    mockPhoton({}, false);
    expect((await reverse(get('/api/reverse?lat=1&lng=2'))).status).toBe(502);
  });
});
