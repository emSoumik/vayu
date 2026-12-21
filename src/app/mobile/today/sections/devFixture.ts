/**
 * DEV ONLY (the import.meta.env.DEV guard strips it from production builds). Lets the section be checked in every state
 * while the live data is calm or still loading. Real data always wins over the series fixture.
 *   ?chartfx=1                                       sample series (and sample pollutants when there are none) while the real series is not available
 *   ?afx=sample                                      the sample series even when real data is available
 *   ?polfx=clean|moderate|elevated|high|severe|null|empty   pollutant presets (ratios to the guide from 0.15 up to 5)
 *   ?afx=loading|error                               force the loading / error state
 */
import { useMemo } from 'react';
import type { AirPollutant } from '../../../components/now/airReading';
import { buildSeriesView, buildAirSeries } from '../../../lib/air/airSeries';
import { buildSampleHistory } from '../../../lib/air/sample';
import type { BottomProps } from './types';

const PRESETS: Record<string, (number | null)[]> = {
  clean: [9, 22, 8, 31],
  moderate: [24, 46, 18, 52],
  elevated: [52, 118, 46, 88],
  high: [150, 280, 140, 190],
  severe: [320, 520, 260, 240],
  null: [24, null, 18, 52],
  empty: [null, null, null, null],
};

const make = (v: (number | null)[]): AirPollutant[] =>
  [
    ['pm25', 'PM2.5', 60],
    ['pm10', 'PM10', 100],
    ['no2', 'NO₂', 80],
    ['o3', 'O₃', 100],
  ].map(([id, label, guide], i) => ({
    id: id as AirPollutant['id'],
    label: label as string,
    value: v[i],
    unit: 'µg/m³',
    guide: guide as number,
    note: '',
  }));

export function useBottomFixture(p: BottomProps): BottomProps {
  const q = import.meta.env.DEV
    ? new URLSearchParams(window.location.search)
    : null;
  const wantSeries =
    q?.get('afx') === 'sample' ||
    (q?.get('chartfx') === '1' && p.series.status !== 'available');
  const sample = useMemo(
    () =>
      wantSeries
        ? buildAirSeries(
            buildSampleHistory({
              id: 'a-fixture',
              name: 'Bengaluru',
              latitude: 12.9716,
              longitude: 77.5946,
            }),
          )
        : null,
    [wantSeries],
  );
  const view = useMemo(
    () => (sample ? buildSeriesView(sample, p.range, new Date()) : null),
    [sample, p.range],
  );
  if (!q) return p;

  let out = p;
  if (sample)
    out = {
      ...out,
      series: { status: 'available', series: sample },
      view,
      pols: out.pols ?? make(PRESETS.moderate),
      loading: false,
    };
  const afx = q.get('afx');
  if (afx === 'loading')
    out = {
      ...out,
      series: { status: 'loading' },
      view: null,
      pols: null,
      loading: true,
    };
  if (afx === 'error')
    out = {
      ...out,
      series: { status: 'error', message: 'fixture' },
      view: null,
    };
  const polfx = q.get('polfx');
  if (polfx && PRESETS[polfx])
    out = { ...out, pols: make(PRESETS[polfx]), loading: false };
  return out;
}
