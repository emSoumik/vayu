/** Lazy, so the chart's code arrives after the screen, and boundary-wrapped, so a failure in it can't blank the screen. */
import { Suspense, lazy } from 'react';
import { Safe } from '../chrome/Safe';
import type { SeriesChartProps } from './types';

const Impl = lazy(() => import('./SeriesChart'));

export function SeriesChart(props: SeriesChartProps) {
  return (
    <Safe name="SeriesChart">
      <Suspense fallback={<div style={{ height: props.height ?? 200 }} />}>
        <Impl {...props} />
      </Suspense>
    </Safe>
  );
}
export type { SeriesChartProps } from './types';
