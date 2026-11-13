import React from 'react';
import { motion } from 'motion/react';
import {
  Bell,
  Flower2,
  HeartPulse,
  Moon,
  Navigation2,
  Route,
  Sun,
  Wind,
} from 'lucide-react';
import { Phool } from './motifs';
import { EASE, EASE_CSS, HINDI_DISPLAY, PIGMENTS, SANS, SERIF } from './tokens';
import type { DeviceShape } from './context';
import type { ThemeName } from './tokens';

export const SCREENS = [
  { id: 'vitals', en: 'Vitals', hi: 'स्वास्थ्य', Icon: HeartPulse },
  { id: 'air', en: 'Air', hi: 'हवा', Icon: Wind },
  { id: 'routes', en: 'Routes', hi: 'रास्ते', Icon: Route },
  { id: 'breathe', en: 'Breathe', hi: 'प्राणायाम', Icon: Flower2 },
  { id: 'navigate', en: 'Navigate', hi: 'यात्रा', Icon: Navigation2 },
] as const;

const INK = '#14123A';
const HAIR = 'rgba(47,63,191,0.22)';
const GLASS = 'rgba(255,255,255,0.72)';

export function Brand() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
      <Phool size={22} color={PIGMENTS.neel} heart="#F6F3FA" />
      <span style={{ display: 'flex', alignItems: 'baseline', gap: 7 }}>
        <span
          style={{
            fontFamily: SERIF,
            fontSize: 25,
            lineHeight: 1,
            color: INK,
            letterSpacing: '-0.01em',
          }}
        >
          Vayu
        </span>
        <span
          style={{
            fontFamily: HINDI_DISPLAY,
            fontSize: 17,
            lineHeight: 1,
            color: 'rgba(20,18,58,0.6)',
          }}
        >
          वायु
        </span>
      </span>
    </div>
  );
}

const pillBase: React.CSSProperties = {
  background: GLASS,
  border: `1px solid ${HAIR}`,
  boxShadow:
    '0 8px 24px -12px rgba(40,50,120,0.25), inset 0 1px 0 rgba(255,255,255,0.9)',
  backdropFilter: 'blur(18px)',
  WebkitBackdropFilter: 'blur(18px)',
};

export function DeviceSwitch({
  device,
  onChange,
}: {
  device: DeviceShape;
  onChange: (d: DeviceShape) => void;
}) {
  const opts: { id: DeviceShape; label: string }[] = [
    { id: 'square', label: 'Apple Watch' },
    { id: 'round', label: 'Galaxy Watch' },
  ];
  return (
    <div
      role="radiogroup"
      aria-label="Watch type"
      style={{ ...pillBase, display: 'flex', padding: 3, borderRadius: 999 }}
    >
      {opts.map((o) => {
        const on = device === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.id)}
            style={{
              position: 'relative',
              height: 38,
              padding: '0 14px',
              border: 'none',
              background: 'transparent',
              borderRadius: 999,
              fontFamily: SANS,
              fontSize: 12,
              fontWeight: 500,
              color: on ? '#F6F3FA' : 'rgba(20,18,58,0.7)',
              transition: `color 400ms ${EASE_CSS}`,
            }}
          >
            {on && (
              <motion.span
                layoutId="vw-device-pill"
                transition={{ duration: 0.5, ease: EASE }}
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 999,
                  background: INK,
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

function RoundBtn({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-90 hover:scale-105"
      style={{
        ...pillBase,
        width: 44,
        height: 44,
        borderRadius: 999,
        color: INK,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {children}
    </button>
  );
}

export function ThemeToggle({
  theme,
  onToggle,
}: {
  theme: ThemeName;
  onToggle: () => void;
}) {
  return (
    <RoundBtn
      label={
        theme === 'day'
          ? 'Switch to night face (Raat)'
          : 'Switch to day face (Din)'
      }
      onClick={onToggle}
    >
      {theme === 'day' ? (
        <Moon size={18} strokeWidth={1.3} />
      ) : (
        <Sun size={18} strokeWidth={1.3} />
      )}
    </RoundBtn>
  );
}

export function BellButton({ onClick }: { onClick: () => void }) {
  return (
    <RoundBtn label="Preview a sample alert" onClick={onClick}>
      <Bell size={18} strokeWidth={1.3} />
    </RoundBtn>
  );
}

export function Dock({
  active,
  onChange,
}: {
  active: number;
  onChange: (i: number) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Watch screens"
      style={{
        ...pillBase,
        display: 'flex',
        gap: 2,
        padding: 4,
        borderRadius: 999,
      }}
    >
      {SCREENS.map((s, i) => {
        const on = i === active;
        const Icon = s.Icon;
        return (
          <motion.button
            key={s.id}
            layout
            type="button"
            role="tab"
            id={`vw-tab-${s.id}`}
            aria-selected={on}
            aria-controls="vw-panel"
            aria-label={`${s.en} · ${s.hi}`}
            onClick={() => onChange(i)}
            transition={{ duration: 0.55, ease: EASE }}
            style={{
              position: 'relative',
              height: 46,
              minWidth: 46,
              padding: on ? '0 16px 0 14px' : '0 13px',
              border: 'none',
              background: 'transparent',
              borderRadius: 999,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              color: on ? '#F6F3FA' : 'rgba(20,18,58,0.66)',
              cursor: 'pointer',
            }}
          >
            {on && (
              <motion.span
                layoutId="vw-dock-pill"
                transition={{ duration: 0.55, ease: EASE }}
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 999,
                  background: INK,
                }}
              />
            )}
            <span style={{ position: 'relative', display: 'flex' }}>
              <Icon size={19} strokeWidth={1.25} />
            </span>
            {on && (
              <motion.span
                layout="position"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.4, delay: 0.1, ease: EASE }}
                style={{
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  lineHeight: 1.15,
                  whiteSpace: 'nowrap',
                }}
              >
                <span
                  style={{ fontFamily: SANS, fontSize: 12, fontWeight: 500 }}
                >
                  {s.en}
                </span>
                <span
                  style={{ fontFamily: SANS, fontSize: 10.5, opacity: 0.7 }}
                >
                  {s.hi}
                </span>
              </motion.span>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}
