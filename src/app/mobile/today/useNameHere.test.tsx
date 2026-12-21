import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PLACE_STORAGE_KEY,
  ACTIVE_PLACE_STORAGE_KEY,
} from '../../data/profile';
import { PlacesProvider, usePlaces } from '../../context/PlacesContext';
import { LanguageProvider } from '../../context/LanguageContext';
import { useNameHere, resetNameHere } from './useNameHere';

const reverse = vi.hoisted(() => vi.fn());
vi.mock('../../lib/geo/places', async (orig) => ({
  ...(await orig<object>()),
  reverseLocality: reverse,
}));

const wrapper = ({ children }: { children: ReactNode }) => (
  <LanguageProvider>
    <PlacesProvider>{children}</PlacesProvider>
  </LanguageProvider>
);

const seed = (name: string, area: string) => {
  window.localStorage.setItem(
    PLACE_STORAGE_KEY,
    JSON.stringify([
      {
        id: 'g',
        name,
        area,
        kind: 'other',
        latitude: 12.902,
        longitude: 77.478,
      },
    ]),
  );
  window.localStorage.setItem(ACTIVE_PLACE_STORAGE_KEY, 'g');
};

describe('useNameHere', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetNameHere();
    reverse.mockReset();
  });

  it('names an unnamed GPS place after its locality', async () => {
    seed('My location', '12.902, 77.478');
    reverse.mockResolvedValue({
      name: 'Kengeri',
      area: 'Bengaluru, Karnataka',
    });
    const { result } = renderHook(
      () => {
        useNameHere();
        return usePlaces();
      },
      { wrapper },
    );
    await waitFor(() =>
      expect(result.current.activePlace.name).toBe('Kengeri'),
    );
    expect(result.current.activePlace).toMatchObject({
      area: 'Kengeri, Bengaluru, Karnataka',
      fromGps: true,
    });
  });

  it('leaves a named place alone and stays silent when naming fails', async () => {
    seed('Gym', 'Jayanagar, Bengaluru');
    renderHook(
      () => {
        useNameHere();
        return usePlaces();
      },
      { wrapper },
    );
    expect(reverse).not.toHaveBeenCalled();
    seed('My location', '12.902, 77.478');
    reverse.mockRejectedValue(new Error('offline'));
    const { result } = renderHook(
      () => {
        useNameHere();
        return usePlaces();
      },
      { wrapper },
    );
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.activePlace.name).toBe('My location');
  });
});
