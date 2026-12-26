/** The interactive plot: the static plot, the hold-to-read layers, the slider semantics and the screen-reader summary. */
import { useCallback, useId, useMemo, useRef, type CSSProperties } from 'react';
import { useI18n, type Lang } from '../../../i18n/useI18n';
import {
  bandForAqi,
  type SeriesPoint,
  type SeriesView,
} from '../../../lib/air/airSeries';
import { useCopy } from '../../copy';
import { CHART_COPY } from './copy';
import {
  BAND_KEYS,
  POLLUTANT_LABEL,
  hourText,
  isTodayInLayout,
  rangeText,
  weekdayShort,
} from './format';
import type { PlotLayout } from './layout';
import { metricScale, type Metric } from './metric';
import { Plot, type PlotLabels } from './Plot';
import { Readout, ScrubLayer } from './Scrub';
import { useScrub } from './useScrub';

const SR_ONLY: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
};

export function ReadyPlot({
  detail = false,
  metric = 'aqi',
  view,
  L,
  lang,
  labels,
  reduce,
  onScrub,
  onFirstHold,
  onHoldChange,
}: {
  detail?: boolean;
  metric?: Metric;
  view: SeriesView;
  L: PlotLayout;
  lang: Lang;
  labels: PlotLabels;
  reduce: boolean;
  onScrub?: (p: SeriesPoint | null) => void;
  onFirstHold?: () => void;
  onHoldChange?: (holding: boolean) => void;
}) {
  const { s } = useI18n();
  const t = useCopy(CHART_COPY);
  const scale = metricScale(metric);
  const viewRef = useRef(view);
  viewRef.current = view;
  const cbRef = useRef({ onScrub, onFirstHold, onHoldChange });
  cbRef.current = { onScrub, onFirstHold, onHoldChange };
  const handleIdxChange = useCallback((next: number | null) => {
    cbRef.current.onScrub?.(
      next == null ? null : (viewRef.current.points[next] ?? null),
    );
    cbRef.current.onHoldChange?.(next != null);
    if (next != null) cbRef.current.onFirstHold?.();
  }, []);
  const { ref, idx, x, handlers } = useScrub({
    xs: L.xs,
    nowIdx: L.nowIdx,
    onIdxChange: handleIdxChange,
  });
  const summaryId = useId();
  const tz = view.timeZone;

  const cur = idx ?? L.nowIdx;
  const p = view.points[cur];
  const valueText = (() => {
    if (!p) return '';
    const day = isTodayInLayout(p.t, L, view)
      ? s('tabToday')
      : weekdayShort(p.t, tz, lang);
    const when =
      (p.kind === 'now' ? s('now') + ', ' : '') +
      day +
      ' ' +
      hourText(p.t, tz, lang);
    if (p.aqi == null) return when + ', ' + t('noData');
    if (metric !== 'aqi')
      return `${when}, ${POLLUTANT_LABEL[metric]} ${Math.round(p.aqi * scale)} µg/m³${p.kind === 'forecast' ? ', ' + t('forecastAria') : ''}`;
    return `${when}, AQI ${Math.round(p.aqi)}, ${s(BAND_KEYS[bandForAqi(p.aqi)])}${p.kind === 'forecast' ? ', ' + t('forecastAria') : ''}`;
  })();

  const summary = useMemo(() => {
    if (view.average == null || !view.peak || !view.low) return '';
    const at = (pt: { t: number }) =>
      (view.range === '3d' ? weekdayShort(pt.t, tz, lang) + ' ' : '') +
      hourText(pt.t, tz, lang);
    return t(view.bestWindow ? 'summary' : 'summaryNoBest', {
      avg: Math.round(view.average * scale),
      peak: Math.round(view.peak.aqi * scale),
      peakAt: at(view.peak),
      low: Math.round(view.low.aqi * scale),
      lowAt: at(view.low),
      best: view.bestWindow
        ? (view.range === '3d' &&
          !isTodayInLayout(view.bestWindow.from, L, view)
            ? weekdayShort(view.bestWindow.from, tz, lang) + ' '
            : '') +
          rangeText(view.bestWindow.from, view.bestWindow.to, tz, lang) +
          ', AQI ' +
          Math.round(view.bestWindow.meanAqi)
        : '',
    });
  }, [view, tz, lang, t, L, scale]);

  return (
    <div
      ref={ref}
      data-air-plot=""
      role="slider"
      tabIndex={0}
      className="app-focus"
      aria-label={t('chartLabel')}
      aria-orientation="horizontal"
      aria-valuemin={0}
      aria-valuemax={Math.max(0, view.points.length - 1)}
      aria-valuenow={cur}
      aria-valuetext={valueText}
      aria-describedby={summary ? summaryId : undefined}
      {...handlers}
      style={{
        position: 'relative',
        width: L.W,
        height: L.svgH,
        borderRadius: 14,
        touchAction: 'pan-y',
        cursor: 'ew-resize',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
        WebkitTapHighlightColor: 'transparent',
      }}
    >
      <Plot
        detail={detail}
        scale={scale}
        view={view}
        L={L}
        lang={lang}
        labels={labels}
        reduce={reduce}
        holding={idx != null}
      />
      <ScrubLayer L={L} view={view} idx={idx} x={x} />
      <Readout
        metric={metric}
        L={L}
        view={view}
        idx={idx}
        reduce={reduce}
        lang={lang}
        x={x}
      />
      {summary && (
        <span id={summaryId} style={SR_ONLY}>
          {summary}
        </span>
      )}
    </div>
  );
}
