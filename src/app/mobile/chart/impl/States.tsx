/** Loading skeleton, error line and "not enough data" line, all the size of the plot so nothing jumps when data arrives. */
import type { ReactNode } from 'react';
import { INNER_FILL, TYPE, COLORS, bodyStyle } from '../../theme';
import type { Lang } from '../../../i18n/useI18n';
import { EDGE, TOP } from './layout';
import { AXIS_GAP, plotHeight } from '../room';

/** A quiet stand-in for the plot: a soft wave on its baseline and four axis stubs. No spinner, no motion. */
export function PlotSkeleton({ W, H }: { W: number; H: number }) {
  const x0 = EDGE;
  const x1 = W - EDGE;
  const baseY = H - 1;
  const wave = Array.from({ length: 25 }, (_, k) => {
    const u = k / 24;
    const x = x0 + u * (x1 - x0);
    const y =
      TOP +
      (baseY - TOP) *
        (0.52 -
          0.2 * Math.sin(u * Math.PI * 2.4 + 0.6) -
          0.1 * Math.sin(u * Math.PI * 5.1));
    return [x, y] as const;
  });
  const d = wave
    .map(([x, y], k) => (k ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1))
    .join(' ');
  return (
    <svg
      width={W}
      height={plotHeight(H)}
      aria-hidden="true"
      style={{ display: 'block' }}
    >
      <line
        x1={x0}
        x2={x1}
        y1={baseY + 0.5}
        y2={baseY + 0.5}
        stroke={COLORS.ink}
        strokeOpacity={0.06}
        shapeRendering="crispEdges"
      />
      <path
        d={d}
        fill="none"
        stroke={COLORS.ink}
        strokeOpacity={0.08}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {[0, 0.33, 0.66, 1].map((u) => (
        <rect
          key={u}
          x={Math.min(x1 - 30, x0 + u * (x1 - x0 - 30))}
          y={baseY + AXIS_GAP + 2}
          width={30}
          height={9}
          rx={4.5}
          fill={INNER_FILL}
        />
      ))}
    </svg>
  );
}

/** One calm line, centred in the plot's footprint. */
export function PlotMessage({
  H,
  lang,
  children,
}: {
  H: number;
  lang: Lang;
  children: ReactNode;
}) {
  return (
    <div
      style={{
        height: plotHeight(H),
        display: 'grid',
        placeItems: 'center',
        padding: '0 16px',
        textAlign: 'center',
      }}
    >
      <p
        style={{
          ...bodyStyle(lang, TYPE.body),
          color: COLORS.ink2,
          margin: 0,
          maxWidth: 260,
          textWrap: 'balance',
        }}
      >
        {children}
      </p>
    </div>
  );
}
