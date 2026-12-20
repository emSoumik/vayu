/**
 * The dock: a hugging pill of Liquid Glass with one ink capsule. The capsule holds the current tab's icon and name; the other tabs are quiet icons.
 * Tap a tab and the capsule glides to it; press and slide along the dock and it follows the finger tab by tab, committing on release.
 * Scrolling down minimises it (the pill steps back to a smaller scale); scrolling up restores it.
 * At night on an iPhone set to dark, the glass becomes a piece of Vayu's own night sky: the band's night zenith, with its horizon glow as the capsule.
 * Layout never moves: the shell, track, slots and capsule have fixed sizes from one geometry (dockConfig); a switch, press, minimise, theme or AQI
 * change only animates transform and opacity. Glides are hardware-accelerated transform strings on springs, so a tap mid-glide retargets from where
 * the capsule is, with its velocity.
 */
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as RPointerEvent } from 'react';
import { motion, useReducedMotion, type Transition } from 'motion/react';
import { Route, Sun, TrendingUp, User } from 'lucide-react';
import { useI18n, type StringKey } from '../../i18n/useI18n';
import { useDockCondensed, useVirtualKeyboardOpen } from './dockScroll';
import { dockNight } from './skyPalette';
import { BODY_FAMILY } from '../theme';
import { DOCK_ICON, DOCK_MINIMISED, DOCK_LABEL_GAP as LABEL_GAP, DOCK_PAD, TABS, dockBottom, dockGeom, dockHeight, scrubIndex, slotX, trackW, type Tab } from './dockConfig';

const ITEMS: { tab: Tab; key: StringKey; Icon: typeof Sun }[] = [
  { tab: 'today', key: 'tabToday', Icon: Sun },
  { tab: 'routes', key: 'tabRoutes', Icon: Route },
  { tab: 'trends', key: 'tabTrends', Icon: TrendingUp },
  { tab: 'you', key: 'tabYou', Icon: User },
];

/** Movement (px) before a press becomes a slide along the dock. */
const SCRUB_SLOP = 8;
/** The capsule's glide: a critically damped spring, ~340ms, no overshoot. Springs retarget with velocity when a second tap lands mid-glide. */
const GLIDE: Transition = { type: 'spring', visualDuration: 0.34, bounce: 0 };
/** Minimise and restore. */
const SHAPE: Transition = { type: 'spring', visualDuration: 0.38, bounce: 0 };
const INSTANT: Transition = { duration: 0 };
const tx = (x: number) => `translateX(${x}px)`;

/** Dev only: ?night=1 shows the night dock in any browser (it is otherwise iOS dark mode in Safari only). */
const FORCE_NIGHT = import.meta.env.DEV && typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('night') === '1';

/** Width of every tab name in the current language, measured from hidden copies so any script fits. */
function useLabelWidths(labels: string[]) {
  const ref = useRef<HTMLSpanElement>(null);
  const key = labels.join('|');
  const [ws, setWs] = useState(() => labels.map((l) => l.length * 8));
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      const next = Array.from(el.children).map((c, i) => Math.ceil((c as HTMLElement).getBoundingClientRect().width + 1) || labels[i].length * 8);
      setWs((cur) => (cur.length === next.length && cur.every((v, i) => v === next[i]) ? cur : next));
    };
    read();
    // Web fonts land after first paint: a resize of any copy re-measures.
    const ro = new ResizeObserver(read);
    Array.from(el.children).forEach((c) => ro.observe(c));
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return { ref, ws, widest: Math.max(...ws) };
}

/** Width of the dock's container (the shell), kept current on rotation. */
function useWidth() {
  const ref = useRef<HTMLElement>(null);
  const [w, setW] = useState(393);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => el.clientWidth > 0 && setW(el.clientWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, w };
}

export function Dock({
  tab,
  onTab,
  onIntent,
  framed,
  aqi = null,
}: {
  tab: Tab;
  onTab: (t: Tab) => void;
  onIntent?: (t: Tab) => void;
  framed: boolean;
  aqi?: number | null;
}) {
  const { s } = useI18n();
  const reduce = !!useReducedMotion();
  const condensed = useDockCondensed(tab !== 'routes' && !reduce);
  const keyboardOpen = useVirtualKeyboardOpen(!framed);
  const refs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ id: number; x0: number; active: boolean; left: number; index: number } | null>(null);
  const suppressClickRef = useRef(false);
  const [scrub, setScrub] = useState<number | null>(null);
  /** The tab under a finger that is down but not sliding: its icon and name (and the capsule, if it is the current tab) press in. */
  const [pressIdx, setPressIdx] = useState<number | null>(null);

  const labels = ITEMS.map((it) => s(it.key));
  const widest = useLabelWidths(labels);
  const box = useWidth();

  const active = Math.max(0, TABS.indexOf(tab));
  const shown = scrub ?? active;
  const h = dockHeight(box.w);
  // Room for the track: the screen minus page margins on both sides and the shell's own padding.
  const pageX = Math.min(24, Math.max(16, box.w * 0.05));
  const g = dockGeom(h, widest.widest, box.w - pageX * 2 - DOCK_PAD * 2, false);
  const tw = trackW(g);
  // A new geometry (language, font load, rotation) resizes the shell and capsule in one frame, so the slots must land in that same frame
  // rather than glide into a dock that has already changed size.
  const geomKey = `${g.s}|${g.cap}`;
  const geomRef = useRef(geomKey);
  const regeom = geomRef.current !== geomKey;
  useLayoutEffect(() => {
    geomRef.current = geomKey;
  }, [geomKey]);
  const { night, glow } = useMemo(() => dockNight(aqi), [aqi]);

  const select = (next: Tab) => {
    if (next !== tab) onTab(next);
  };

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

  const onPointerDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const track = trackRef.current;
    if (!track) return;
    suppressClickRef.current = false;
    const left = track.getBoundingClientRect().left;
    setPressIdx(scrubIndex(e.clientX - left, active, g));
    dragRef.current = { id: e.pointerId, x0: e.clientX, active: false, left, index: active };
  };

  const onPointerMove = (e: RPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId || reduce) return;
    if (!d.active) {
      if (Math.abs(e.clientX - d.x0) < SCRUB_SLOP) return;
      d.active = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* capture is best effort */
      }
      setScrub(d.index);
      setPressIdx(null);
    }
    const next = scrubIndex(e.clientX - d.left, d.index, g);
    if (next !== d.index) {
      d.index = next;
      setScrub(next);
      onIntent?.(ITEMS[next].tab);
      // A detent under the finger, where the platform allows it (Android). iOS Safari has no web haptics.
      navigator.vibrate?.(6);
    }
  };

  const endPointer = (e: RPointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    dragRef.current = null;
    setPressIdx(null);
    if (!d.active) return;
    suppressClickRef.current = true;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* release is best effort */
    }
    setScrub(null);
    if (!cancelled) select(ITEMS[d.index].tab);
  };

  /** Left edge of tab i's icon-and-name group inside the capsule: the group is centred, but the icon never sits closer to the edge than it does in a disc. */
  const faceX = (i: number) => {
    const group = DOCK_ICON + (g.label > 0 ? LABEL_GAP + Math.min(widest.ws[i] ?? 0, g.label) : 0);
    return Math.max((g.s - DOCK_ICON) / 2, (g.cap - group) / 2);
  };

  const hidden = !framed && keyboardOpen;
  const motionOf = (t: Transition) => (reduce || regeom ? INSTANT : t);

  return (
    <nav
      ref={box.ref}
      aria-label={s('navMain')}
      className="app-dock"
      data-framed={framed ? 'true' : 'false'}
      data-condensed={condensed ? 'true' : 'false'}
      data-night={FORCE_NIGHT ? 'force' : undefined}
      hidden={hidden || undefined}
      {...(hidden ? { inert: '' as unknown as boolean } : {})}
      style={
        {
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
          '--dock-night': night,
          '--dock-glow': glow,
          '--dock-r': `${h / 2}px`,
          '--dock-cap-r': `${h / 2 - DOCK_PAD}px`,
        } as CSSProperties
      }
    >
      {/* Hidden copies of every tab name: the capsule is sized to the widest, so switching tabs never resizes the dock. */}
      <span ref={widest.ref} aria-hidden="true" className="app-dock-measure">
        {labels.map((l, i) => (
          <span key={i}>{l}</span>
        ))}
      </span>
      <motion.div
        className="app-dock-shell"
        initial={false}
        animate={{ transform: `scale(${condensed ? DOCK_MINIMISED : 1})` }}
        transition={motionOf(SHAPE)}
        style={{ width: tw + DOCK_PAD * 2, height: h, pointerEvents: 'auto' }}
      >
        <div
          ref={trackRef}
          role="tablist"
          className="app-dock-track"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(e) => endPointer(e, false)}
          onPointerCancel={(e) => endPointer(e, true)}
          // Only the track's own capture: a child's implicit touch capture is released (and bubbles here) the moment the track takes over.
          onLostPointerCapture={(e) => e.target === e.currentTarget && endPointer(e, true)}
          onClickCapture={(e) => {
            if (!suppressClickRef.current) return;
            suppressClickRef.current = false;
            e.stopPropagation();
            e.preventDefault();
          }}
          style={{ width: tw, height: g.s }}
        >
          <motion.span
            aria-hidden="true"
            className="app-dock-glide"
            initial={false}
            animate={{ transform: tx(slotX(shown, shown, g)) }}
            transition={motionOf(GLIDE)}
            style={{ width: g.cap, height: g.s }}
          >
            {/* Keyed under reduced motion: the capsule appears in place with a short fade instead of gliding. */}
            <span
              key={reduce ? shown : 'glide'}
              className="app-dock-capsule"
              data-lifted={scrub !== null ? 'true' : 'false'}
              data-pressed={pressIdx === shown && scrub === null ? 'true' : 'false'}
            >
              {/* The capsule carries the current tab's icon and name; on a switch it crossfades to the next one while it glides, so light ink
                  only ever appears on the capsule. */}
              {ITEMS.map(({ tab: t, Icon }, i) => (
                <span key={t} className="app-dock-face" data-on={i === shown ? 'true' : 'false'} style={{ transform: `translateX(${faceX(i)}px)` }}>
                  <Icon size={DOCK_ICON} strokeWidth={2} aria-hidden="true" />
                  {g.label > 0 && (
                    <span className="app-dock-label" style={{ maxWidth: g.label }}>
                      {labels[i]}
                    </span>
                  )}
                </span>
              ))}
            </span>
          </motion.span>
          {ITEMS.map(({ tab: t, Icon }, i) => {
            const on = t === tab;
            const lit = i === shown;
            return (
              <motion.button
                key={t}
                ref={(el) => {
                  refs.current[t] = el;
                }}
                type="button"
                role="tab"
                aria-selected={on}
                aria-label={labels[i]}
                tabIndex={on ? 0 : -1}
                data-lit={lit ? 'true' : 'false'}
                data-pressed={pressIdx === i ? 'true' : 'false'}
                className="app-dock-item"
                initial={false}
                animate={{ transform: tx(slotX(i, shown, g)) }}
                transition={motionOf(GLIDE)}
                style={{ width: g.s, height: g.s }}
                onClick={() => select(t)}
                onKeyDown={(e) => onKeyDown(e, i)}
                onPointerDown={() => onIntent?.(t)}
                onPointerEnter={(e) => e.pointerType === 'mouse' && onIntent?.(t)}
                onFocus={() => onIntent?.(t)}
              >
                <span className="app-dock-icon">
                  <Icon size={DOCK_ICON} strokeWidth={1.75} aria-hidden="true" />
                </span>
              </motion.button>
            );
          })}
        </div>
      </motion.div>
    </nav>
  );
}

