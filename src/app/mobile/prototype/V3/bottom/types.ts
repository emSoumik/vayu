/** PROTOTYPE contract: everything a Today bottom-section variant receives. Variants never fetch; they render this. */
import type { Lang, StringKey } from '../../../../i18n/useI18n';
import type { Vars } from '../../../../i18n/translate';
import type { AirPollutant } from '../../../../components/now/airReading';
import type { AirSeriesState, SeriesPoint, SeriesRange, SeriesView } from '../../../../lib/air/airSeries';
import type { Hue } from '../../../ui';

export interface BottomProps {
  lang: Lang;
  s: (key: StringKey, vars?: Vars) => string;
  /** Display name of the place ("Indiranagar"). */
  place: string;
  /** Live reading not available yet (show skeletons). */
  loading: boolean;
  /** pm25, pm10, no2, o3 (a value can be null). Null while loading. */
  pols: AirPollutant[] | null;
  /** AQI the hero shows: the scrubbed hour or now. */
  aqi: number | null;
  /** 0 good .. 5 hazardous for `aqi`. */
  bandIdx: number | null;
  band: { hue: Hue; label: StringKey; advice: StringKey } | null;
  /** Current hour in the place's timezone (0-23). */
  nowHour: number;
  /** Hero is showing today's hour N, or null = now. */
  scrubHour: number | null;
  /** Make the hero show today's hour h (null = back to now). */
  selectToday: (hour: number | null) => void;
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
