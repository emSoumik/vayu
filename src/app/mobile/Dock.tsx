import { useRef, type KeyboardEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ChartLine, Heart, Map } from 'lucide-react';
import { FONT, SYS, TEXT, UI, rgba, useT } from './ui';
import { TAB_LABELS, panelId, tabId, type Tab } from './tabs';

const TABS: { id: Tab; hi: string; kn: string; Icon: typeof Heart }[] = [
  { id: 'summary', hi: 'सारांश', kn: 'ಸಾರಾಂಶ', Icon: Heart },
  { id: 'routes', hi: 'रास्ते', kn: 'ಮಾರ್ಗಗಳು', Icon: Map },
  { id: 'trends', hi: 'रुझान', kn: 'ಪ್ರವೃತ್ತಿ', Icon: ChartLine },
];

const SPRING = { type: 'spring', duration: 0.45, bounce: 0.12 } as const;

/** Floating glass tab bar. Arrow keys move between tabs; the pill glides on a spring and stays interruptible. */
export function Dock({
  active,
  onChange,
  onIntent,
}: {
  active: Tab;
  onChange: (t: Tab) => void;
  onIntent?: (t: Tab) => void;
}) {
  const reduced = !!useReducedMotion();
  const { t } = useT();
  const refs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});

  const onKeyDown = (e: KeyboardEvent, index: number) => {
    const last = TABS.length - 1;
    const target =
      e.key === 'ArrowRight'
        ? (index + 1) % TABS.length
        : e.key === 'ArrowLeft'
          ? (index - 1 + TABS.length) % TABS.length
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? last
              : null;
    if (target == null) return;
    e.preventDefault();
    const next = TABS[target].id;
    onChange(next);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label="Vāyu"
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${TABS.length}, 1fr)`,
        width: 'min(100%, 336px)',
        padding: 4,
        borderRadius: 999,
        background: 'rgba(255,255,255,0.74)',
        backdropFilter: 'blur(24px) saturate(1.8)',
        WebkitBackdropFilter: 'blur(24px) saturate(1.8)',
        boxShadow: `0 10px 30px rgba(20,18,58,0.14), inset 0 0 0 0.5px ${rgba(SYS.gold, 0.45)}, inset 0 1px 0 rgba(255,255,255,0.85)`,
      }}
    >
      {TABS.map((tab, i) => {
        const on = tab.id === active;
        return (
          <motion.button
            key={tab.id}
            ref={(el) => {
              refs.current[tab.id] = el;
            }}
            id={tabId(tab.id)}
            type="button"
            role="tab"
            aria-selected={on}
            aria-controls={panelId(tab.id)}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
            onPointerEnter={() => onIntent?.(tab.id)}
            onFocus={() => onIntent?.(tab.id)}
            onTouchStart={() => onIntent?.(tab.id)}
            whileTap={reduced ? undefined : { scale: 0.96 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="vy-focus"
            style={{
              position: 'relative',
              height: 56,
              border: 'none',
              background: 'transparent',
              borderRadius: 999,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 1,
              color: on ? TEXT.mint : UI.label2,
              cursor: 'pointer',
              touchAction: 'manipulation',
              transition: 'color 200ms ease-out',
            }}
          >
            {on && (
              <motion.span
                layoutId="tab-pill"
                transition={reduced ? { duration: 0 } : SPRING}
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 999,
                  background: rgba(SYS.mint, 0.13),
                  boxShadow: `inset 0 0 0 0.5px ${rgba(SYS.gold, 0.7)}`,
                }}
              />
            )}
            <tab.Icon
              size={22}
              strokeWidth={on ? 2.3 : 1.8}
              style={{ position: 'relative' }}
              fill={on && tab.id === 'summary' ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
            <span
              style={{
                position: 'relative',
                fontFamily: FONT.text,
                fontSize: 10.5,
                fontWeight: 600,
                lineHeight: 1.2,
                whiteSpace: 'nowrap',
              }}
            >
              {TAB_LABELS[tab.id]}
              <span
                aria-hidden="true"
                style={{ fontWeight: 500, opacity: 0.8 }}
              >
                {' '}
                · {t(tab.hi, tab.kn)}
              </span>
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}
