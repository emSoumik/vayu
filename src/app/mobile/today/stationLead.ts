/** Decides whether a station's reading leads Today, and whether it disagrees so much with the model that the headline must not talk about the forecast. Pure. */
import type { StationReading } from '../../../shared/control';
import { bandIndex } from '../theme';

/** Further apart than this, or in different bands, and the estimate and the station tell different stories. */
export const DISAGREE_POINTS = 15;

export interface StationLead {
  /** The US AQI that is the main number for now, or null when the model leads. */
  aqi: number | null;
  /** True when the headline gets no forecast inputs. */
  disagree: boolean;
}

export function stationLead({
  station,
  lead,
  model,
  live,
}: {
  station: StationReading | null;
  /** The owner's switch. */
  lead: boolean;
  /** The model's AQI for now; null while loading or unavailable. */
  model: number | null;
  /** True only for a live modelled reading (not demo, cached or offline). */
  live: boolean;
}): StationLead {
  if (!station || !lead || !live || model == null || station.usAqi == null)
    return { aqi: null, disagree: false };
  const aqi = Math.round(station.usAqi);
  return {
    aqi,
    disagree:
      Math.abs(aqi - model) > DISAGREE_POINTS ||
      bandIndex(aqi) !== bandIndex(model),
  };
}
