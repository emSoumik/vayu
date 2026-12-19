/** PROTOTYPE: lazy, boundary-wrapped chart so a half-edited implementation can never blank the screen. The implementation lives in SeriesChart.tsx (CHART worker). */
import { Suspense, lazy } from 'react';
import { Safe } from '../Safe';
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
