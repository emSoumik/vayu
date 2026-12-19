import React from 'react';
import { motion } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import { EASE, FONT, KOLAM_BG, SYS, TEXT, UI, rgba, type Hue } from './tokens';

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
