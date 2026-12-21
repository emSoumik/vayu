import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LAST_FIX_STORAGE_KEY, rememberFix } from '../lib/geo/lastFix';
import { useHere } from './useHere';

const PLACE = { latitude: 28.61, longitude: 77.21 };

const stubLocation = (state: PermissionState) => {
  const getCurrentPosition = vi.fn((ok: PositionCallback) =>
    ok({
      coords: { latitude: 12.97834, longitude: 77.64081 },
    } as GeolocationPosition),
  );
  vi.stubGlobal('navigator', {
    ...navigator,
    geolocation: { getCurrentPosition },
    permissions: { query: vi.fn(async () => ({ state })) },
  });
  return getCurrentPosition;
};

beforeEach(() => window.localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe('useHere', () => {
  it('falls back to the active place', () => {
    stubLocation('denied');
    expect(renderHook(() => useHere(PLACE)).result.current).toEqual({
      ...PLACE,
      source: 'place',
    });
  });
  it('uses a recent remembered fix', () => {
    stubLocation('prompt');
    rememberFix({ latitude: 12.97, longitude: 77.59 });
    expect(renderHook(() => useHere(PLACE)).result.current).toEqual({
      latitude: 12.97,
      longitude: 77.59,
      source: 'lastFix',
    });
  });
  it('reads the device only when permission is already granted, and remembers the fix', async () => {
    const prompt = stubLocation('prompt');
    renderHook(() => useHere(PLACE));
    await Promise.resolve();
    expect(prompt).not.toHaveBeenCalled();
    stubLocation('granted');
    const { result } = renderHook(() => useHere(PLACE));
    await waitFor(() => expect(result.current.source).toBe('gps'));
    expect(result.current).toMatchObject({
      latitude: 12.97834,
      longitude: 77.64081,
    });
    expect(
      JSON.parse(window.localStorage.getItem(LAST_FIX_STORAGE_KEY)!),
    ).toMatchObject({ latitude: 12.98, longitude: 77.64 });
  });
  it('does nothing when disabled', () => {
    const gps = stubLocation('granted');
    rememberFix({ latitude: 12.97, longitude: 77.59 });
    expect(
      renderHook(() => useHere(PLACE, { enabled: false })).result.current
        .source,
    ).toBe('place');
    expect(gps).not.toHaveBeenCalled();
  });
});
