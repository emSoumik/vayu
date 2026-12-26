/** Contract for the Today bottom section. Components never fetch; they render this. */
import type { Lang, StringKey } from '../../../i18n/useI18n';
import type { Vars } from '../../../i18n/translate';
import type { AirPollutant } from '../../../components/now/airReading';
import type {
  AirSeriesState,
  SeriesPoint,
  SeriesRange,
  SeriesView,
} from '../../../lib/air/airSeries';

export interface BottomProps {
  lang: Lang;
  s: (key: StringKey, vars?: Vars) => string;
  /** Live reading not available yet (show skeletons). */
  loading: boolean;
  /** pm25, pm10, no2, o3 (a value can be null). Null while loading. */
  pols: AirPollutant[] | null;
  series: AirSeriesState;
  range: SeriesRange;
  setRange: (r: SeriesRange) => void;
  /** Derived view for `range`; null until series loads. */
  view: SeriesView | null;
  /** Pass to the chart: fires while the user holds the chart; Today syncs the hero when the point is today. */
  onScrubPoint: (p: SeriesPoint | null) => void;
  /** Open the Trends tab (variant U's "3 days" and "Trends and details" links). */
  onMore?: () => void;
}
