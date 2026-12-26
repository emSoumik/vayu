/** Showing one pollutant instead of the AQI. A pollutant's hours are drawn as a share of its guide value (100 = at the guide), so every chart keeps one scale and one set of colours; `scale` turns that share back into µg/m³ for anything written down. Pure. */
import {
  POLLUTANT_GUIDES,
  type PollutantId,
  type SeriesView,
} from '../../../lib/air/airSeries';

export type Metric = 'aqi' | PollutantId;
export const METRICS: readonly Metric[] = ['aqi', 'pm25', 'pm10', 'no2', 'o3'];

export const metricScale = (m: Metric): number =>
  m === 'aqi' ? 1 : POLLUTANT_GUIDES[m] / 100;

export function metricView(view: SeriesView, m: Metric): SeriesView {
  if (m === 'aqi') return view;
  const k = metricScale(m);
  let peak: SeriesView['peak'] = null;
  let low: SeriesView['low'] = null;
  let sum = 0;
  let n = 0;
  const points = view.points.map((p) => {
    const raw = p[m];
    const aqi = raw == null ? null : raw / k;
    if (aqi != null) {
      sum += aqi;
      n += 1;
      if (!peak || aqi > peak.aqi) peak = { t: p.t, aqi };
      if (!low || aqi < low.aqi) low = { t: p.t, aqi };
    }
    return { ...p, aqi };
  });
  return {
    ...view,
    points,
    peak,
    low,
    average: n ? sum / n : null,
    bestWindow: null,
    runs: [],
  };
}
