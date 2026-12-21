/** Today bottom variant U (default): one calm page below the headline. A quiet "For you" strip (one button, opens the full guide), then variant A's pull line, Today / 3 days switch and the chart drawn on the paper, one wide tile for the main driver, the other three pollutants in one row, and a quiet "Trends and details" row. Every pollutant value appears once. */
import { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import { buildSeriesView, type SeriesRange } from '../../../lib/air/airSeries';
import { HOUR_MS, localHour } from '../../../lib/air/time';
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
import { Safe } from '../../chrome/Safe';
import { hourLabel } from '../../helpers';
import { useCopy } from '../../copy';
import { DriverTile } from './DriverTile';
import { splitPollutants } from './pollutantModel';
import { ChartSlot, CHART_PLOT_H } from './ChartSlot';
import { LEDGER_COPY } from './ledgerCopy';
import { PullLine } from './PullLine';
import { useBottomFixture } from './devFixture';
import { airOutAt, bestTimeOf } from './bestWindow';
import { COPY as C_COPY } from './guideCopy';
import { guideFor } from './guide';
import { ForYou } from './ForYou';
import { InAir } from './InAir';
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
  const c = useCopy(C_COPY);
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
  const guide = useMemo(() => guideFor(p.aqi), [p.aqi]);
  const best = useMemo(
    () => bestTimeOf(series, dayView, new Date()),
    [series, dayView],
  );
  const airOut = useMemo(() => {
    const airAt = airOutAt(best);
    return airAt != null && best.kind === 'window'
      ? hourLabel(localHour(airAt, best.timeZone), lang)
      : null;
  }, [best, lang]);
  const guideLoading = p.aqi == null && p.loading;
  const title =
    p.scrubHour != null
      ? c('forAt', { time: hourLabel(p.scrubHour, lang) })
      : c('forNow');

  const { driver, rest } = useMemo(
    () => splitPollutants(p.pols ?? []),
    [p.pols],
  );
  const restReady = !p.loading && !!p.pols && !!driver;

  return (
    <section
      aria-label={t('today')}
      style={{ padding: `0 ${PAGE_X}px ${SP.xl}px` }}
    >
      <ForYou
        guide={guide}
        hue={p.band?.hue ?? null}
        loading={guideLoading}
        title={title}
        airOut={airOut}
      />

      {!failed && (
        <>
          <div style={{ marginTop: SP.xxl }}>
            <PullLine
              status={series.status}
              view={p.view ?? dayView}
              lang={lang}
              s={p.s}
            />
          </div>
          <div style={{ marginTop: SP.xl }}>
            <Segmented<SeriesRange>
              id="u-range"
              label={a('rangeLabel')}
              value={range}
              onChange={setRange}
              disabled={series.status !== 'available'}
              options={[
                { value: 'day', label: p.s('v3TrToday') },
                { value: '3d', label: a('range3d') },
              ]}
            />
          </div>
        </>
      )}
      <div style={{ margin: `${failed ? SP.xl : SP.md}px -${PAGE_X}px 0` }}>
        <ChartSlot p={p} stats={false} height={CHART_PLOT_H} />
      </div>

      <div style={{ marginTop: SP.xxl }}>
        <DriverTile flat wide i={0} pols={p.pols} loading={p.loading} />
      </div>

      <div style={{ marginTop: SP.xxl }}>
        <InAir
          rest={restReady ? rest : null}
          loading={!restReady && (p.loading || !p.pols)}
        />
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
            marginTop: SP.lg,
            padding: 0,
            border: 'none',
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
    </section>
  );
}
