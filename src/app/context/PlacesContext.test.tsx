import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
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

  it('rejects a place outside the Bengaluru bounds', () => {
    const { result } = renderHook(() => usePlaces(), { wrapper });
    let created: ReturnType<typeof result.current.addPlace> = gym as never;
    act(() => {
      created = result.current.addPlace({
        ...gym,
        name: 'Mumbai',
        latitude: 19.07,
        longitude: 72.87,
      });
    });
    expect(created).toBeNull();
    expect(result.current.places).toHaveLength(DEFAULT_PLACES.length);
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
