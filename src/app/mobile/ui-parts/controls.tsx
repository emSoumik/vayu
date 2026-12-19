import React from 'react';
import { motion } from 'motion/react';
import { EASE, EASE_CSS, FONT, SYS, TEXT, UI, rgba, type Hue } from './tokens';

const press =
  'transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.97]';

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
