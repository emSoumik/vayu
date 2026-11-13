import React from 'react';
import { motion } from 'motion/react';
import { BREATH_SECONDS, EASE_BREATH, EASE } from './tokens';

/** Phool — a four-lobed flower. Brand glyph, title eyebrow marker, destination pin. */
export function Phool({
  size = 16,
  color = 'currentColor',
  heart,
}: {
  size?: number;
  color?: string;
  heart?: string;
}) {
  const petal = 'M12 12C7 9.6 6.8 4.4 12 1.4C17.2 4.4 17 9.6 12 12Z';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      {[0, 90, 180, 270].map((r) => (
        <path
          key={r}
          d={petal}
          transform={`rotate(${r} 12 12)`}
          fill={color}
          fillOpacity={0.92}
        />
      ))}
      {heart && <circle cx="12" cy="12" r="2.1" fill={heart} />}
    </svg>
  );
}

const OUTER = 'M0 0C-7.5 -9 -7.5 -24 0 -35C7.5 -24 7.5 -9 0 0Z';

const LAYER_STYLE: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  transformOrigin: '50% 50%',
};

/** Kamal — eight-petal lotus in two layers. open: 0 (closed) to 1 (bloomed). */
export function Kamal({
  size = 120,
  open = 1,
  color,
  accent,
  seconds = BREATH_SECONDS,
  breathing = false,
  reduced = false,
}: {
  size?: number;
  open?: number;
  color: string;
  accent: string;
  seconds?: number;
  breathing?: boolean;
  reduced?: boolean;
}) {
  const transition = reduced
    ? { duration: 0 }
    : { duration: seconds, ease: breathing ? EASE_BREATH : EASE };
  const svgProps = {
    width: size,
    height: size,
    viewBox: '-40 -40 80 80',
    'aria-hidden': true as const,
    style: { display: 'block', overflow: 'visible' },
  };
  return (
    <div
      aria-hidden="true"
      style={{ position: 'relative', width: size, height: size }}
    >
      {/* Wrappers are HTML so scale pivots on the true centre. */}
      <motion.div
        style={LAYER_STYLE}
        initial={reduced ? false : { scale: 0.58, opacity: 0.55 }}
        animate={{ scale: 0.58 + 0.42 * open, opacity: 0.55 + 0.45 * open }}
        transition={transition}
      >
        <svg {...svgProps}>
          {Array.from({ length: 8 }, (_, i) => (
            <path
              key={i}
              d={OUTER}
              transform={`rotate(${i * 45})`}
              fill={color}
              fillOpacity={0.14}
              stroke={color}
              strokeOpacity={0.75}
              strokeWidth={0.9}
            />
          ))}
        </svg>
      </motion.div>
      <motion.div
        style={LAYER_STYLE}
        initial={reduced ? false : { scale: 0.5, opacity: 0.6 }}
        animate={{ scale: 0.5 + 0.5 * open, opacity: 0.6 + 0.4 * open }}
        transition={transition}
      >
        <svg {...svgProps}>
          {Array.from({ length: 8 }, (_, i) => (
            <path
              key={i}
              d={OUTER}
              transform={`rotate(${22.5 + i * 45}) scale(0.62)`}
              fill={accent}
              fillOpacity={0.3}
              stroke={accent}
              strokeOpacity={0.85}
              strokeWidth={1.2}
            />
          ))}
        </svg>
      </motion.div>
      <svg
        {...svgProps}
        style={{ ...svgProps.style, position: 'absolute', inset: 0 }}
      >
        <circle r="3.2" fill={accent} />
        <circle
          r="5.6"
          fill="none"
          stroke={accent}
          strokeOpacity={0.4}
          strokeWidth={0.8}
        />
      </svg>
    </div>
  );
}

/** Chakra gauge — 24 spokes after the Ashoka Chakra. Spokes light up with value (0-100). */
export function ChakraGauge({
  size = 140,
  value,
  color,
  track,
  reduced,
  children,
}: {
  size?: number;
  value: number;
  color: string;
  track: string;
  reduced?: boolean;
  children?: React.ReactNode;
}) {
  const c = size / 2;
  const lit = Math.round((Math.max(0, Math.min(100, value)) / 100) * 24);
  const r1 = size * 0.355;
  const r2 = size * 0.455;
  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-hidden="true"
      >
        <circle
          cx={c}
          cy={c}
          r={size * 0.485}
          fill="none"
          stroke={track}
          strokeWidth={0.8}
        />
        <circle
          cx={c}
          cy={c}
          r={size * 0.325}
          fill="none"
          stroke={track}
          strokeWidth={0.8}
        />
        {Array.from({ length: 24 }, (_, i) => {
          const a = (i / 24) * Math.PI * 2 - Math.PI / 2;
          const on = i < lit;
          return (
            <motion.line
              key={i}
              x1={c + Math.cos(a) * r1}
              y1={c + Math.sin(a) * r1}
              x2={c + Math.cos(a) * r2}
              y2={c + Math.sin(a) * r2}
              stroke={on ? color : track}
              strokeWidth={on ? 2.4 : 1.4}
              strokeLinecap="round"
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{
                duration: 0.5,
                delay: reduced ? 0 : i * 0.018,
                ease: EASE,
              }}
            />
          );
        })}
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

/** Rekha — hairline divider with a flower in the middle. */
export function Rekha({
  color,
  width = 120,
}: {
  color: string;
  width?: number;
}) {
  return (
    <div
      style={{ display: 'flex', alignItems: 'center', gap: 8, width, color }}
      aria-hidden="true"
    >
      <span
        style={{
          flex: 1,
          height: 1,
          background: 'currentColor',
          opacity: 0.35,
        }}
      />
      <Phool size={11} color="currentColor" />
      <span
        style={{
          flex: 1,
          height: 1,
          background: 'currentColor',
          opacity: 0.35,
        }}
      />
    </div>
  );
}

/** Kolam dots — a pulli grid, faded toward the centre. */
export function KolamDots({ color }: { color: string }) {
  return (
    <svg
      aria-hidden="true"
      width="100%"
      height="100%"
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
    >
      <defs>
        <pattern
          id="vw-pulli"
          width="24"
          height="24"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="12" cy="12" r="1.15" fill={color} />
        </pattern>
        <radialGradient id="vw-pulli-fade" cx="50%" cy="50%" r="72%">
          <stop offset="0.25" stopColor="#000" />
          <stop offset="1" stopColor="#fff" />
        </radialGradient>
        <mask id="vw-pulli-mask">
          <rect width="100%" height="100%" fill="url(#vw-pulli-fade)" />
        </mask>
      </defs>
      <rect
        width="100%"
        height="100%"
        fill="url(#vw-pulli)"
        mask="url(#vw-pulli-mask)"
      />
    </svg>
  );
}

const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .6 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

/** Film grain on a fixed, non-interactive layer. */
export function Grain({ opacity = 0.06 }: { opacity?: number }) {
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        backgroundImage: GRAIN,
        opacity,
        zIndex: 40,
      }}
    />
  );
}
