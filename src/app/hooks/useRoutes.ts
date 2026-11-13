import { useEffect, useState } from 'react';
import {
  loadRoutes,
  type RouteLoadResult,
  type RouteTravelMode,
} from '../lib/routes';

export type RoutesState =
  { status: 'idle' } | { status: 'loading' } | RouteLoadResult;

interface Point {
  latitude: number;
  longitude: number;
}

/**
 * Loads road routes with air ratings from /api/routes. Aborts on input change.
 * Pass `enabled=false` to hold the request (e.g. while a picker is open).
 */
export function useRoutes(
  origin: Point,
  destination: Point,
  mode: RouteTravelMode,
  enabled = true,
): RoutesState {
  const [state, setState] = useState<RoutesState>({ status: 'idle' });
  const { latitude: oLat, longitude: oLng } = origin;
  const { latitude: dLat, longitude: dLng } = destination;

  useEffect(() => {
    if (!enabled) return;
    if (oLat === dLat && oLng === dLng) {
      setState({
        status: 'error',
        routes: [],
        fetchedAt: new Date().toISOString(),
        message: 'Start and destination are the same place.',
      });
      return;
    }
    const controller = new AbortController();
    setState({ status: 'loading' });
    void loadRoutes({
      origin: { latitude: oLat, longitude: oLng },
      destination: { latitude: dLat, longitude: dLng },
      mode,
      maxAlternatives: 3,
      signal: controller.signal,
    }).then((result) => {
      if (!controller.signal.aborted) setState(result);
    });
    return () => controller.abort();
  }, [oLat, oLng, dLat, dLng, mode, enabled]);

  return state;
}
