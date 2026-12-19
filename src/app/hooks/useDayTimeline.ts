import { useMemo } from 'react';
import { deviceTimeZone, type AirHistory, type AirLocation } from '../lib/air';
import { buildDayTimeline, type DayTimeline } from '../lib/air/dayTimeline';
import { useAirHistory } from './useAirHistory';

export type DayTimelineState =
  | {
      status: 'loading';
      timeline: null;
      provenance: 'Modelled';
      /** The place's IANA zone (the device's until the place's is known). */
      timeZone: string;
    }
  | {
      status: 'available';
      timeline: DayTimeline;
      provenance: 'Modelled';
      timeZone: string;
      /** live, cached, or sample (illustrative). */
      source: AirHistory['source'];
    }
  | {
      status: 'error';
      timeline: null;
      message: string;
      provenance: 'Modelled';
      timeZone: string;
    };

/** Hourly modelled AQI for today in the place's timezone, built from the shared air history (no extra fetches). */
export function useDayTimeline(location: AirLocation): DayTimelineState {
  const history = useAirHistory(location);
  const placeZone = location.timeZone;
  return useMemo<DayTimelineState>(() => {
    if (history.status === 'available') {
      const timeZone = history.history.timeZone ?? placeZone ?? deviceTimeZone();
      return {
        status: 'available',
        timeline: buildDayTimeline(
          history.history.today,
          new Date(),
          timeZone,
        ),
        provenance: 'Modelled',
        timeZone,
        source: history.history.source,
      };
    }
    const timeZone = placeZone ?? deviceTimeZone();
    if (history.status === 'error')
      return {
        status: 'error',
        timeline: null,
        message: history.message,
        provenance: 'Modelled',
        timeZone,
      };
    return { status: 'loading', timeline: null, provenance: 'Modelled', timeZone };
  }, [history, placeZone]);
}
