import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RouteLoadResult } from '../lib/routes';
import { clearClientRouteCache, useRoutes } from './useRoutes';

const loadRoutesMock =
  vi.fn<(...args: unknown[]) => Promise<RouteLoadResult>>();

vi.mock('../lib/routes', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/routes')>();
  return {
    ...actual,
    loadRoutes: (...args: unknown[]) => loadRoutesMock(...args),
  };
});

function makeResult(pm25: number): RouteLoadResult {
  return {
    status: 'available',
    fetchedAt: '2026-12-19T00:00:00Z',
    attribution: 'OpenRouteService',
    routes: [
      {
        id: 'r1',
        distanceKm: 4,
        durationMinutes: 12,
        geometry: {
          type: 'LineString',
          coordinates: [
            [77.5, 12.9],
            [77.6, 12.95],
          ],
        },
        pollution: {
          pm25,
          sourceMix: 'modelled',
          confidence: 'medium',
          sampleCount: 4,
        },
        flags: { cleanest: true, fastest: true, direct: true },
        visualRole: 'cleanest',
      },
    ],
  } as unknown as RouteLoadResult;
}

describe('useRoutes client cache', () => {
  beforeEach(() => {
    clearClientRouteCache();
    loadRoutesMock.mockReset();
  });
  afterEach(() => {
    clearClientRouteCache();
  });

  it('bypasses cache only for the explicit retry and reuses cache on subsequent route switches', async () => {
    const a = { latitude: 12.97, longitude: 77.59 };
    const b = { latitude: 12.93, longitude: 77.62 };
    const c = { latitude: 13.02, longitude: 77.55 };

    loadRoutesMock.mockResolvedValueOnce(makeResult(28));
    const { result, rerender } = renderHook(
      ({ dest, nonce }: { dest: typeof b; nonce: number }) =>
        useRoutes(a, dest, 'walk', true, nonce),
      { initialProps: { dest: b, nonce: 0 } },
    );

    await waitFor(() => expect(result.current.status).toBe('available'));
    expect(loadRoutesMock).toHaveBeenCalledTimes(1);

    // Explicit retry bypasses cache once.
    loadRoutesMock.mockResolvedValueOnce(makeResult(24));
    rerender({ dest: b, nonce: 1 });
    await waitFor(() => expect(loadRoutesMock).toHaveBeenCalledTimes(2));

    // Switch to another destination, then back to b with the same nonce (1): must hit cache!
    loadRoutesMock.mockResolvedValueOnce(makeResult(40));
    rerender({ dest: c, nonce: 1 });
    await waitFor(() => expect(loadRoutesMock).toHaveBeenCalledTimes(3));

    rerender({ dest: b, nonce: 1 });
    await waitFor(() => expect(result.current.status).toBe('available'));
    expect(loadRoutesMock).toHaveBeenCalledTimes(3);
  });
});
