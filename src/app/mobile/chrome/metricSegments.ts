import { COLORS } from '../theme';

/** [band, end as a share of the track]: each band blends into the next. */
export type Segment = readonly [band: number, end: number];

/** US AQI scale up to 300 (above that the marker sits at the end). */
export const AQI_SEGMENTS: readonly Segment[] = [
  [0, 50 / 300],
  [1, 100 / 300],
  [2, 150 / 300],
  [3, 200 / 300],
  [4, 1],
];

/** Pollutant at 0 to 2x its guide value. */
export const SHARE_SEGMENTS: readonly Segment[] = [
  [0, 0.25],
  [1, 0.5],
  [2, 0.75],
  [3, 1],
];

export const CARD_FILL = COLORS.white;
