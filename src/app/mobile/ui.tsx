import React from 'react';
import { motion } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

/* ── Indic pigment palette (see docs/design/INDIC_THEME.md) ─────────────
 * Keys keep their historical names so components stay stable; values are
 * saturated Indic pigments held in hot/cool contrast and tied together by gold.
 *   red=sindoor  orange=kesar  yellow=haldi  green=neem  mint=mor (peacock)
 *   teal=deep mor  cyan=neel light  blue=neel (indigo dye)  indigo=raat-neel
 *   purple=jamun  pink=rani  maroon=manjistha  gold=sona (ornament only)
 */
/** Fills, charts and icons. */
export const SYS = {
  red: '#E0301E',
  orange: '#FF8A00',
  yellow: '#F5B700',
  green: '#22A04B',
  mint: '#00A39A',
  teal: '#008F8A',
  cyan: '#2A8FE0',
  blue: '#2F3FBF',
  indigo: '#3B2F9E',
  purple: '#7A2F9A',
  pink: '#E3197E',
  maroon: '#7A1F3D',
  gold: '#C9971C',
} as const;
export type Hue = keyof typeof SYS;

/** Text-safe variants, ≥4.5:1 on white and on the chuna ground. */
export const TEXT: Record<Hue, string> = {
  red: '#B8210F',
  orange: '#B85A00',
  yellow: '#8A6100',
  green: '#1B7A3A',
  mint: '#00716C',
  teal: '#00716C',
  cyan: '#0B5FA8',
  blue: '#2431A0',
  indigo: '#2E2580',
  purple: '#66247F',
  pink: '#B80F62',
  maroon: '#7A1F3D',
  gold: '#7A5A00',
};

export const UI = {
  /** chuna: cool lilac-tinted lime-wash ground */
  bg: '#F6F3FA',
  card: '#FFFFFF',
  label: '#14123A',
  label2: 'rgba(32,28,78,0.72)',
  label3: 'rgba(32,28,78,0.5)',
  sep: 'rgba(32,28,78,0.12)',
  fill: 'rgba(80,70,140,0.12)',
  fill2: 'rgba(80,70,140,0.08)',
  tint: SYS.mint,
  tintText: TEXT.mint,
  /** sona hairline used to tie hot and cool pairs */
  gold: SYS.gold,
};

/** Continuous AQI spectrum (neem → haldi → kesar → sindoor → jamun → manjistha). */
export const AQI_SPECTRUM = `linear-gradient(90deg, ${SYS.green} 0%, ${SYS.yellow} 25%, ${SYS.orange} 50%, ${SYS.red} 75%, ${SYS.purple} 90%, ${SYS.maroon} 100%)`;

/** Faint kolam dot grid for washes; always under 6% ink. */
export const KOLAM_BG = `radial-gradient(circle at 1px 1px, ${'rgba(47,63,191,0.10)'} 1px, transparent 1.4px) 0 0 / 14px 14px`;

export const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

/* ── Type (SF on Apple devices) ─────────────────────────────────────── */
export const FONT = {
  text: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Geist', 'Noto Sans Devanagari', 'Noto Sans Kannada', system-ui, sans-serif",
  display:
    "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Geist', 'Noto Sans Devanagari', 'Noto Sans Kannada', system-ui, sans-serif",
  rounded:
    "ui-rounded, 'SF Pro Rounded', -apple-system, BlinkMacSystemFont, 'Geist', system-ui, sans-serif",
};

export const EASE: [number, number, number, number] = [0.32, 0.72, 0, 1];
export const EASE_CSS = 'cubic-bezier(0.32,0.72,0,1)';

/* ── Semantics ──────────────────────────────────────────────────────── */
export function aqiTone(aqi: number): {
  hue: Hue;
  en: string;
  hi: string;
  kn: string;
} {
  if (aqi <= 50) return { hue: 'green', en: 'Good', hi: 'अच्छा', kn: 'ಉತ್ತಮ' };
  if (aqi <= 100)
    return { hue: 'yellow', en: 'Moderate', hi: 'मध्यम', kn: 'ಮಧ್ಯಮ' };
  if (aqi <= 150)
    return {
      hue: 'orange',
      en: 'Unhealthy for sensitive groups',
      hi: 'संवेदनशील के लिए अस्वस्थ',
      kn: 'ಸೂಕ್ಷ್ಮರಿಗೆ ಅನಾರೋಗ್ಯಕರ',
    };
  if (aqi <= 200)
    return { hue: 'red', en: 'Unhealthy', hi: 'अस्वस्थ', kn: 'ಅನಾರೋಗ್ಯಕರ' };
  if (aqi <= 300)
    return {
      hue: 'purple',
      en: 'Very unhealthy',
      hi: 'बहुत अस्वस्थ',
      kn: 'ತುಂಬಾ ಅನಾರೋಗ್ಯಕರ',
    };
  return { hue: 'maroon', en: 'Hazardous', hi: 'खतरनाक', kn: 'ಅಪಾಯಕಾರಿ' };
}
export const scoreHue = (s: number): Hue =>
  s >= 70 ? 'green' : s >= 50 ? 'orange' : 'red';

export function useT() {
  const { lang } = useLanguage();
  const k = lang === 'kannada';
  return { k, t: (hi: string, kn: string) => (k ? kn : hi) };
}

/* ── Layout ─────────────────────────────────────────────────────────── */
export function Page({
  children,
  wash,
}: {
  children: React.ReactNode;
  wash?: string;
}) {
  return (
    <div
      className="absolute inset-0 overflow-y-auto overflow-x-hidden"
      style={{ overscrollBehavior: 'contain' }}
    >
      {wash && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            height: 320,
            background: KOLAM_BG,
            maskImage: 'linear-gradient(#000, transparent)',
            WebkitMaskImage: 'linear-gradient(#000, transparent)',
            pointerEvents: 'none',
          }}
        />
      )}
      {wash && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            height: 420,
            background: `linear-gradient(180deg, ${rgba(wash, 0.22)} 0%, ${rgba(wash, 0.08)} 45%, ${rgba(wash, 0)} 100%)`,
            pointerEvents: 'none',
          }}
        />
      )}
      <div
        style={{
          position: 'relative',
          padding: 'var(--vw-top, 56px) 16px 120px',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {children}
      </div>
    </div>
  );
}

/** iOS large title with an optional caption and trailing accessory. */
export function LargeTitle({
  title,
  caption,
  trailing,
}: {
  title: string;
  caption?: React.ReactNode;
  trailing?: React.ReactNode;
}) {
  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        gap: 12,
        padding: '6px 4px 18px',
      }}
    >
      <div style={{ minWidth: 0 }}>
        {caption && (
          <div
            style={{
              fontFamily: FONT.text,
              fontSize: 13,
              fontWeight: 600,
              color: UI.label2,
              letterSpacing: '-0.005em',
              marginBottom: 2,
            }}
          >
            {caption}
          </div>
        )}
        <h1
          style={{
            margin: 0,
            fontFamily: FONT.display,
            fontSize: 34,
            fontWeight: 700,
            letterSpacing: '0.012em',
            lineHeight: 1.1,
            color: UI.label,
          }}
        >
          {title}
        </h1>
      </div>
      {trailing}
    </header>
  );
}

export function SectionHeader({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        padding: '26px 4px 10px',
      }}
    >
      <h2
        style={{
          margin: 0,
          fontFamily: FONT.display,
          fontSize: 22,
          fontWeight: 700,
          letterSpacing: '0.01em',
          color: UI.label,
        }}
      >
        {title}
      </h2>
      {action && (
        <button
          type="button"
          onClick={onAction}
          style={{
            minHeight: 44,
            margin: '-12px -8px -12px 0',
            padding: '0 8px',
            border: 'none',
            background: 'transparent',
            fontFamily: FONT.text,
            fontSize: 17,
            color: UI.tintText,
          }}
        >
          {action}
        </button>
      )}
    </div>
  );
}

export function Reveal({
  children,
  delay = 0,
}: {
  children: React.ReactNode;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.6, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/* ── Cards ──────────────────────────────────────────────────────────── */
export function Card({
  children,
  onClick,
  label,
  padding = 16,
  style,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  label?: string;
  padding?: number;
  style?: React.CSSProperties;
}) {
  const interactive = !!onClick;
  return (
    <motion.div
      role={interactive ? 'button' : undefined}
      aria-label={label}
      tabIndex={interactive ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        interactive
          ? (e) =>
              (e.key === 'Enter' || e.key === ' ') &&
              (e.preventDefault(), onClick?.())
          : undefined
      }
      whileTap={interactive ? { scale: 0.98 } : undefined}
      transition={{ duration: 0.35, ease: EASE }}
      style={{
        background: UI.card,
        borderRadius: 22,
        padding,
        cursor: interactive ? 'pointer' : 'default',
        ...style,
      }}
    >
      {children}
    </motion.div>
  );
}

/** Health-style card header: coloured symbol + category, time + chevron. */
export function CardHeader({
  icon,
  title,
  hue,
  meta,
  chevron = true,
}: {
  icon: React.ReactNode;
  title: string;
  hue: Hue;
  meta?: string;
  chevron?: boolean;
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
      }}
    >
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          color: TEXT[hue],
          fontFamily: FONT.text,
          fontSize: 15,
          fontWeight: 600,
          minWidth: 0,
        }}
      >
        <span style={{ display: 'flex', color: SYS[hue] }}>{icon}</span>
        <span
          style={{
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {title}
        </span>
      </span>
      {(meta || chevron) && (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 2,
            color: UI.label3,
            fontFamily: FONT.text,
            fontSize: 14,
            flexShrink: 0,
          }}
        >
          {meta}
          {chevron && <ChevronRight size={16} strokeWidth={2.2} />}
        </span>
      )}
    </div>
  );
}

/** Big rounded value with a small gray unit. */
export function Value({
  value,
  unit,
  size = 34,
  color,
}: {
  value: React.ReactNode;
  unit?: string;
  size?: number;
  color?: string;
}) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'baseline',
        gap: 3,
        whiteSpace: 'nowrap',
      }}
    >
      <span
        style={{
          fontFamily: FONT.rounded,
          fontSize: size,
          fontWeight: 700,
          letterSpacing: '-0.01em',
          lineHeight: 1,
          color: color ?? UI.label,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {value}
      </span>
      {unit && (
        <span
          style={{
            fontFamily: FONT.rounded,
            fontSize: Math.max(13, size * 0.45),
            fontWeight: 600,
            color: UI.label2,
          }}
        >
          {unit}
        </span>
      )}
    </span>
  );
}

export function Caption({
  children,
  color,
  size = 13,
}: {
  children: React.ReactNode;
  color?: string;
  size?: number;
}) {
  return (
    <span
      style={{
        fontFamily: FONT.text,
        fontSize: size,
        color: color ?? UI.label2,
        lineHeight: 1.35,
      }}
    >
      {children}
    </span>
  );
}

/* ── Inset grouped list ─────────────────────────────────────────────── */
export function Group({
  children,
  header,
  footer,
  role,
  label,
}: {
  children: React.ReactNode;
  header?: string;
  footer?: React.ReactNode;
  role?: string;
  label?: string;
}) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <div>
      {header && (
        <div
          style={{
            padding: '22px 16px 7px',
            fontFamily: FONT.text,
            fontSize: 13,
            color: UI.label2,
            textTransform: 'uppercase',
            letterSpacing: '0.02em',
          }}
        >
          {header}
        </div>
      )}
      <div
        role={role}
        aria-label={label ?? header}
        style={{ background: UI.card, borderRadius: 22, overflow: 'hidden' }}
      >
        {items.map((c, i) => (
          <div key={i} style={{ position: 'relative' }}>
            {i > 0 && (
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 16,
                  right: 0,
                  height: 1,
                  background: UI.sep,
                }}
              />
            )}
            {c}
          </div>
        ))}
      </div>
      {footer && (
        <div
          style={{
            padding: '7px 16px 0',
            fontFamily: FONT.text,
            fontSize: 13,
            color: UI.label2,
            lineHeight: 1.4,
          }}
        >
          {footer}
        </div>
      )}
    </div>
  );
}

export function Row({
  children,
  onClick,
  role,
  ariaChecked,
  ariaSelected,
  minHeight = 52,
  style,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  role?: string;
  ariaChecked?: boolean;
  ariaSelected?: boolean;
  minHeight?: number;
  style?: React.CSSProperties;
}) {
  const interactive = !!onClick;
  return (
    <div
      role={role}
      aria-checked={ariaChecked}
      aria-selected={ariaSelected}
      tabIndex={interactive ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        interactive
          ? (e) =>
              (e.key === 'Enter' || e.key === ' ') &&
              (e.preventDefault(), onClick?.())
          : undefined
      }
      className={
        interactive
          ? 'transition-colors duration-300 active:bg-[rgba(120,120,128,0.12)]'
          : undefined
      }
      style={{
        minHeight,
        padding: '10px 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        cursor: interactive ? 'pointer' : 'default',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** Rounded-square symbol tile, like Settings rows. */
export function Tile({
  hue,
  children,
  size = 30,
}: {
  hue: Hue;
  children: React.ReactNode;
  size?: number;
}) {
  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.27,
        background: SYS[hue],
        color: '#fff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      {children}
    </span>
  );
}

/* ── Controls ───────────────────────────────────────────────────────── */
export function Segmented<V extends string>({
  value,
  onChange,
  options,
  label,
  full,
}: {
  value: V;
  onChange: (v: V) => void;
  options: { id: V; label: React.ReactNode }[];
  label: string;
  full?: boolean;
}) {
  const id = React.useId();
  return (
    <div
      role="radiogroup"
      aria-label={label}
      style={{
        display: full ? 'grid' : 'inline-grid',
        gridTemplateColumns: `repeat(${options.length}, minmax(0,1fr))`,
        padding: 2,
        borderRadius: 999,
        background: UI.fill,
        flexShrink: 0,
      }}
    >
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.id)}
            style={{
              position: 'relative',
              minHeight: 32,
              minWidth: 52,
              padding: '0 14px',
              border: 'none',
              background: 'transparent',
              borderRadius: 999,
              fontFamily: FONT.text,
              fontSize: 14,
              fontWeight: on ? 600 : 500,
              color: UI.label,
            }}
          >
            {on && (
              <motion.span
                layoutId={`seg-${id}`}
                transition={{ duration: 0.45, ease: EASE }}
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 999,
                  background: '#fff',
                  boxShadow:
                    '0 3px 8px rgba(0,0,0,0.12), 0 1px 1px rgba(0,0,0,0.04)',
                }}
              />
            )}
            <span style={{ position: 'relative' }}>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Switch({
  on,
  onChange,
  label,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      style={{
        position: 'relative',
        width: 51,
        height: 31,
        borderRadius: 999,
        border: 'none',
        padding: 0,
        flexShrink: 0,
        background: on ? SYS.green : 'rgba(120,120,128,0.16)',
        transition: `background 300ms ${EASE_CSS}`,
      }}
    >
      <span
        style={{
          position: 'absolute',
          top: 2,
          left: 2,
          width: 27,
          height: 27,
          borderRadius: 999,
          background: '#fff',
          boxShadow: '0 3px 8px rgba(0,0,0,0.15), 0 3px 1px rgba(0,0,0,0.06)',
          transform: on ? 'translateX(20px)' : 'none',
          transition: `transform 300ms ${EASE_CSS}`,
        }}
      />
    </button>
  );
}

const press =
  'transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.97]';

/** iOS filled capsule button. */
export function Button({
  children,
  onClick,
  hue = 'teal',
  icon,
  variant = 'filled',
  small,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  hue?: Hue;
  icon?: React.ReactNode;
  variant?: 'filled' | 'tinted' | 'gray';
  small?: boolean;
}) {
  const bg =
    variant === 'filled'
      ? SYS[hue]
      : variant === 'tinted'
        ? rgba(SYS[hue], 0.15)
        : UI.fill;
  const fg =
    variant === 'filled' ? '#fff' : variant === 'tinted' ? TEXT[hue] : UI.label;
  return (
    <button
      type="button"
      onClick={onClick}
      className={press}
      style={{
        width: small ? 'auto' : '100%',
        minHeight: small ? 34 : 52,
        padding: small ? '0 14px' : '0 20px',
        borderRadius: 999,
        border: 'none',
        background: bg,
        color: fg,
        fontFamily: FONT.text,
        fontSize: small ? 15 : 17,
        fontWeight: 600,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        transition: `background 300ms ${EASE_CSS}`,
        flexShrink: 0,
        whiteSpace: 'nowrap',
      }}
    >
      {icon}
      {children}
    </button>
  );
}

export function IconButton({
  label,
  onClick,
  children,
  size = 40,
  glass,
}: {
  label: string;
  onClick?: () => void;
  children: React.ReactNode;
  size?: number;
  glass?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={press}
      style={{
        width: size,
        height: size,
        borderRadius: 999,
        flexShrink: 0,
        border: 'none',
        color: UI.label,
        background: glass ? 'rgba(255,255,255,0.72)' : UI.fill,
        boxShadow: glass
          ? '0 4px 14px rgba(0,0,0,0.08), inset 0 0 0 0.5px rgba(0,0,0,0.06)'
          : 'none',
        backdropFilter: glass ? 'blur(12px)' : undefined,
        WebkitBackdropFilter: glass ? 'blur(12px)' : undefined,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {children}
    </button>
  );
}

/* ── Mini charts ────────────────────────────────────────────────────── */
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
