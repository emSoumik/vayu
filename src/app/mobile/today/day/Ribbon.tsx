/** One activity across the day: a ribbon that opens where it is fine and thins to a thread where it is not. Thickness carries the meaning, colour repeats it. */
import { useEffect, useId, useRef } from 'react';
import { animate, useReducedMotion } from 'motion/react';
import { AQI_STRIP, EASE_INOUT, bandIndex } from '../../theme';
import type { Amount } from './outdoors';

export const RIBBON_H = 26;
const THICK: Record<Amount, number> = { 0: 2.5, 1: 13, 2: 24 };
const FADED = 'rgba(16,22,43,0.2)';
const GO: Record<Amount, string> = {
  0: FADED,
  1: AQI_STRIP[2],
  2: AQI_STRIP[0],
};
/** A mask is something to do, not a sign of good air, so it is never green. */
const WEAR: Record<Amount, string> = { 0: FADED, 1: '#8D95B8', 2: '#3D4875' };
const PER_HOUR = 8;

/** Outline of a band whose thickness eases from one hour's to the next, with rounded ends. */
export function ribbonPath(thick: readonly number[], width: number): string {
  const n = thick.length;
  const total = n * PER_HOUR;
  const top: string[] = [];
  const bottom: string[] = [];
  for (let k = 0; k <= total; k += 1) {
    const u = k / PER_HOUR - 0.5;
    const i = Math.max(0, Math.min(n - 1, Math.floor(u)));
    const j = Math.min(n - 1, i + 1);
    const f = Math.max(0, Math.min(1, u - i));
    const t = thick[i] + (thick[j] - thick[i]) * f * f * (3 - 2 * f);
    const x = (k / total) * width;
    const r = t / 2;
    const edge = Math.min(x, width - x);
    const half = edge < r ? Math.sqrt(r * r - (r - edge) ** 2) : r;
    top.push(`${x.toFixed(1)} ${(RIBBON_H / 2 - half).toFixed(2)}`);
    bottom.push(`${x.toFixed(1)} ${(RIBBON_H / 2 + half).toFixed(2)}`);
  }
  return `M${top.join('L')}L${bottom.reverse().join('L')}Z`;
}

export function Ribbon({
  amounts,
  wear,
  width,
  past,
  delay,
}: {
  amounts: readonly Amount[];
  wear?: boolean;
  width: number;
  /** Hours already gone, drawn faint. */
  past: number;
  delay: number;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const reduce = useReducedMotion();
  const path = useRef<SVGPathElement>(null);
  const shown = useRef<number[]>(amounts.map(() => THICK[0]));
  const first = useRef(true);
  const key = amounts.join('');
  useEffect(() => {
    const to = [...key].map((c) => THICK[Number(c) as Amount]);
    const from =
      shown.current.length === to.length
        ? shown.current
        : to.map(() => THICK[0]);
    const draw = (f: number) => {
      shown.current = to.map((v, i) => from[i] + (v - from[i]) * f);
      path.current?.setAttribute('d', ribbonPath(shown.current, width));
    };
    if (reduce) {
      draw(1);
      return;
    }
    draw(0);
    const run = animate(0, 1, {
      duration: 0.75,
      delay: first.current ? 0.12 + delay : delay / 2,
      ease: EASE_INOUT,
      onUpdate: draw,
    });
    first.current = false;
    return () => run.stop();
  }, [key, width, reduce, delay]);

  const tone = wear ? WEAR : GO;
  const n = amounts.length;
  const cut = (past / n) * width;
  return (
    <svg
      width={width}
      height={RIBBON_H}
      viewBox={`0 0 ${width} ${RIBBON_H}`}
      aria-hidden="true"
      style={{ display: 'block' }}
    >
      <defs>
        <linearGradient
          id={`g${uid}`}
          gradientUnits="userSpaceOnUse"
          x1="0"
          x2={width}
          y1="0"
          y2="0"
        >
          {amounts.flatMap((a, i) => {
            // Where the ribbon narrows it keeps its own colour, and only the thread is grey.
            const left = i > 0 && amounts[i - 1] > a ? -0.1 : -0.5;
            const right = i < n - 1 && amounts[i + 1] > a ? 0.1 : 0.5;
            return [left, right].map((o) => (
              <stop
                key={`${i}${o < 0 ? 'a' : 'b'}`}
                offset={(i + 0.5 + o * 0.9) / n}
                style={{
                  stopColor: tone[a],
                  transition: reduce ? undefined : 'stop-color 600ms ease',
                }}
              />
            ));
          })}
        </linearGradient>
        <mask
          id={`m${uid}`}
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width={width}
          height={RIBBON_H}
        >
          <rect
            width={width}
            height={RIBBON_H}
            fill="#fff"
            fillOpacity="0.35"
          />
          <rect x={cut} width={width - cut} height={RIBBON_H} fill="#fff" />
        </mask>
      </defs>
      <path ref={path} fill={`url(#g${uid})`} mask={`url(#m${uid})`} />
    </svg>
  );
}

export const AIR_H = 52;
const PAD = 8;

/** Height of a value on the air line. */
export function airY(values: readonly (number | null)[]) {
  const known = values.filter((v): v is number => v != null);
  const low = Math.min(...known);
  const high = Math.max(...known);
  // A quiet day stays a quiet line: the scale never covers less than 60 points.
  const span = Math.max(60, high - low);
  return (v: number) =>
    AIR_H / 2 - ((v - (low + high) / 2) / span) * (AIR_H - PAD * 2);
}

/** The air behind the answers: the AQI of each hour as one line in the colours of its levels. A missing hour breaks it. */
export function AirLine({
  values,
  width,
  past,
  at,
}: {
  values: readonly (number | null)[];
  width: number;
  past: number;
  at: number;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const n = values.length;
  if (values.every((v) => v == null)) return null;
  const x = (i: number) => ((i + 0.5) / n) * width;
  const y = airY(values);
  // Tangents that never overshoot: flat at a turn, else the gentler of the two slopes on average.
  const slope = values.map((v, i) => {
    const [a, b] = [values[i - 1], values[i + 1]];
    if (v == null || a == null || b == null) return 0;
    const [p, q] = [y(v) - y(a), y(b) - y(v)];
    return p * q <= 0 ? 0 : (2 * p * q) / (p + q);
  });
  const step = width / n;
  let d = '';
  values.forEach((v, i) => {
    if (v == null) return;
    const before = values[i - 1];
    if (before == null) {
      d += `M${x(i).toFixed(1)} ${y(v).toFixed(1)}h0.01`;
      return;
    }
    d += `C${(x(i - 1) + step / 3).toFixed(1)} ${(y(before) + slope[i - 1] / 3).toFixed(1)} ${(x(i) - step / 3).toFixed(1)} ${(y(v) - slope[i] / 3).toFixed(1)} ${x(i).toFixed(1)} ${y(v).toFixed(1)}`;
  });
  const cut = (past / n) * width;
  const here = values[at];
  return (
    <svg
      width={width}
      height={AIR_H}
      viewBox={`0 0 ${width} ${AIR_H}`}
      aria-hidden="true"
      style={{ display: 'block', overflow: 'visible' }}
    >
      <defs>
        <linearGradient
          id={`a${uid}`}
          gradientUnits="userSpaceOnUse"
          x1="0"
          x2={width}
          y1="0"
          y2="0"
        >
          {values.map((v, i) =>
            v == null ? null : (
              <stop
                key={i}
                offset={(i + 0.5) / n}
                stopColor={AQI_STRIP[bandIndex(v)]}
              />
            ),
          )}
        </linearGradient>
        <mask
          id={`n${uid}`}
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width={width}
          height={AIR_H}
        >
          <rect width={width} height={AIR_H} fill="#fff" fillOpacity="0.35" />
          <rect x={cut} width={width - cut} height={AIR_H} fill="#fff" />
        </mask>
      </defs>
      <path
        d={d}
        fill="none"
        stroke={`url(#a${uid})`}
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
        mask={`url(#n${uid})`}
      />
      {here != null && (
        <circle
          cx={x(at)}
          cy={y(here)}
          r="6"
          fill="#fff"
          stroke={AQI_STRIP[bandIndex(here)]}
          strokeWidth="3.5"
        />
      )}
    </svg>
  );
}
