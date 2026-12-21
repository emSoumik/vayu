/**
 * Pull to refresh for the Today scroller. At the top of the page a downward drag stretches the page on a rubber band while a thin
 * arc fills; letting go past the threshold refreshes. While it loads the arc spins and the page rests HOLD px down; when it is done
 * the page springs back, critically damped.
 *
 * Touch listens on the scroller (touchmove is non-passive, so a pull from scrollTop 0 is ours and the browser's own overscroll never
 * starts); a mouse drags the same way in the framed desktop preview. A sideways drag is left to the hour dial and the chart, an upward
 * one is the page's own scroll. Reduced motion: the page does not move, the arc just fades in at the top right as you pull.
 * A "Refresh" button that is invisible until it is focused is the way in for keyboard and screen-reader users.
 */
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
} from 'motion/react';
import { velocityOf, type Sample } from './dial';
import { ARM, HOLD, MIN_HOLD_MS, SLOP, fadeOf, fillOf, stretch } from './pull';
import { elementScale } from '../measure';
import { EASE_INOUT, EASE, PAGE_X } from '../theme';

type Phase = 'idle' | 'pull' | 'hold';

/** A refresh that never answers lets the page go after this long. */
const SAFETY_MS = 15000;
const SIZE = 28;
const RADIUS = 11;
/** Length of the spinning arc as a share of the circle. */
const SPINNER = 0.28;
/** Degrees the arc turns as it fills (a full pull), and the pop it gives when the finger has gone far enough. */
const PULL_TURN = 140;
const POP = 1.07;

/** The thin arc: it fills with the stretch, then shrinks to a short arc that spins while the refresh runs. */
function Arc({
  y,
  phase,
  color,
  reduce,
}: {
  y: MotionValue<number>;
  phase: Phase;
  color: string;
  reduce: boolean;
}) {
  const fill = useTransform(y, fillOf);
  const refreshing = useMotionValue(0);
  const turn = useMotionValue(0);
  const pop = useMotionValue(1);
  const fade = useMotionValue(0);
  const byStretch = useTransform(y, fadeOf);
  const spin = useRef<AnimationPlaybackControls | null>(null);
  const armed = useRef(false);

  const dash = useTransform(
    [fill, refreshing],
    ([f, r]: number[]) => f + (SPINNER - f) * r,
  );
  // One angle all the way: the pull turns it (by the fill), and when the refresh starts the spin takes over from exactly there (see the hold effect), so it never swings back.
  const rotate = useTransform(
    [fill, refreshing, turn],
    ([f, r, t]: number[]) => (r > 0 ? t : f * PULL_TURN),
  );

  useMotionValueEvent(y, 'change', (v) => {
    const now = v >= ARM;
    if (now !== armed.current) {
      armed.current = now;
      // A small pop tells the finger it has gone far enough.
      if (now && !reduce)
        animate(pop, [1, POP, 1], { duration: 0.3, ease: EASE });
    }
    if (reduce && phase === 'pull') fade.set(fillOf(v));
    // The page is back: the next pull starts from a plain arc again.
    if (phase === 'idle' && v < 0.5 && spin.current) {
      spin.current.stop();
      spin.current = null;
      refreshing.set(0);
      turn.set(0);
    }
  });

  useEffect(() => {
    if (phase === 'hold') {
      // Hand the pull's angle to the spin before the arc starts to shrink.
      if (!spin.current) turn.set(fill.get() * PULL_TURN);
      const a = animate(refreshing, 1, { duration: 0.2, ease: EASE });
      let pulse: AnimationPlaybackControls | null = null;
      if (reduce)
        pulse = animate(fade, [1, 0.45, 1], {
          duration: 1.1,
          repeat: Infinity,
          ease: EASE_INOUT,
        });
      else if (!spin.current)
        spin.current = animate(turn, turn.get() + 36000, {
          duration: 90,
          ease: 'linear',
        });
      return () => {
        a.stop();
        pulse?.stop();
      };
    }
    if (phase === 'idle' && reduce) {
      const a = animate(fade, 0, { duration: 0.2, ease: EASE });
      return () => a.stop();
    }
  }, [phase, reduce, refreshing, turn, fade, fill]);

  useEffect(
    () => () => {
      spin.current?.stop();
    },
    [],
  );

  const shadow =
    color === '#FFFFFF' ? 'drop-shadow(0 1px 2px rgba(10,25,60,0.35))' : 'none';
  return (
    <div
      aria-hidden="true"
      style={
        reduce
          ? {
              position: 'absolute',
              top: 'calc(var(--vw-top) + 8px)',
              right: PAGE_X,
              width: SIZE,
              height: SIZE,
              pointerEvents: 'none',
            }
          : {
              position: 'absolute',
              top: 'calc(var(--vw-top) - 40px)',
              left: 0,
              right: 0,
              height: SIZE,
              display: 'flex',
              justifyContent: 'center',
              pointerEvents: 'none',
            }
      }
    >
      <motion.svg
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        style={{
          opacity: reduce ? fade : byStretch,
          rotate,
          scale: pop,
          filter: shadow,
          overflow: 'visible',
        }}
      >
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke={color}
          strokeOpacity={0.22}
          strokeWidth={2.4}
        />
        <g transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}>
          <motion.circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke={color}
            strokeWidth={2.4}
            strokeLinecap="round"
            style={{ pathLength: dash }}
          />
        </g>
      </motion.svg>
    </div>
  );
}

interface Gesture {
  kind: 'touch' | 'mouse';
  id: number;
  x0: number;
  y0: number;
  /** Screen px per phone px (the framed phone is scaled). */
  k: number;
  /** Screen y at which the stretch is zero: the pull starts after the slop. */
  origin: number;
  live: boolean;
  samples: Sample[];
}

export function PullRefresh({
  onRefresh,
  loading,
  color,
  label,
  style,
  children,
}: {
  onRefresh: () => void;
  loading: boolean;
  color: string;
  label: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const reduce = useReducedMotion() ?? false;
  const root = useRef<HTMLDivElement>(null);
  const y = useMotionValue(0);
  const [phase, setPhase] = useState<Phase>('idle');
  const phaseRef = useRef<Phase>('idle');
  const play = useRef<AnimationPlaybackControls | null>(null);
  const startedAt = useRef(0);
  const onRefreshRef = useRef(onRefresh);
  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

  const to = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  /** Spring the stretch to a rest: critically damped (damping = 2 sqrt(stiffness)), thresholds in px. `v` is the finger's speed in px/s. */
  const settle = useCallback(
    (target: number, v: number, rate: number) => {
      play.current?.stop();
      if (reduce) {
        y.set(target);
        return;
      }
      play.current = animate(y, target, {
        type: 'spring',
        stiffness: rate * rate,
        damping: 2 * rate,
        mass: 1,
        velocity: v,
        restDelta: 0.3,
        restSpeed: 3,
      });
    },
    [reduce, y],
  );

  const trigger = useCallback(
    (v: number) => {
      if (phaseRef.current === 'hold') return;
      startedAt.current = performance.now();
      to('hold');
      settle(HOLD, v, 20);
      onRefreshRef.current();
    },
    [settle, to],
  );

  // The refresh is over when the request is (and the minimum time has passed): the page springs back.
  useEffect(() => {
    if (phase !== 'hold') return;
    const finish = () => {
      to('idle');
      settle(0, 0, 16);
    };
    const wait = loading
      ? SAFETY_MS
      : Math.max(0, MIN_HOLD_MS - (performance.now() - startedAt.current));
    const id = window.setTimeout(finish, wait);
    return () => window.clearTimeout(id);
  }, [phase, loading, settle, to]);

  useEffect(
    () => () => {
      play.current?.stop();
    },
    [],
  );

  useEffect(() => {
    const host = root.current?.closest<HTMLElement>('.app-scroll');
    if (!host) return;
    let g: Gesture | null = null;
    const begin = (
      kind: Gesture['kind'],
      id: number,
      x: number,
      yy: number,
    ) => {
      if (g || phaseRef.current === 'hold' || host.scrollTop > 0) return;
      g = {
        kind,
        id,
        x0: x,
        y0: yy,
        k: elementScale(host),
        origin: 0,
        live: false,
        samples: [],
      };
    };

    /** Returns true once the page is being pulled (the caller then owns the event). */
    const move = (x: number, yy: number, ts: number): boolean => {
      const cur = g;
      if (!cur) return false;
      const dx = (x - cur.x0) / cur.k;
      const dy = (yy - cur.y0) / cur.k;
      if (!cur.live) {
        if (host.scrollTop > 0 || dy < -2) {
          g = null; // the page's own scroll
          return false;
        }
        if (Math.abs(dx) > SLOP && Math.abs(dx) >= dy) {
          g = null; // sideways: the hour dial or the chart
          return false;
        }
        if (dy < SLOP) return false;
        cur.live = true;
        cur.origin = cur.y0 + SLOP * cur.k;
        play.current?.stop();
        window.getSelection()?.removeAllRanges();
        to('pull');
      }
      const shown = stretch((yy - cur.origin) / cur.k);
      y.set(shown);
      cur.samples.push({ t: ts, p: shown });
      if (cur.samples.length > 20) cur.samples.shift();
      return true;
    };

    const end = (cancelled: boolean, ts: number) => {
      const cur = g;
      g = null;
      if (!cur || !cur.live) return;
      const shown = y.get();
      const v = cancelled ? 0 : velocityOf(cur.samples, ts);
      if (!cancelled && shown >= ARM) {
        trigger(v);
      } else {
        to('idle');
        settle(0, v, 18);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        end(true, e.timeStamp);
        return;
      }
      const t = e.touches[0];
      if (t) begin('touch', t.identifier, t.clientX, t.clientY);
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!g || g.kind !== 'touch') return;
      const id = g.id;
      const t = Array.from(e.touches).find((x) => x.identifier === id);
      if (!t) return;
      // Cancelling the first move of a pull from the top keeps the browser from scrolling or overscrolling.
      if (move(t.clientX, t.clientY, e.timeStamp) && e.cancelable)
        e.preventDefault();
    };
    const onTouchEnd = (e: TouchEvent) =>
      end(e.type === 'touchcancel', e.timeStamp);

    // A mouse in the framed desktop preview: the hour dial has its own drag, so a press on it is not a pull.
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      if (
        e.target instanceof Element &&
        e.target.closest(
          '[role="slider"], input, textarea, select, [data-no-pull]',
        )
      )
        return;
      begin('mouse', e.pointerId, e.clientX, e.clientY);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!g || g.kind !== 'mouse' || g.id !== e.pointerId) return;
      const was = g.live;
      move(e.clientX, e.clientY, e.timeStamp);
      if (!was && g?.live) {
        try {
          host.setPointerCapture(e.pointerId);
        } catch {
          /* capture is best effort */
        }
      }
    };
    const onPointerEnd = (e: PointerEvent) => {
      if (g?.kind === 'mouse' && g.id === e.pointerId)
        end(e.type === 'pointercancel', e.timeStamp);
    };

    host.addEventListener('touchstart', onTouchStart, { passive: true });
    host.addEventListener('touchmove', onTouchMove, { passive: false });
    host.addEventListener('touchend', onTouchEnd);
    host.addEventListener('touchcancel', onTouchEnd);
    host.addEventListener('pointerdown', onPointerDown);
    host.addEventListener('pointermove', onPointerMove);
    host.addEventListener('pointerup', onPointerEnd);
    host.addEventListener('pointercancel', onPointerEnd);
    return () => {
      host.removeEventListener('touchstart', onTouchStart);
      host.removeEventListener('touchmove', onTouchMove);
      host.removeEventListener('touchend', onTouchEnd);
      host.removeEventListener('touchcancel', onTouchEnd);
      host.removeEventListener('pointerdown', onPointerDown);
      host.removeEventListener('pointermove', onPointerMove);
      host.removeEventListener('pointerup', onPointerEnd);
      host.removeEventListener('pointercancel', onPointerEnd);
    };
  }, [settle, trigger, to, y]);

  return (
    <div ref={root} style={{ position: 'relative', ...style }}>
      <button
        type="button"
        className="app-focus app-pull-action"
        aria-busy={loading || phase === 'hold'}
        onClick={() => trigger(0)}
      >
        {label}
      </button>
      <motion.div
        style={{
          y: reduce ? 0 : y,
          position: 'relative',
          userSelect: phase === 'pull' ? 'none' : undefined,
          WebkitUserSelect: phase === 'pull' ? 'none' : undefined,
        }}
      >
        <Arc y={y} phase={phase} color={color} reduce={reduce} />
        {children}
      </motion.div>
    </div>
  );
}
