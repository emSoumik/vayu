/** PROTOTYPE contract for the Today chart (past 3 days + forecast, hold to read). */
import type { Lang } from '../../../../i18n/useI18n';
import type { AirSeriesState, SeriesPoint, SeriesRange, SeriesView } from '../../../../lib/air/airSeries';

export interface SeriesChartProps {
  series: AirSeriesState;
  /** Derived for `range`; null until the series has loaded. */
  view: SeriesView | null;
  range: SeriesRange;
  onRangeChange: (r: SeriesRange) => void;
  /** Fires while the user holds/drags on the chart (point under the finger). Null on release. */
  onScrub?: (p: SeriesPoint | null) => void;
  /** Height of the plot in px, headroom included, axis labels not (default 176). */
  height?: number;
  /** Render the range switch (Today | 3 days) inside the chart. Default true. */
  showRange?: boolean;
  /** Render the average / peak / low strip inside the chart. Default true. */
  showStats?: boolean;
  /** Only the line, its area, the day labels and the now dot: no value labels, best-window column, ruler ticks, hint or stats. */
  minimal?: boolean;
  density?: 'regular' | 'compact';
  lang: Lang;
}
