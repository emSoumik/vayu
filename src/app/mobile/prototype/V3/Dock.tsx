/** PROTOTYPE (throwaway): floating frosted pill tab bar. The active tab holds a fixed-width ink capsule sized to the widest tab label; inactive tabs are fixed 52px icon buttons, so total dock width never shifts on switch. */
import { useRef, type KeyboardEvent } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { Route, Sun, TrendingUp, User } from 'lucide-react';
import { useI18n, type StringKey } from '../../../i18n/useI18n';
import { Glass } from './Glass';
import { BODY_FAMILY, EASE_V3, PRESS, PRESS_T, SPRING_V3, V3 } from './theme';

export const TABS = ['today', 'routes', 'trends', 'you'] as const;
export type Tab = (typeof TABS)[number];

/** Dock geometry, shared with what floats above it or takes its place (toasts, the home theme preview bar). */
export const DOCK_H = 64;
export const dockBottom = (framed: boolean) => (framed ? '26px' : 'calc(env(safe-area-inset-bottom, 0px) + 10px)');

const ITEMS: { tab: Tab; key: StringKey; Icon: typeof Sun }[] = [
  { tab: 'today', key: 'tabToday', Icon: Sun },
  { tab: 'routes', key: 'tabRoutes', Icon: Route },
  { tab: 'trends', key: 'tabTrends', Icon: TrendingUp },
  { tab: 'you', key: 'tabYou', Icon: User },
];

const LABEL_STYLE = {
  gridArea: '1 / 1',
  fontSize: 14,
  fontWeight: 500,
  lineHeight: 1.2,
  whiteSpace: 'nowrap',
} as const;

/** `onIntent`: a finger (or mouse) is on its way to a tab, so the shell can start loading it before the tap lands. */
export function Dock({ tab, onTab, onIntent, framed }: { tab: Tab; onTab: (t: Tab) => void; onIntent?: (t: Tab) => void; framed: boolean }) {
  const { s } = useI18n();
  const reduce = !!useReducedMotion();
  const refs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = ITEMS.length - 1;
    const target =
      e.key === 'ArrowRight'
        ? (index + 1) % ITEMS.length
        : e.key === 'ArrowLeft'
          ? (index - 1 + ITEMS.length) % ITEMS.length
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? last
              : null;
    if (target == null) return;
    e.preventDefault();
    const next = ITEMS[target].tab;
    onIntent?.(next);
    onTab(next);
    refs.current[next]?.focus();
  };

  return (
    <nav
      aria-label={s('navMain')}
      style={{ position: 'absolute', left: 0, right: 0, bottom: dockBottom(framed), display: 'flex', justifyContent: 'center', zIndex: 40, pointerEvents: 'none' }}
    >
      <LayoutGroup id="v3-dock">
        <Glass radius={32} role="tablist" style={{ pointerEvents: 'auto', display: 'flex', alignItems: 'center', gap: 4, padding: 6, height: DOCK_H, boxSizing: 'border-box', background: 'rgba(255,255,255,0.78)', border: 'none', boxShadow: '0 10px 30px -10px rgba(30,60,120,0.32)' }}>
          {ITEMS.map(({ tab: t, key, Icon }, index) => {
            const on = t === tab;
            return (
              <motion.button
                key={t}
                ref={(el) => {
                  refs.current[t] = el;
                }}
                type="button"
                role="tab"
                aria-selected={on}
                aria-label={s(key)}
                tabIndex={on ? 0 : -1}
                className="v3-focus"
                onClick={() => onTab(t)}
                onKeyDown={(e) => onKeyDown(e, index)}
                onPointerDown={() => onIntent?.(t)}
                onPointerEnter={(e) => e.pointerType === 'mouse' && onIntent?.(t)}
                onFocus={() => onIntent?.(t)}
                whileTap={reduce ? undefined : { scale: PRESS }}
                transition={PRESS_T}
                style={{
                  position: 'relative', height: 52, width: on ? undefined : 52, minWidth: 52, padding: on ? '0 18px 0 14px' : 0, border: 'none', borderRadius: 26, background: 'transparent',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer', fontFamily: BODY_FAMILY,
                  color: on ? '#fff' : 'rgba(16,22,43,0.55)', transition: 'color 200ms cubic-bezier(0.23,1,0.32,1)', touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent',
                }}
              >
                {on && <motion.span layoutId="v3-dock-pill" transition={reduce ? { duration: 0 } : SPRING_V3} style={{ position: 'absolute', inset: 0, borderRadius: 26, background: V3.ink }} />}
                <motion.span layout="position" transition={reduce ? { duration: 0 } : SPRING_V3} style={{ position: 'relative', display: 'inline-flex', flexShrink: 0 }}>
                  <Icon size={22} strokeWidth={on ? 2 : 1.75} />
                </motion.span>
                {on && (
                  <span
                    aria-hidden="true"
                    data-dock-label-slot=""
                    style={{ position: 'relative', display: 'inline-grid', alignItems: 'center', justifyItems: 'center' }}
                  >
                    {ITEMS.map((item) => (
                      <span key={item.tab} style={{ ...LABEL_STYLE, visibility: 'hidden' }}>
                        {s(item.key)}
                      </span>
                    ))}
                    <motion.span
                      key={t}
                      initial={reduce ? false : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={reduce ? { duration: 0 } : { duration: 0.16, ease: EASE_V3 }}
                      style={LABEL_STYLE}
                    >
                      {s(key)}
                    </motion.span>
                  </span>
                )}
              </motion.button>
            );
          })}
        </Glass>
      </LayoutGroup>
    </nav>
  );
}
