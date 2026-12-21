import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetIpCity } from '../lib/geo/ipCity';
import {
  ACTIVE_PLACE_STORAGE_KEY,
  DEFAULT_PLACES,
  PLACE_STORAGE_KEY,
} from '../data/profile';
import { PlacesProvider, parsePlaces, usePlaces } from './PlacesContext';

const wrapper = ({ children }: { children: ReactNode }) => (
  <PlacesProvider>{children}</PlacesProvider>
);

const gym = {
  name: 'Gym',
  area: 'Jayanagar, Bengaluru',
  kind: 'other' as const,
  latitude: 12.925,
  longitude: 77.5838,
};

describe('PlacesContext', () => {
  beforeEach(() => window.localStorage.clear());

  it('starts with the default places and the first one active', () => {
    const { result } = renderHook(() => usePlaces(), { wrapper });
    expect(result.current.places).toEqual(DEFAULT_PLACES);
    expect(result.current.activePlace.id).toBe(DEFAULT_PLACES[0].id);
  });

  it('adds a place inside Bengaluru and persists it', () => {
    const { result } = renderHook(() => usePlaces(), { wrapper });
    let created: ReturnType<typeof result.current.addPlace> = null;
    act(() => {
      created = result.current.addPlace(gym);
    });
    expect(created).toMatchObject({ name: 'Gym' });
    expect(result.current.places).toHaveLength(DEFAULT_PLACES.length + 1);
    const stored = JSON.parse(
      window.localStorage.getItem(PLACE_STORAGE_KEY) ?? '[]',
    ) as { name: string }[];
    expect(stored.map((p) => p.name)).toContain('Gym');
  });

  it('accepts a place outside India', () => {
    const { result } = renderHook(() => usePlaces(), { wrapper });
    let created: ReturnType<typeof result.current.addPlace> = gym as never;
    act(() => {
      created = result.current.addPlace({
        ...gym,
        name: 'London',
        latitude: 51.5,
        longitude: -0.12,
      });
    });
    expect(created).not.toBeNull();
    expect(result.current.places).toHaveLength(DEFAULT_PLACES.length + 1);
  });

  it('switches the active place and persists the choice', () => {
    const { result } = renderHook(() => usePlaces(), { wrapper });
    act(() => result.current.setActivePlaceId('work'));
    expect(result.current.activePlace.id).toBe('work');
    expect(window.localStorage.getItem(ACTIVE_PLACE_STORAGE_KEY)).toBe('work');
  });

  it('removes a place, falls back to the first when the active one goes, and keeps the last one', () => {
    const { result } = renderHook(() => usePlaces(), { wrapper });
    act(() => result.current.setActivePlaceId('work'));
    act(() => result.current.removePlace('work'));
    expect(result.current.places.map((p) => p.id)).not.toContain('work');
    expect(result.current.activePlace.id).toBe(DEFAULT_PLACES[0].id);

    act(() => result.current.removePlace('college'));
    act(() => result.current.removePlace('home'));
    expect(result.current.places).toHaveLength(1);
  });

  it('restores saved places on the next mount', () => {
    const first = renderHook(() => usePlaces(), { wrapper });
    act(() => {
      first.result.current.addPlace(gym);
    });
    first.unmount();
    const second = renderHook(() => usePlaces(), { wrapper });
    expect(second.result.current.places.map((p) => p.name)).toContain('Gym');
  });
});

describe('parsePlaces', () => {
  it('drops malformed entries and falls back to defaults when none are valid', () => {
    expect(parsePlaces('[{"id":1}]')).toEqual(DEFAULT_PLACES);
    expect(parsePlaces('{}')).toEqual(DEFAULT_PLACES);
    const valid = {
      id: 'a',
      name: 'A',
      area: 'B',
      kind: 'other',
      latitude: 12.9,
      longitude: 77.6,
    };
    expect(parsePlaces(JSON.stringify([valid, { nope: true }]))).toEqual([
      valid,
    ]);
  });
});

describe('PlacesContext IP city on first visit', () => {
  const mockGeo = (body: unknown) => {
    const fetchMock = vi.fn(() =>
      Promise.resolve(new Response(JSON.stringify(body), { status: 200 })),
    );
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  };
  const pune = {
    city: 'Pune',
    region: 'Maharashtra',
    latitude: 18.52,
    longitude: 73.85,
  };

  beforeEach(() => {
    window.localStorage.clear();
    resetIpCity();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('adds and activates the IP city on first visit', async () => {
    mockGeo(pune);
    const { result } = renderHook(() => usePlaces(), { wrapper });
    await waitFor(() => expect(result.current.activePlace.name).toBe('Pune'));
    expect(result.current.activePlace.area).toBe('Pune, Maharashtra');
  });

  it('does not fetch when places are already stored', () => {
    window.localStorage.setItem(
      PLACE_STORAGE_KEY,
      JSON.stringify(DEFAULT_PLACES),
    );
    const fetchMock = mockGeo(pune);
    renderHook(() => usePlaces(), { wrapper });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('uses a first-visit city outside India too', async () => {
    const fetchMock = mockGeo({
      ...pune,
      city: 'London',
      latitude: 51.5,
      longitude: -0.12,
    });
    const { result } = renderHook(() => usePlaces(), { wrapper });
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await act(async () => {});
    expect(result.current.places.some((p) => p.name === 'London')).toBe(true);
  });

  it('ignores a null response', async () => {
    const fetchMock = mockGeo(null);
    const { result } = renderHook(() => usePlaces(), { wrapper });
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await act(async () => {});
    expect(result.current.places).toEqual(DEFAULT_PLACES);
  });

  it('keeps the place the visitor picked before the response arrived', async () => {
    let resolve!: (r: Response) => void;
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>((r) => (resolve = r))),
    );
    const { result } = renderHook(() => usePlaces(), { wrapper });
    act(() => result.current.setActivePlaceId(DEFAULT_PLACES[1].id));
    await act(async () => resolve(new Response(JSON.stringify(pune))));
    expect(result.current.activePlace.id).toBe(DEFAULT_PLACES[1].id);
    expect(result.current.places.some((p) => p.name === 'Pune')).toBe(true);
  });

  it('names an old unnamed GPS place on a new GPS pick, but never renames a named one', () => {
    window.localStorage.setItem(
      PLACE_STORAGE_KEY,
      JSON.stringify([
        {
          id: 'gps',
          name: 'My location',
          area: '12.902, 77.478',
          kind: 'other',
          latitude: 12.902,
          longitude: 77.478,
        },
        {
          id: 'home',
          name: 'Home',
          area: 'Indiranagar, Bengaluru',
          kind: 'home',
          latitude: 12.9784,
          longitude: 77.6408,
        },
      ]),
    );
    const { result } = renderHook(() => usePlaces(), { wrapper });
    act(() => {
      result.current.addAndActivate({
        name: 'Kengeri',
        area: 'Kengeri, Bengaluru',
        kind: 'other',
        latitude: 12.902,
        longitude: 77.478,
        fromGps: true,
      });
    });
    expect(result.current.places[0]).toMatchObject({
      id: 'gps',
      name: 'Kengeri',
      area: 'Kengeri, Bengaluru',
      fromGps: true,
    });
    expect(result.current.activePlace.id).toBe('gps');
    act(() => {
      result.current.addAndActivate({
        name: 'Somewhere',
        area: 'Somewhere, Bengaluru',
        kind: 'other',
        latitude: 12.9784,
        longitude: 77.6408,
        fromGps: true,
      });
    });
    expect(result.current.places[1]).toMatchObject({
      name: 'Home',
      area: 'Indiranagar, Bengaluru',
    });
  });
});
