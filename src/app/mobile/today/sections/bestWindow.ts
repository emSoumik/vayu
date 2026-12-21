/**
 * Variant C: "Best time today". The chart's view follows its range switch, and on the 3-day range its cleanest window can
 * fall tomorrow, so this always derives its own 'day' view from the series. That is derivation from props, not fetching.
 */
import {
  buildSeriesView,
  type AirSeriesState,
  type SeriesView,
} from '../../../lib/air/airSeries';
import { OK_UP_TO } from './guide';

export type BestTimeState =
  | { kind: 'loading' }
  | { kind: 'error' }
  /** Loaded, but no clean window is left for the rest of today. */
  | { kind: 'none' }
  | {
      kind: 'window';
      /** Epoch ms: start of the first hour and end of the second. Format with `timeZone`, never the device zone. */
      from: number;
      to: number;
      /** The window starts in the current hour (show "Now"). */
      fromNow: boolean;
      meanAqi: number;
      trend: SeriesView['trend'];
      timeZone: string;
    };

export function bestTimeOf(
  series: AirSeriesState,
  view: SeriesView | null,
  now: Date,
): BestTimeState {
  if (series.status === 'loading') return { kind: 'loading' };
  if (series.status === 'error') return { kind: 'error' };
  const day =
    view && view.range === 'day'
      ? view
      : buildSeriesView(series.series, 'day', now);
  const bw = day.bestWindow;
  if (!bw) return { kind: 'none' };
  const hourStart = day.points[day.nowIndex]?.t ?? now.getTime();
  return {
    kind: 'window',
    from: bw.from,
    to: bw.to,
    fromNow: bw.from <= hourStart,
    meanAqi: bw.meanAqi,
    trend: day.trend,
    timeZone: day.timeZone,
  };
}

/**
 * When to air the room while the windows are shut: the start of the cleanest window, but only when it is still ahead of
 * us and genuinely clean (at or below the "fine" cut-off). Otherwise there is nothing honest to suggest.
 */
export function airOutAt(best: BestTimeState): number | null {
  return best.kind === 'window' && !best.fromNow && best.meanAqi <= OK_UP_TO
    ? best.from
    : null;
}
