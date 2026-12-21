/** Variant A: the chart, or a stand-in shaped like it. The chart draws its own loading and error states for a Card; edge to edge they would touch the screen, so those two states are drawn here, inset. */
import { SeriesChart } from '../../chart';
import { chartRoom, DEFAULT_PLOT_H, plotHeight } from '../../chart/room';
import { PAGE_X, RADIUS, TYPE, COLORS, bodyStyle } from '../../theme';
import type { BottomProps } from './types';
import { Skel } from './Skel';

/** Plot height (headroom included) Variant U asks for: tall enough that the day reads as a real shape, not a strip. */
export const CHART_PLOT_H = 208;
/** Space kept clear on each side of the chart (px). 0 = edge to edge. */
const BLEED_INSET = PAGE_X;

/** `stats` false drops the Average/Peak/Lowest strip (Variant U: the chart already labels its peak and low). `height`: the plot height, when the page wants it tighter than the chart's default. */
export function ChartSlot({
  p,
  stats = true,
  height,
}: {
  p: BottomProps;
  stats?: boolean;
  height?: number;
}) {
  if (p.series.status === 'available')
    return (
      <div style={{ padding: `0 ${BLEED_INSET}px` }}>
        <SeriesChart
          series={p.series}
          view={p.view}
          range={p.range}
          onRangeChange={p.setRange}
          onScrub={p.onScrubPoint}
          lang={p.lang}
          showRange={false}
          showStats={stats}
          height={height}
        />
      </div>
    );
  if (p.series.status === 'error')
    return (
      <div
        style={{
          minHeight: plotHeight(height ?? DEFAULT_PLOT_H),
          display: 'grid',
          placeItems: 'center',
          padding: `0 ${PAGE_X}px`,
          textAlign: 'center',
        }}
      >
        <p
          role="status"
          style={{
            ...bodyStyle(p.lang, TYPE.body),
            margin: 0,
            color: COLORS.ink2,
            textWrap: 'pretty',
          }}
        >
          {p.s('dayUnavailable')}
        </p>
      </div>
    );
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={p.s('loading')}
      style={{ padding: `0 ${PAGE_X}px` }}
    >
      <Skel h={chartRoom(height)} r={RADIUS.inner} />
    </div>
  );
}
