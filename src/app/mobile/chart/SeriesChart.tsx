/** The air chart: one continuous hourly line coloured by level, past and forecast, hold to read the why. Calm on Today; `detail` (Trends) adds the scale and the pollutants. The implementation lives in ./impl. */
import {
  memo,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useI18n } from '../../i18n/useI18n';
import type { SeriesRange } from '../../lib/air/airSeries';
import { DUR, EASE, SP, TYPE, COLORS, bodyStyle } from '../theme';
import { Segmented } from '../chrome/Ui';
import { FitHeight } from '../chrome/FitHeight';
import { useCopy } from '../copy';
import type { SeriesChartProps } from './types';
import { CHART_COPY } from './impl/copy';
import { fixtureView, readFixtureParams, sparseView } from './impl/fixture';
import { computeLayout, plotHeight, validCount } from './impl/layout';
import { DEFAULT_PLOT_H, holdHintSeen, rememberHold } from './room';
import { METRICS, metricScale, metricView, type Metric } from './impl/metric';
import { POLLUTANT_LABEL } from './impl/format';
import type { PlotLabels } from './impl/Plot';
import { ReadyPlot } from './impl/ReadyPlot';
import { PlotMessage, PlotSkeleton } from './impl/States';
import { Stats, StatsSkeleton } from './impl/Stats';

const DEFAULT_ID = 'chart-range';
/** Room for the scale's numbers and its colour strip. */
const GUTTER = 38;
const FADE = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: DUR.tabIn, ease: EASE } },
  exit: { opacity: 0, transition: { duration: DUR.tabOut, ease: EASE } },
};

/** The Today | 3 days switch, for variants that place their own. The same control the chart renders by default. */
export function RangeSwitch({
  range,
  onChange,
  id = DEFAULT_ID,
  style,
}: {
  range: SeriesRange;
  onChange: (r: SeriesRange) => void;
  id?: string;
  style?: CSSProperties;
}) {
  const { s } = useI18n();
  const t = useCopy(CHART_COPY);
  return (
    <Segmented<SeriesRange>
      id={id}
      label={t('rangeLabel')}
      value={range}
      onChange={onChange}
      options={[
        { value: 'day', label: s('tabToday') },
        { value: '3d', label: t('range3d') },
      ]}
      style={style}
    />
  );
}

/** AQI or one pollutant, as quiet words over the plot: the switch above it stays the only control with a body. */
function MetricTabs({
  value,
  onChange,
  hidden,
}: {
  value: Metric;
  onChange: (m: Metric) => void;
  hidden: boolean;
}) {
  const { lang } = useI18n();
  const t = useCopy(CHART_COPY);
  const move = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (i + d + METRICS.length) % METRICS.length;
    onChange(METRICS[n]);
    (e.currentTarget.parentElement?.children[n] as HTMLElement).focus();
  };
  return (
    <div
      role="radiogroup"
      aria-label={t('metricLabel')}
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        marginBottom: SP.sm,
        opacity: hidden ? 0 : 1,
        transition: 'opacity 120ms cubic-bezier(0.23,1,0.32,1)',
      }}
    >
      {METRICS.map((m, i) => {
        const on = m === value;
        return (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            className="app-focus"
            onClick={() => onChange(m)}
            onKeyDown={(e) => move(e, i)}
            style={{
              ...bodyStyle(lang, TYPE.body),
              minWidth: 48,
              minHeight: 44,
              padding: '0 6px',
              border: 'none',
              borderRadius: 12,
              background: 'transparent',
              color: on ? COLORS.ink : COLORS.ink2,
              fontWeight: on ? 600 : 400,
              cursor: 'pointer',
              touchAction: 'manipulation',
              WebkitTapHighlightColor: 'transparent',
              transition: 'color 200ms cubic-bezier(0.23,1,0.32,1)',
            }}
          >
            <span
              style={{
                paddingBottom: 4,
                boxShadow: on ? `0 2px 0 ${COLORS.ink}` : undefined,
              }}
            >
              {m === 'aqi' ? 'AQI' : POLLUTANT_LABEL[m]}
            </span>
          </button>
        );
      })}
    </div>
  );
}

type State = 'loading' | 'error' | 'sparse' | 'ready';

function SeriesChartImpl({
  series,
  view: viewProp,
  range,
  onRangeChange,
  onScrub,
  height,
  showRange = true,
  showStats = true,
  detail = false,
  density = 'regular',
  lang,
}: SeriesChartProps) {
  const { s } = useI18n();
  const t = useCopy(CHART_COPY);
  const reduce = !!useReducedMotion();
  const compact = density === 'compact';
  const H = height ?? (compact ? 140 : DEFAULT_PLOT_H);

  // DEV only: ?chartfx=1 (see impl/fixture.ts) takes over from the real view so layouts can be checked anywhere.
  const fx = useMemo(
    () =>
      import.meta.env.DEV && typeof window !== 'undefined'
        ? readFixtureParams(window.location.search)
        : null,
    [],
  );
  const base = useMemo(() => {
    if (!fx) return viewProp;
    if (fx.mode === 'loading' || fx.mode === 'error') return null;
    const v = fixtureView(fx, range);
    return fx.mode === 'sparse' ? sparseView(v) : v;
  }, [fx, range, viewProp]);

  const [metric, setMetric] = useState<Metric>('aqi');
  const view = useMemo(
    () => (base ? metricView(base, metric) : null),
    [base, metric],
  );
  const valid = useMemo(() => (view ? validCount(view) : 0), [view]);

  const state: State = fx
    ? fx.mode === 'loading'
      ? 'loading'
      : fx.mode === 'error'
        ? 'error'
        : view && valid >= 3
          ? 'ready'
          : 'sparse'
    : series.status === 'error'
      ? 'error'
      : series.status === 'loading' || !view
        ? 'loading'
        : valid < 3
          ? 'sparse'
          : 'ready';

  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const w = el.offsetWidth;
      if (w > 0) setW((cur) => (Math.abs(cur - w) >= 1 ? w : cur));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const labels: PlotLabels = useMemo(
    () => ({
      now: s('now'),
      forecast: t('forecast'),
      today: s('tabToday'),
      peak: s('peak'),
      low: t('low'),
      best: (when: string) => t('best', { t: when }),
    }),
    [s, t],
  );
  const L = useMemo(
    () =>
      view && state === 'ready' && W > 0
        ? computeLayout(view, W, H, detail ? GUTTER : 0)
        : null,
    [view, state, W, H, detail],
  );

  const [held, setHeld] = useState(holdHintSeen);
  const onFirstHold = useCallback(() => {
    setHeld(true);
    rememberHold();
  }, []);

  const [holding, setHolding] = useState(false);
  const gap = compact ? SP.md : SP.lg;

  return (
    <div ref={box} data-air-chart="" style={{ width: '100%', minWidth: 0 }}>
      {showRange && (
        <div
          aria-hidden={holding || undefined}
          style={{
            marginBottom: gap,
            opacity: holding ? 0 : 1,
            pointerEvents: holding ? 'none' : undefined,
            transition: 'opacity 120ms cubic-bezier(0.23,1,0.32,1)',
          }}
        >
          <RangeSwitch range={range} onChange={onRangeChange} />
        </div>
      )}
      {detail && (
        <MetricTabs value={metric} onChange={setMetric} hidden={holding} />
      )}
      <div style={{ position: 'relative', minHeight: plotHeight(H) }}>
        {W > 0 && (
          <AnimatePresence initial={false} mode="popLayout">
            {state === 'ready' && L && view ? (
              <motion.div key={'plot-' + range + metric} {...FADE}>
                <ReadyPlot
                  detail={detail}
                  metric={metric}
                  view={view}
                  L={L}
                  lang={lang}
                  labels={labels}
                  reduce={reduce}
                  onScrub={onScrub}
                  onFirstHold={onFirstHold}
                  onHoldChange={setHolding}
                />
              </motion.div>
            ) : state === 'error' ? (
              <motion.div key="error" {...FADE}>
                <PlotMessage H={H} lang={lang}>
                  {s('dayUnavailable')}
                </PlotMessage>
              </motion.div>
            ) : state === 'sparse' ? (
              <motion.div key="sparse" {...FADE}>
                <PlotMessage H={H} lang={lang}>
                  {t('sparse')}
                </PlotMessage>
              </motion.div>
            ) : (
              <motion.div key="loading" {...FADE}>
                <PlotSkeleton W={W} H={H} />
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
      {/* The hint fades once it has been used, then the room it took closes, so nothing is left as a gap under the chart. */}
      {!compact && state === 'ready' && (
        <FitHeight>
          <AnimatePresence initial={false}>
            {!held && (
              <motion.p
                key="hint"
                aria-hidden="true"
                exit={{
                  opacity: 0,
                  transition: { duration: DUR.tabOut, ease: EASE },
                }}
                style={{
                  ...bodyStyle(lang, TYPE.micro + 1),
                  color: COLORS.ink3,
                  margin: `${SP.md}px 0 0`,
                  textAlign: 'center',
                }}
              >
                {t('hint')}
              </motion.p>
            )}
          </AnimatePresence>
        </FitHeight>
      )}
      {showStats &&
        (state === 'ready' && view ? (
          <Stats
            view={view}
            lang={lang}
            compact={compact}
            scale={metricScale(metric)}
          />
        ) : state === 'error' || state === 'sparse' ? null : (
          <StatsSkeleton compact={compact} />
        ))}
    </div>
  );
}

const SeriesChart = memo(SeriesChartImpl);
export default SeriesChart;
