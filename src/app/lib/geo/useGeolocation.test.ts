import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { describeGeolocationError } from '../../mobile/lib/newPlace';
import { isGeolocationInsecure, useGeolocation } from './useGeolocation';

describe('useGeolocation', () => {
  const originalSecureContext = Object.getOwnPropertyDescriptor(
    window,
    'isSecureContext',
  );

  afterEach(() => {
    vi.unstubAllGlobals();
    if (originalSecureContext) {
      Object.defineProperty(window, 'isSecureContext', originalSecureContext);
    } else {
      delete (window as { isSecureContext?: boolean }).isSecureContext;
    }
  });

  const setSecureContext = (value: boolean) => {
    Object.defineProperty(window, 'isSecureContext', {
      configurable: true,
      value,
    });
  };

  it('reports insecure immediately without calling getCurrentPosition on plain HTTP LAN origins', async () => {
    setSecureContext(false);
    const getCurrentPosition = vi.fn();
    vi.stubGlobal('navigator', {
      ...navigator,
      geolocation: { getCurrentPosition },
    });

    const { result } = renderHook(() => useGeolocation());
    let coords = null;
    await act(async () => {
      coords = await result.current.locate();
    });

    expect(coords).toBeNull();
    expect(result.current.status).toBe('insecure');
    expect(getCurrentPosition).not.toHaveBeenCalled();
    expect(describeGeolocationError(null)).toMatch(/HTTPS/i);
  });

  it('classifies "Only secure origins are allowed" error message as insecure instead of denied', async () => {
    setSecureContext(true);
    const getCurrentPosition = vi.fn(
      (_ok: PositionCallback, err: PositionErrorCallback) => {
        err({
          code: 1,
          message:
            'Only secure origins are allowed (see: https://goo.gl/Y0ZkNV).',
        } as GeolocationPositionError);
      },
    );
    vi.stubGlobal('navigator', {
      ...navigator,
      geolocation: { getCurrentPosition },
    });

    const { result } = renderHook(() => useGeolocation());
    await act(async () => {
      await result.current.locate();
    });

    expect(result.current.status).toBe('insecure');
    expect(
      isGeolocationInsecure({
        code: 1,
        message: 'Only secure origins are allowed',
      }),
    ).toBe(true);
    expect(
      describeGeolocationError({
        code: 1,
        message: 'Only secure origins are allowed',
      }),
    ).toMatch(/HTTPS/i);
  });

  it('still reports denied when the user actually blocks permission on a secure origin', async () => {
    setSecureContext(true);
    const getCurrentPosition = vi.fn(
      (_ok: PositionCallback, err: PositionErrorCallback) => {
        err({
          code: 1,
          message: 'User denied Geolocation',
        } as GeolocationPositionError);
      },
    );
    vi.stubGlobal('navigator', {
      ...navigator,
      geolocation: { getCurrentPosition },
    });

    const { result } = renderHook(() => useGeolocation());
    await act(async () => {
      await result.current.locate();
    });

    expect(result.current.status).toBe('denied');
    expect(
      describeGeolocationError({ code: 1, message: 'User denied Geolocation' }),
    ).toMatch(/denied/i);
  });

  it('returns coords and status ok when permission is granted on HTTPS/localhost', async () => {
    setSecureContext(true);
    const getCurrentPosition = vi.fn((ok: PositionCallback) => {
      ok({
        coords: { latitude: 28.6139, longitude: 77.209 },
      } as GeolocationPosition);
    });
    vi.stubGlobal('navigator', {
      ...navigator,
      geolocation: { getCurrentPosition },
    });

    const { result } = renderHook(() => useGeolocation());
    let coords: { latitude: number; longitude: number } | null = null;
    await act(async () => {
      coords = await result.current.locate();
    });

    expect(result.current.status).toBe('ok');
    expect(coords).toEqual({ latitude: 28.6139, longitude: 77.209 });
  });
});
