import { useEffect, useState } from 'react';
import { loadAirMonitors, type AirMonitorsLoadResult } from '../lib/air';

export type AirMonitorsState = { status: 'loading' } | AirMonitorsLoadResult;

/** Official CPCB monitors near a point (via the same-origin /api/air-monitors function). */
export function useAirMonitors(
  latitude: number,
  longitude: number,
  radiusKm = 15,
): AirMonitorsState {
  const [state, setState] = useState<AirMonitorsState>({ status: 'loading' });
  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });
    void loadAirMonitors({
      latitude,
      longitude,
      radiusKm,
      signal: controller.signal,
    }).then((result) => {
      if (!controller.signal.aborted) setState(result);
    });
    return () => controller.abort();
  }, [latitude, longitude, radiusKm]);
  return state;
}
