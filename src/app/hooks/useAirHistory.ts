import { useEffect, useState } from 'react';
import { loadAirHistory, type AirHistory, type AirLocation } from '../lib/air';

export type AirHistoryState =
  | { status: 'loading' }
  | { status: 'available'; history: AirHistory }
  | { status: 'error'; message: string };

/** Seven days of hourly modelled AQI for charts. */
export function useAirHistory(location: AirLocation): AirHistoryState {
  const [state, setState] = useState<AirHistoryState>({ status: 'loading' });
  const { latitude, longitude } = location;
  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });
    void loadAirHistory(
      { latitude, longitude },
      { signal: controller.signal },
    ).then((result) => {
      if (!controller.signal.aborted) setState(result);
    });
    return () => controller.abort();
  }, [latitude, longitude]);
  return state;
}
