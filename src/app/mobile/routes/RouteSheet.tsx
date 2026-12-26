/** A real bottom sheet with three detents (peek, half, full). Tracks the pointer 1:1 from where it was grabbed, projects the release velocity (Apple's project()) to pick a detent, settles on a critically damped spring (a little bounce only after a flick), rubber-bands past the ends, and lets the content scroll only at full. Interruptible: a touch mid-flight catches it. */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
  type PointerEvent as RPointerEvent,
  type ReactNode,
} from 'react';
import {
  animate,
  motion,
  useReducedMotion,
  type AnimationPlaybackControls,
  type MotionValue,
} from 'motion/react';
import { COLORS } from '../theme';
import { elementScale } from '../measure';
import {
  FLICK,
  cycleDetent,
  pickDetent,
  rubber,
  stepDetent,
  velocityOf,
  type Detent,
  type Sample,
} from './sheetMath';

const SLOP = 4;
/** Critically damped (damping = 2 * sqrt(stiffness)); the flick variant keeps a whisper of overshoot. */
const SETTLE = {
  type: 'spring',
  stiffness: 420,
  damping: 41,
  mass: 1,
  restDelta: 0.5,
  restSpeed: 2,
} as const;
const FLICK_SETTLE = {
  type: 'spring',
  stiffness: 420,
  damping: 33,
  mass: 1,
  restDelta: 0.5,
  restSpeed: 2,
} as const;

export interface SheetProps {
  /** translateY of the sheet: 0 = full; larger = lower. Owned by the parent so the map and floating controls can follow it. */
  y: MotionValue<number>;
  /** translateY for each detent. */
  ys: Readonly<Record<Detent, number>>;
  /** Sheet height (= visible height at full). */
  height: number;
  top: number;
  detent: Detent;
  onDetent: (d: Detent) => void;
  /** Fires once the sheet has come to rest at a detent. */
  onSettle: (d: Detent) => void;
  grabberLabel: string;
  /** Above the sheet's top edge, riding with it (map buttons, attribution). */
  above?: ReactNode;
  header: ReactNode;
  children: ReactNode;
  scrollRef: RefObject<HTMLDivElement>;
}

export function RouteSheet({
  y,
  ys,
  height,
  top,
  detent,
  onDetent,
  onSettle,
  grabberLabel,
  above,
  header,
  children,
  scrollRef,
}: SheetProps) {
  const reduce = useReducedMotion();
  const anim = useRef<AnimationPlaybackControls | null>(null);
  const drag = useRef<{
    id: number;
    startY: number;
    startClient: number;
    k: number;
    dragging: boolean;
    inScroll: boolean;
    samples: Sample[];
  } | null>(null);
  const suppressClick = useRef(false);
  const sheet = useRef<HTMLDivElement>(null);
  const ysRef = useRef(ys);
  ysRef.current = ys;
  const unlisten = useRef<() => void>(() => undefined);
  /** Release velocity handed to the spring of the detent the release picked. */
  const releaseV = useRef(0);
  /** Content is scrolled under the header: a hairline marks the edge (opacity only). */
  const [scrolled, setScrolled] = useState(false);

  const settle = useCallback(
    (d: Detent, velocity = 0) => {
      anim.current?.stop();
      const target = ysRef.current[d];
      if (reduce) {
        y.set(target);
        onSettle(d);
        return;
      }
      const c = animate(y, target, {
        ...(Math.abs(velocity) > FLICK ? FLICK_SETTLE : SETTLE),
        velocity,
      });
      anim.current = c;
      c.then(() => {
        if (anim.current !== c || drag.current?.dragging) return;
        anim.current = null;
        onSettle(d);
      });
    },
    [reduce, y, onSettle],
  );

  // A new detent (from a tap, a key, or the parent) or new detent positions (content measured, screen resized): go there.
  const placed = useRef(false);
  useLayoutEffect(() => {
    if (!height) return;
    if (drag.current?.dragging) return;
    if (!placed.current) {
      placed.current = true;
      y.set(ys[detent]);
      onSettle(detent);
      return;
    }
    const v = releaseV.current;
    releaseV.current = 0;
    settle(detent, v);
  }, [detent, ys.peek, ys.half, ys.full, height]); // eslint-disable-line react-hooks/exhaustive-deps

  // Content scrolls at full or on short viewports where half already fills the sheet height.
  const scrollable = detent === 'full' || ys.half <= ys.full + 2;
  const scrollableRef = useRef(scrollable);
  scrollableRef.current = scrollable;
  const detentRef = useRef(detent);
  detentRef.current = detent;

  useEffect(() => {
    const el = scrollRef.current;
    if (el && !scrollable)
      el.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }, [scrollable, scrollRef, reduce]);

  const finishDrag = useCallback(
    (samples: Sample[], cancelled: boolean) => {
      suppressClick.current = true;
      const v = cancelled ? 0 : velocityOf(samples);
      const next = pickDetent(y.get(), v, ysRef.current);
      if (next === detentRef.current) settle(next, v);
      else {
        releaseV.current = v;
        onDetent(next);
      }
    },
    [y, settle, onDetent],
  );

  // Dedicated touch path avoids Android Chrome cancelling pointermove under touch-action: pan-y.
  useEffect(() => {
    const el = sheet.current;
    if (!el) return;
    let active: {
      id: number;
      startY: number;
      startClient: number;
      k: number;
      startTop: number;
      inScroll: boolean;
      owner: 'sheet' | 'native' | null;
      samples: Sample[];
    } | null = null;

    const findTouch = (list: TouchList, id: number) =>
      Array.from(list).find((t) => t.identifier === id) ?? null;

    const start = (e: TouchEvent) => {
      // A drag by touch usually ends without a click, so the guard must not outlive it and swallow the next tap.
      suppressClick.current = false;
      if (e.touches.length > 1) {
        if (active?.owner === 'sheet') finishDrag(active.samples, true);
        active = null;
        return;
      }
      const t = e.touches[0];
      if (!t) return;
      const target = e.target as Node | null;
      const inScroll = !!scrollRef.current?.contains(target);
      const moving = !!anim.current && Math.abs(y.getVelocity()) > 20;
      const k = elementScale(el);
      if (moving) anim.current?.stop();
      active = {
        id: t.identifier,
        startY: y.get(),
        startClient: t.clientY,
        k,
        startTop: scrollRef.current?.scrollTop ?? 0,
        inScroll,
        owner: moving ? 'sheet' : null,
        samples: [{ t: e.timeStamp, y: t.clientY / k }],
      };
    };

    const move = (e: TouchEvent) => {
      if (!active) return;
      const t = findTouch(e.touches, active.id);
      if (!t) return;
      const dy = (t.clientY - active.startClient) / active.k;
      if (active.owner === null) {
        if (Math.abs(dy) < SLOP) return;
        const canNative =
          active.inScroll &&
          scrollableRef.current &&
          !(active.startTop <= 1 && dy > 0);
        active.owner = canNative ? 'native' : 'sheet';
        if (active.owner === 'sheet') anim.current?.stop();
      }
      if (active.owner !== 'sheet') return;
      if (e.cancelable) e.preventDefault();
      active.samples.push({ t: e.timeStamp, y: t.clientY / active.k });
      if (active.samples.length > 12) active.samples.shift();
      const { full, peek } = ysRef.current;
      y.set(rubber(active.startY + dy, full, peek, height));
    };

    const end = (e: TouchEvent) => {
      if (!active) return;
      const stillDown = findTouch(e.touches, active.id);
      if (stillDown) return;
      const g = active;
      active = null;
      if (g.owner === 'sheet') finishDrag(g.samples, e.type === 'touchcancel');
    };

    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('touchmove', move, { passive: false });
    el.addEventListener('touchend', end);
    el.addEventListener('touchcancel', end);
    return () => {
      el.removeEventListener('touchstart', start);
      el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', end);
      el.removeEventListener('touchcancel', end);
    };
  }, [scrollRef, y, height, finishDrag]);

  // A wheel or trackpad over the sheet lifts it first, then scrolls what is inside; back at the top, it lowers it again.
  const onDetentRef = useRef(onDetent);
  onDetentRef.current = onDetent;
  useEffect(() => {
    const el = sheet.current;
    if (!el) return;
    let sum = 0;
    let last = 0;
    let locked = false;
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      // One push of a trackpad keeps sending events for a while: it moves the sheet one step, not two.
      if (e.timeStamp - last > 160) {
        sum = 0;
        locked = false;
      }
      last = e.timeStamp;
      const down = e.deltaY > 0;
      const inside = scrollRef.current;
      const scrolls =
        scrollableRef.current &&
        !!inside?.contains(e.target as Node) &&
        (down || inside.scrollTop > 1);
      if (scrolls && !locked) {
        // The rest of this push belongs to the content, even once it reaches the top.
        sum = -Infinity;
        return;
      }
      if (e.cancelable) e.preventDefault();
      if (locked) return;
      sum += e.deltaY;
      if (Math.abs(sum) < 24) return;
      const next = stepDetent(detentRef.current, down ? 1 : -1);
      locked = true;
      if (next !== detentRef.current) onDetentRef.current(next);
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [scrollRef]);

  const onPointerDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    if (drag.current || (e.pointerType === 'mouse' && e.button !== 0)) return;
    suppressClick.current = false;
    const moving = !!anim.current && Math.abs(y.getVelocity()) > 20;
    anim.current?.stop();
    const inScroll = !!scrollRef.current?.contains(e.target as Node);
    const k = elementScale(sheet.current);
    drag.current = {
      id: e.pointerId,
      startY: y.get(),
      startClient: e.clientY,
      k,
      dragging: false,
      inScroll,
      samples: [{ t: e.timeStamp, y: e.clientY / k }],
    };
    // Until the sheet captures the pointer, a fast first move can leave its edge: follow the gesture on the window.
    const move = (ev: PointerEvent) => handlers.current.move(ev);
    const up = (ev: PointerEvent) => handlers.current.end(ev);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    unlisten.current = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
    // Caught mid-flight: the sheet is already in the hand.
    if (moving) {
      drag.current.dragging = true;
      sheet.current?.setPointerCapture(e.pointerId);
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    const dy = (e.clientY - g.startClient) / g.k;
    if (!g.dragging) {
      if (Math.abs(dy) < SLOP) return;
      const el = scrollRef.current;
      // When scrollable, content gestures scroll natively except a pull down from scrollTop 0.
      if (
        scrollableRef.current &&
        g.inScroll &&
        el &&
        (el.scrollTop > 1 || dy < 0)
      ) {
        drag.current = null;
        unlisten.current();
        return;
      }
      g.dragging = true;
      sheet.current?.setPointerCapture(e.pointerId);
    }
    g.samples.push({ t: e.timeStamp, y: e.clientY / g.k });
    if (g.samples.length > 12) g.samples.shift();
    const { full, peek } = ysRef.current;
    y.set(rubber(g.startY + dy, full, peek, height));
  };

  const end = (e: PointerEvent) => {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    drag.current = null;
    unlisten.current();
    if (!g.dragging) return;
    sheet.current?.releasePointerCapture?.(e.pointerId);
    finishDrag(g.samples, e.type === 'pointercancel');
  };

  const handlers = useRef({ move: onPointerMove, end });
  handlers.current = { move: onPointerMove, end };
  useEffect(
    () => () => {
      unlisten.current();
      anim.current?.stop();
    },
    [],
  );

  const onGrabKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      onDetent(stepDetent(detent, e.key === 'ArrowUp' ? 1 : -1));
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      onDetent(e.key === 'Home' ? 'full' : 'peek');
    }
  };

  return (
    <motion.div
      ref={sheet}
      data-detent={detent}
      onPointerDown={onPointerDown}
      onClickCapture={(e) => {
        if (!suppressClick.current) return;
        suppressClick.current = false;
        e.stopPropagation();
        e.preventDefault();
      }}
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top,
        height,
        maxWidth: 560,
        marginInline: 'auto',
        y,
        zIndex: 30,
        display: 'flex',
        flexDirection: 'column',
        background: COLORS.white,
        color: COLORS.ink,
        borderRadius: 'var(--vw-r-sheet, 28px) var(--vw-r-sheet, 28px) 0 0',
        boxShadow: '0 -6px 28px -14px rgba(16,22,43,0.28)',
        touchAction: 'none',
      }}
    >
      {above}
      {/* Pulled past full, the sheet keeps going: white continues below its bottom edge, so the map never shows under the dock. */}
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: '100%',
          height: 480,
          background: COLORS.white,
          pointerEvents: 'none',
        }}
      />
      <button
        type="button"
        aria-label={grabberLabel}
        aria-expanded={detent !== 'peek'}
        onClick={() => onDetent(cycleDetent(detent))}
        onKeyDown={onGrabKey}
        className="app-focus"
        style={{
          position: 'relative',
          zIndex: 2,
          flex: 'none',
          height: 22,
          width: '100%',
          border: 'none',
          background: 'transparent',
          padding: 0,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'flex-start',
          paddingTop: 7,
          cursor: 'grab',
          touchAction: 'none',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          borderRadius: '28px 28px 0 0',
        }}
      >
        <span
          aria-hidden="true"
          style={{
            width: 36,
            height: 5,
            borderRadius: 5,
            background: 'rgba(16,22,43,0.16)',
          }}
        />
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 0,
            left: '50%',
            width: 112,
            height: 28,
            marginLeft: -56,
          }}
        />
      </button>
      {header}
      <span
        aria-hidden="true"
        style={{
          flex: 'none',
          height: 0,
          position: 'relative',
          zIndex: 1,
          pointerEvents: 'none',
        }}
      >
        <span
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            height: 'var(--border-hairline, 1px)',
            background: COLORS.hairline,
            opacity: scrolled ? 1 : 0,
            transition: reduce
              ? 'none'
              : 'opacity 160ms cubic-bezier(0.23,1,0.32,1)',
          }}
        />
      </span>
      <div
        ref={scrollRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          if (el.scrollLeft !== 0) el.scrollLeft = 0;
          setScrolled(el.scrollTop > 2);
        }}
        className="app-scroll"
        style={{
          flex: '1 1 auto',
          minHeight: 0,
          overflowX: 'hidden',
          overflowY: scrollable ? 'auto' : 'hidden',
          overscrollBehaviorX: 'none',
          overscrollBehaviorY: 'contain',
          touchAction: scrollable ? 'pan-y' : 'none',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        {children}
      </div>
    </motion.div>
  );
}
