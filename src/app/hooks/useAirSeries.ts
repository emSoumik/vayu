import { useMemo } from 'react';
import { buildAirSeries, type AirLocation } from '../lib/air';
import type { AirSeriesState } from '../lib/air/airSeries';
import { useAirHistory } from './useAirHistory';

/**
 * The hourly series behind the Today chart (about six days back to two ahead), built from the shared air history
 * (no extra request). Cut it with buildSeriesView(series, range, new Date()).
 */
export function useAirSeries(location: AirLocation): AirSeriesState {
  const history = useAirHistory(location);
  const status = history.status;
  const data = status === 'available' ? history.history : null;
  const message = status === 'error' ? history.message : '';
  return useMemo<AirSeriesState>(() => {
    if (status === 'available' && data)
      return { status: 'available', series: buildAirSeries(data) };
    if (status === 'error')
      return { status: 'error', message };
    return { status: 'loading' };
  }, [status, data, message]);
}
