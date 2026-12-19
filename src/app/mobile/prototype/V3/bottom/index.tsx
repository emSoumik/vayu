/** The section of Today below the headline sentence (see U.tsx): a quiet "For you" strip, the pull line, Today / 3 days switch and chart, the main driver, the other pollutants, and a link to Trends. */
import Bottom from './U';
import { Card } from '../Ui';
import { SeriesChart } from '../chart';
import { Safe } from '../Safe';
import type { BottomProps } from './types';

/** Dev only: ?chartlab=1 renders just the chart in a Card (a bench for the chart); add &chartfx=1 for the built-in fixture. */
const isLab = () => import.meta.env.DEV && new URLSearchParams(window.location.search).get('chartlab') === '1';

export function TodayBottom(props: BottomProps) {
  if (isLab())
    return (
      <div style={{ padding: '0 20px' }}>
        <Card>
          <SeriesChart series={props.series} view={props.view} range={props.range} onRangeChange={props.setRange} onScrub={props.onScrubPoint} lang={props.lang} />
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
