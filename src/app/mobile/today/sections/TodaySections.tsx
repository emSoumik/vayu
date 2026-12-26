/** Today below the day, one calm page: one card with the best time, the Today / 3 days switch, the chart and the way to Trends, and one with what is in the air as particles you can sort. */
import { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import { buildSeriesView, type SeriesRange } from '../../../lib/air/airSeries';
import { HOUR_MS } from '../../../lib/air/time';
import {
  PAGE_X,
  PRESS,
  PRESS_T,
  SP,
  TYPE,
  COLORS,
  bodyStyle,
} from '../../theme';
import { Card } from '../../chrome/Ui';
import { SeriesChart } from '../../chart';
import { Panel } from '../../chrome/Panel';
import { Safe } from '../../chrome/Safe';
import { useCopy } from '../../copy';
import { AirField } from './AirField';
import { ChartSlot, CHART_PLOT_H } from './ChartSlot';
import { LEDGER_COPY } from './ledgerCopy';
import { PullLine } from './PullLine';
import { useBottomFixture } from './devFixture';
import { UCOPY } from './forYouCopy';
import { Segmented } from '../../chrome/Ui';
import type { BottomProps } from './types';

const isLab = () =>
  import.meta.env.DEV &&
  new URLSearchParams(window.location.search).get('chartlab') === '1';

export function TodayBottom(props: BottomProps) {
  if (isLab())
    return (
      <div style={{ padding: '0 20px' }}>
        <Card>
          <SeriesChart
            series={props.series}
            view={props.view}
            range={props.range}
            onRangeChange={props.setRange}
            onScrub={props.onScrubPoint}
            lang={props.lang}
          />
        </Card>
      </div>
    );
  return (
    <Safe name="Today bottom">
      <Bottom {...props} />
    </Safe>
  );
}
export type { BottomProps } from './types';

export default function Bottom(props: BottomProps) {
  const p = useBottomFixture(props);
  const { lang } = p;
  const t = useCopy(UCOPY);
  const a = useCopy(LEDGER_COPY);
  const hourKey = Math.floor(Date.now() / HOUR_MS);

  const { range, setRange } = p;
  const series = p.series;
  const dayView = useMemo(() => {
    if (p.view && p.view.range === 'day') return p.view;
    return series.status === 'available'
      ? buildSeriesView(series.series, 'day', new Date())
      : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.view, series, hourKey]);

  const failed = series.status === 'error';

  return (
    <section
      aria-label={t('today')}
      style={{ padding: `0 ${PAGE_X}px ${SP.xl}px` }}
    >
      <Panel>
        {!failed && (
          <>
            <div>
              <PullLine
                status={series.status}
                view={p.view ?? dayView}
                lang={lang}
                s={p.s}
              />
            </div>
            <div style={{ marginTop: SP.lg }}>
              <Segmented<SeriesRange>
                id="u-range"
                label={a('rangeLabel')}
                value={range}
                onChange={setRange}
                disabled={series.status !== 'available'}
                options={[
                  { value: 'day', label: p.s('trToday') },
                  { value: '3d', label: a('range3d') },
                ]}
              />
            </div>
          </>
        )}
        <div style={{ marginTop: failed ? 0 : SP.lg }}>
          <ChartSlot p={p} height={CHART_PLOT_H} />
        </div>
        {p.onMore && (
          <motion.button
            type="button"
            className="app-focus"
            onClick={p.onMore}
            whileTap={{ scale: PRESS }}
            transition={PRESS_T}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
              minHeight: 48,
              margin: `${SP.lg}px 0 -${SP.md}px`,
              padding: 0,
              border: 'none',
              borderTop: `1px solid ${COLORS.hairline}`,
              background: 'transparent',
              color: COLORS.ink2,
              cursor: 'pointer',
              textAlign: 'left',
              touchAction: 'manipulation',
              WebkitTapHighlightColor: 'transparent',
              ...bodyStyle(lang, TYPE.body),
            }}
          >
            {t('more')}
            <ChevronRight size={18} aria-hidden="true" />
          </motion.button>
        )}
      </Panel>
      <Panel style={{ marginTop: SP.md, overflow: 'hidden' }}>
        <AirField pols={p.pols} loading={p.loading} />
      </Panel>
    </section>
  );
}
