import React from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { useWatch } from './context';
import { Phool } from './motifs';
import {
  EASE,
  EASE_CSS,
  MONO,
  PigmentName,
  SANS,
  SAFE,
  SERIF,
  pig,
  rgba,
} from './tokens';

const SOFT_EDGE =
  'linear-gradient(to bottom, transparent 0, #000 40px, #000 calc(100% - 40px), transparent 100%)';

/** Every screen scrolls inside the safe zone. Enforced once, here. */
export function WatchScroll({
  children,
  gap = 12,
}: {
  children: React.ReactNode;
  gap?: number;
}) {
  return (
    <div
      className="absolute inset-0 overflow-y-auto overflow-x-hidden"
      style={{
        padding: `${SAFE.y}px ${SAFE.x}px`,
        WebkitMaskImage: SOFT_EDGE,
        maskImage: SOFT_EDGE,
        touchAction: 'pan-y',
        overscrollBehavior: 'contain',
      }}
    >
      <div
        style={{ display: 'flex', flexDirection: 'column', gap, width: '100%' }}
      >
        {children}
      </div>
    </div>
  );
}

export function ScreenTitle({
  hindi,
  title,
  center,
}: {
  hindi: string;
  title: string;
  center?: boolean;
}) {
  const { t, round, theme } = useWatch();
  const centered = center || round;
  const neel = pig('neel', theme);
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: centered ? 'center' : 'flex-start',
        textAlign: centered ? 'center' : 'left',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          color: t.fg2,
          fontFamily: SANS,
          fontSize: 11.5,
          fontWeight: 500,
          letterSpacing: '0.02em',
        }}
      >
        <Phool size={10} color={neel.solid} />
        <span>{hindi}</span>
      </div>
      <h1
        style={{
          margin: '2px 0 0',
          fontFamily: SERIF,
          fontWeight: 400,
          fontSize: 32,
          lineHeight: 1.02,
          letterSpacing: '-0.012em',
          color: t.fg,
        }}
      >
        {title}
      </h1>
    </div>
  );
}

export function SectionLabel({ en, hi }: { en: string; hi: string }) {
  const { t, round } = useWatch();
  return (
    <div
      style={{
        fontFamily: SANS,
        fontSize: 11,
        fontWeight: 500,
        color: t.fg2,
        textAlign: round ? 'center' : 'left',
        padding: '4px 2px 0',
      }}
    >
      {en} <span style={{ color: t.fg3 }}>·</span>{' '}
      <span style={{ color: t.fg3 }}>{hi}</span>
    </div>
  );
}

/** English first, Hindi caption under it. An optional tag (for example Sample) sits beside the caption. */
export function Bi({
  en,
  hi,
  size = 13,
  tag,
}: {
  en: React.ReactNode;
  hi?: string;
  size?: number;
  tag?: React.ReactNode;
}) {
  const { t } = useWatch();
  return (
    <span
      style={{
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
        textAlign: 'left',
      }}
    >
      <span
        style={{
          fontFamily: SANS,
          fontSize: size,
          fontWeight: 500,
          color: t.fg,
          lineHeight: 1.2,
        }}
      >
        {en}
      </span>
      {(hi || tag) && (
        <span
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            fontFamily: SANS,
            fontSize: 10.5,
            color: t.fg3,
            lineHeight: 1.35,
          }}
        >
          {hi}
          {tag}
        </span>
      )}
    </span>
  );
}

/** Marks a value that has no real source in Vāyu: simulated, never measured. */
export function SampleTag({ size = 9 }: { size?: number }) {
  const { t } = useWatch();
  return (
    <span
      title="Sample value. Vāyu has no sensor for this."
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        height: size + 7,
        padding: '0 5px',
        borderRadius: 999,
        border: `1px dashed ${t.fg3}`,
        fontFamily: MONO,
        fontSize: size,
        letterSpacing: '0.04em',
        textTransform: 'uppercase',
        color: t.fg2,
        whiteSpace: 'nowrap',
        flexShrink: 0,
      }}
    >
      Sample
    </span>
  );
}

/** Large serif number with a mono unit. */
export function Reading({
  value,
  unit,
  size = 22,
  color,
}: {
  value: React.ReactNode;
  unit?: string;
  size?: number;
  color?: string;
}) {
  const { t } = useWatch();
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'baseline',
        gap: 3,
        color: color ?? t.fg,
        whiteSpace: 'nowrap',
      }}
    >
      <span
        style={{
          fontFamily: SERIF,
          fontSize: size,
          lineHeight: 1,
          fontVariantNumeric: 'tabular-nums',
          letterSpacing: '-0.01em',
        }}
      >
        {value}
      </span>
      {unit && (
        <span
          style={{
            fontFamily: MONO,
            fontSize: 10,
            color: t.fg3,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {unit}
        </span>
      )}
    </span>
  );
}

/** A plate sitting in a thin tray. */
export function Bezel({
  pigment,
  children,
  padding = 14,
  align = 'stretch',
}: {
  pigment?: PigmentName;
  children: React.ReactNode;
  padding?: number;
  align?: 'stretch' | 'center';
}) {
  const { t, theme } = useWatch();
  const p = pigment ? pig(pigment, theme) : null;
  return (
    <div
      style={{
        padding: 3,
        borderRadius: 22,
        background: t.tray,
        border: `1px solid ${t.line}`,
      }}
    >
      <div
        style={{
          borderRadius: 19,
          padding,
          background: p ? p.tint : t.surface,
          border: `1px solid ${p ? rgba(p.solid, 0.26) : t.lineIndigo}`,
          boxShadow: `inset 0 1px 0 ${t.highlight}`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: align === 'center' ? 'center' : 'stretch',
          textAlign: align === 'center' ? 'center' : 'left',
          transition: `background 600ms ${EASE_CSS}`,
        }}
      >
        {children}
      </div>
    </div>
  );
}

export function Card({
  children,
  pigment,
  selected,
  onClick,
  role,
  ariaChecked,
  label,
}: {
  children: React.ReactNode;
  pigment?: PigmentName;
  selected?: boolean;
  onClick?: () => void;
  role?: string;
  ariaChecked?: boolean;
  label?: string;
}) {
  const { t, theme } = useWatch();
  const p = pigment ? pig(pigment, theme) : null;
  const neel = pig('neel', theme);
  const interactive = !!onClick;
  return (
    <motion.div
      role={role}
      aria-checked={ariaChecked}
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
      transition={{ duration: 0.4, ease: EASE }}
      style={{
        borderRadius: 18,
        padding: 12,
        cursor: interactive ? 'pointer' : 'default',
        background: p ? p.tint : t.surface,
        border: `1px solid ${selected ? neel.solid : p ? rgba(p.solid, 0.3) : t.line}`,
        boxShadow: selected
          ? `0 0 0 3px ${rgba(neel.solid, 0.16)}`
          : `inset 0 1px 0 ${t.highlight}`,
        transition: `border-color 500ms ${EASE_CSS}, box-shadow 500ms ${EASE_CSS}, background 600ms ${EASE_CSS}`,
      }}
    >
      {children}
    </motion.div>
  );
}

/** Grouped list with hairline separators. */
export function Group({
  children,
  role,
  label,
}: {
  children: React.ReactNode;
  role?: string;
  label?: string;
}) {
  const { t } = useWatch();
  const items = React.Children.toArray(children);
  return (
    <div
      role={role}
      aria-label={label}
      style={{
        borderRadius: 18,
        background: t.surface,
        border: `1px solid ${t.line}`,
        boxShadow: `inset 0 1px 0 ${t.highlight}`,
        overflow: 'hidden',
        transition: `background 600ms ${EASE_CSS}`,
      }}
    >
      {items.map((c, i) => (
        <div
          key={i}
          style={{ borderTop: i === 0 ? 'none' : `1px solid ${t.line}` }}
        >
          {c}
        </div>
      ))}
    </div>
  );
}

export function Row({
  children,
  onClick,
  role,
  ariaChecked,
  ariaSelected,
  gap = 8,
  minHeight = 46,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  role?: string;
  ariaChecked?: boolean;
  ariaSelected?: boolean;
  gap?: number;
  minHeight?: number;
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
      style={{
        minHeight,
        padding: '6px 12px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap,
        cursor: interactive ? 'pointer' : 'default',
      }}
    >
      {children}
    </div>
  );
}

export function Chip({
  pigment = 'neel',
  children,
  dot,
  pulse,
}: {
  pigment?: PigmentName;
  children: React.ReactNode;
  dot?: boolean;
  pulse?: boolean;
}) {
  const { theme } = useWatch();
  const p = pig(pigment, theme);
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        height: 24,
        padding: '0 10px',
        borderRadius: 999,
        background: p.tint,
        color: p.ink,
        border: `1px solid ${rgba(p.solid, 0.3)}`,
        fontFamily: SANS,
        fontSize: 10.5,
        fontWeight: 500,
        whiteSpace: 'nowrap',
      }}
    >
      {dot && (
        <span
          style={{
            position: 'relative',
            width: 6,
            height: 6,
            display: 'inline-block',
          }}
        >
          <span
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: 999,
              background: p.solid,
            }}
          />
          {pulse && (
            <span
              className="vw-pulse"
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: 999,
                background: p.solid,
              }}
            />
          )}
        </span>
      )}
      {children}
    </span>
  );
}

const pressable = `transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.97]`;

/** Black pill with a nested circular icon. Inverts on the night face. */
export function PrimaryButton({
  children,
  onClick,
  icon,
  disabled,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  icon?: React.ReactNode;
  disabled?: boolean;
}) {
  const { t } = useWatch();
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`group ${pressable}`}
      style={{
        width: '100%',
        minHeight: 46,
        padding: '0 6px 0 18px',
        borderRadius: 999,
        border: 'none',
        background: t.btnBg,
        color: t.btnFg,
        fontFamily: SANS,
        fontSize: 13,
        fontWeight: 500,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        opacity: disabled ? 0.5 : 1,
        transition: `background 600ms ${EASE_CSS}, color 600ms ${EASE_CSS}`,
      }}
    >
      <span>{children}</span>
      <span
        className="group-hover:translate-x-[2px] group-hover:-translate-y-px group-active:scale-90"
        style={{
          width: 34,
          height: 34,
          borderRadius: 999,
          background: t.btnIcon,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: `transform 500ms ${EASE_CSS}`,
        }}
      >
        {icon ?? <ArrowUpRight size={16} strokeWidth={1.4} />}
      </span>
    </button>
  );
}

/** Outlined pill, optionally tinted by pigment. */
export function SecondaryButton({
  children,
  onClick,
  pigment,
  icon,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  pigment?: PigmentName;
  icon?: React.ReactNode;
}) {
  const { t, theme } = useWatch();
  const p = pigment ? pig(pigment, theme) : null;
  return (
    <button
      type="button"
      onClick={onClick}
      className={pressable}
      style={{
        width: '100%',
        minHeight: 46,
        padding: '0 18px',
        borderRadius: 999,
        background: p ? p.tint : 'transparent',
        color: p ? p.ink : t.fg,
        border: `1px solid ${p ? rgba(p.solid, 0.45) : t.lineIndigo}`,
        fontFamily: SANS,
        fontSize: 13,
        fontWeight: 500,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        transition: `background 600ms ${EASE_CSS}, color 600ms ${EASE_CSS}, border-color 600ms ${EASE_CSS}`,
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
  size = 44,
}: {
  label: string;
  onClick?: () => void;
  children: React.ReactNode;
  size?: number;
}) {
  const { t } = useWatch();
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={pressable}
      style={{
        width: size,
        height: size,
        borderRadius: 999,
        background: t.surface,
        border: `1px solid ${t.lineIndigo}`,
        color: t.fg,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {children}
    </button>
  );
}

/** Fill bar. Uses scaleX, never width. */
export function Bar({
  ratio,
  color,
  track,
  height = 5,
}: {
  ratio: number;
  color: string;
  track: string;
  height?: number;
}) {
  const { reduced } = useWatch();
  return (
    <div
      style={{
        height,
        borderRadius: 999,
        background: track,
        overflow: 'hidden',
      }}
    >
      <motion.div
        initial={reduced ? false : { scaleX: 0 }}
        animate={{ scaleX: Math.max(0.02, Math.min(1, ratio)) }}
        transition={{ duration: reduced ? 0 : 0.9, ease: EASE }}
        style={{
          height: '100%',
          width: '100%',
          background: color,
          borderRadius: 999,
          transformOrigin: 'left center',
        }}
      />
    </div>
  );
}
