/** Floating iOS 26 Liquid Glass tab dock with 1:1 lens scrubbing, scroll-adaptive condensation, and keyboard auto-hide. */
import { useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent } from 'react';
import { motion, useMotionValue, useReducedMotion } from 'motion/react';
import { Route, Sun, TrendingUp, User } from 'lucide-react';
import { useI18n, type StringKey } from '../../i18n/useI18n';
import { useDockCondensed, useVirtualKeyboardOpen } from './dockScroll';
import { BODY_FAMILY, SPRING } from '../theme';

import { dockBottom, TABS, type Tab } from './dockConfig';

const ITEMS: { tab: Tab; key: StringKey; Icon: typeof Sun }[] = [
  { tab: 'today', key: 'tabToday', Icon: Sun },
  { tab: 'routes', key: 'tabRoutes', Icon: Route },
  { tab: 'trends', key: 'tabTrends', Icon: TrendingUp },
  { tab: 'you', key: 'tabYou', Icon: User },
];

const SCRUB_SLOP = 8;

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function indexAtClientX(rect: DOMRect, clientX: number): number {
  const cellW = rect.width / ITEMS.length;
  if (cellW <= 0) return 0;
  return clamp(Math.floor((clientX - rect.left) / cellW), 0, ITEMS.length - 1);
}

export function Dock({
  tab,
  onTab,
  onIntent,
  framed,
}: {
  tab: Tab;
  onTab: (t: Tab) => void;
  onIntent?: (t: Tab) => void;
  framed: boolean;
}) {
  const { s } = useI18n();
  const reduce = !!useReducedMotion();
  const condensed = useDockCondensed(tab !== 'routes' && !reduce);
  const keyboardOpen = useVirtualKeyboardOpen(!framed);
  const refs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: number; x0: number; active: boolean; rect: DOMRect; hover: number } | null>(null);
  const suppressClickRef = useRef(false);
  const lensX = useMotionValue(0);
  const [scrubIndex, setScrubIndex] = useState<number | null>(null);

  const activeIndex = Math.max(0, TABS.indexOf(tab));
  const scrubbing = scrubIndex !== null;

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

  const onTrackPointerDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (reduce || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const track = trackRef.current;
    if (!track) return;
    suppressClickRef.current = false;
    const rect = track.getBoundingClientRect();
    dragRef.current = {
      id: e.pointerId,
      x0: e.clientX,
      active: false,
      rect,
      hover: activeIndex,
    };
  };

  const onTrackPointerMove = (e: RPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x0;
    if (!d.active) {
      if (Math.abs(dx) < SCRUB_SLOP) return;
      d.active = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* capture is best effort */
      }
    }
    const cellW = d.rect.width / ITEMS.length;
    const maxOffset = Math.max(0, d.rect.width - cellW);
    const localX = clamp(e.clientX - d.rect.left - cellW / 2, 0, maxOffset);
    lensX.set(localX);
    const idx = indexAtClientX(d.rect, e.clientX);
    if (idx !== d.hover) {
      d.hover = idx;
      setScrubIndex(idx);
      onIntent?.(ITEMS[idx].tab);
    } else if (scrubIndex === null) {
      setScrubIndex(idx);
    }
  };

  const endTrackDrag = (e: RPointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    dragRef.current = null;
    if (!d.active) return;
    suppressClickRef.current = true;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* release is best effort */
    }
    setScrubIndex(null);
    if (!cancelled) {
      const target = ITEMS[d.hover]?.tab;
      if (target && target !== tab) onTab(target);
    }
  };

  const hidden = !framed && keyboardOpen;

  return (
    <nav
      aria-label={s('navMain')}
      className="app-dock"
      data-framed={framed ? 'true' : 'false'}
      data-condensed={condensed ? 'true' : 'false'}
      hidden={hidden || undefined}
      {...(hidden ? { inert: '' as unknown as boolean } : {})}
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: dockBottom(framed),
        display: 'flex',
        justifyContent: 'center',
        paddingLeft: 'var(--vw-safe-left, 0px)',
        paddingRight: 'var(--vw-safe-right, 0px)',
        zIndex: 40,
        pointerEvents: 'none',
        opacity: hidden ? 0 : 1,
        fontFamily: BODY_FAMILY,
      }}
    >
      <div className="app-dock-shell" style={{ pointerEvents: 'auto' }}>
        <div
          ref={trackRef}
          role="tablist"
          className="app-dock-track"
          onPointerDown={onTrackPointerDown}
          onPointerMove={onTrackPointerMove}
          onPointerUp={(e) => endTrackDrag(e, false)}
          onPointerCancel={(e) => endTrackDrag(e, true)}
          onLostPointerCapture={(e) => endTrackDrag(e, true)}
          onClickCapture={(e) => {
            if (!suppressClickRef.current) return;
            suppressClickRef.current = false;
            e.stopPropagation();
            e.preventDefault();
          }}
        >
          <motion.span
            aria-hidden="true"
            className="app-dock-lens"
            data-scrubbing={scrubbing ? 'true' : 'false'}
            initial={false}
            animate={scrubbing ? undefined : { x: `${activeIndex * 100}%` }}
            transition={reduce ? { duration: 0 } : SPRING}
            style={scrubbing ? { x: lensX } : undefined}
          />
          {ITEMS.map(({ tab: t, key, Icon }, index) => {
            const on = t === tab;
            const hovered = scrubbing && scrubIndex === index;
            return (
              <button
                key={t}
                ref={(el) => {
                  refs.current[t] = el;
                }}
                type="button"
                role="tab"
                aria-selected={on}
                aria-label={s(key)}
                tabIndex={on ? 0 : -1}
                data-hover={hovered ? 'true' : undefined}
                className="app-dock-item"
                onClick={() => onTab(t)}
                onKeyDown={(e) => onKeyDown(e, index)}
                onPointerDown={() => onIntent?.(t)}
                onPointerEnter={(e) => e.pointerType === 'mouse' && onIntent?.(t)}
                onFocus={() => onIntent?.(t)}
              >
                <span className="app-dock-icon">
                  <Icon size={21} strokeWidth={on || hovered ? 2.1 : 1.7} aria-hidden="true" />
                </span>
                <span aria-hidden="true" className="app-dock-label">
                  {s(key)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
