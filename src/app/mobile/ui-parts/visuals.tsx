import React from 'react';
import { motion } from 'motion/react';
import { AQI_SPECTRUM, EASE, SYS, aqiTone, rgba } from './tokens';

export function Sparkline({
  data,
  color,
  width = 120,
  height = 36,
  fill = true,
}: {
  data: number[];
  color: string;
  width?: number;
  height?: number;
  fill?: boolean;
}) {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const pts = data.map((v, i) => [
    (i / (data.length - 1)) * (width - 4) + 2,
    height - 3 - ((v - min) / Math.max(1, max - min)) * (height - 8),
  ]);
  const d = pts
    .map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
    .join('');
  const id = React.useId().replace(/:/g, '');
  const last = pts[pts.length - 1];
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      style={{ display: 'block', overflow: 'visible' }}
    >
      <defs>
        <linearGradient id={`sg${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.28" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {fill && (
        <path
          d={`${d}L${last[0]} ${height}L${pts[0][0]} ${height}Z`}
          fill={`url(#sg${id})`}
        />
      )}
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={last[0]}
        cy={last[1]}
        r={3.6}
        fill="#fff"
        stroke={color}
        strokeWidth={2.2}
      />
    </svg>
  );
}

/** Single activity-style ring. */
export function Ring({
  value,
  size = 120,
  stroke = 16,
  from,
  to,
  children,
}: {
  value: number;
  size?: number;
  stroke?: number;
  from: string;
  to: string;
  children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const id = React.useId().replace(/:/g, '');
  return (
    <div
      style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-hidden="true"
        style={{ transform: 'rotate(-90deg)' }}
      >
        <defs>
          <linearGradient id={`rg${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={from} />
            <stop offset="1" stopColor={to} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={rgba(to, 0.18)}
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#rg${id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - Math.min(1, value / 100)) }}
          transition={{ duration: 1.2, delay: 0.15, ease: EASE }}
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {children}
      </div>
    </div>
  );
}

/** Four-band AQI scale with a marker. */
export function AqiScale({ aqi, max = 300 }: { aqi: number; max?: number }) {
  const tone = aqiTone(aqi);
  return (
    <div
      role="img"
      aria-label={`AQI ${aqi} on a 0 to ${max} scale, ${tone.en}`}
      style={{ position: 'relative', paddingTop: 2 }}
    >
      <div
        style={{
          height: 8,
          borderRadius: 999,
          background: AQI_SPECTRUM,
          boxShadow: `0 0 0 1px ${rgba(SYS.gold, 0.45)}`,
        }}
      />
      <motion.span
        initial={{ opacity: 0, scale: 0.4 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.4, ease: EASE }}
        style={{
          position: 'absolute',
          top: -2,
          left: `calc(${Math.min(1, aqi / max) * 100}% - 9px)`,
          width: 18,
          height: 18,
          borderRadius: 999,
          background: '#fff',
          boxShadow: `0 0 0 3px ${SYS[tone.hue]}, 0 2px 6px rgba(20,18,58,0.28)`,
        }}
      />
    </div>
  );
}
