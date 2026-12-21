/** Variant A: static placeholder block shaped like the content it stands in for (same fill Today uses for its sentence). */
import type { CSSProperties } from 'react';
import { INNER_FILL } from '../../theme';

export const Skel = ({
  h,
  w = '100%',
  r = 8,
  style,
}: {
  h: number;
  w?: number | string;
  r?: number;
  style?: CSSProperties;
}) => (
  <div
    aria-hidden="true"
    style={{
      height: h,
      width: w,
      borderRadius: r,
      background: INNER_FILL,
      ...style,
    }}
  />
);
