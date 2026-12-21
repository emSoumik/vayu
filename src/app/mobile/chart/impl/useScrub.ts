/** Hold-to-read gesture. Touch needs a short hold so the page still scrolls; mouse and pen drag at once; arrow keys move one hour. */
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { useMotionValue } from 'motion/react';
import { clamp, nearestIndex } from './geometry';

export const HOLD_MS = 140;
/** Finger travel (px) that turns a press into a scroll or swipe instead of a hold. */
export const SLOP = 6;

export type ScrubSource = 'pointer' | 'key';

interface Gesture {
  pid: number;
  x: number;
  y: number;
  lastX: number;
  timer: number;
  active: boolean;
  idx: number | null;
  xs: number[];
  nowIdx: number;
  left: number;
  scale: number;
  measured: boolean;
}

export function useScrub({
  xs,
  nowIdx,
  onIdxChange,
}: {
  xs: number[];
  nowIdx: number;
  onIdxChange?: (next: number | null) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const [idx, setIdx] = useState<number | null>(null);
  const [source, setSource] = useState<ScrubSource | null>(null);
  const onChangeRef = useRef(onIdxChange);
  onChangeRef.current = onIdxChange;
  const activeIdx = idx != null && idx < xs.length ? idx : null;
  const g = useRef<Gesture>({
    pid: -1,
    x: 0,
    y: 0,
    lastX: 0,
    timer: 0,
    active: false,
    idx: null,
    xs,
    nowIdx,
    left: 0,
    scale: 1,
    measured: false,
  });
  g.current.xs = xs;
  g.current.nowIdx = nowIdx;
  g.current.idx = activeIdx;

  const set = useCallback((i: number | null) => {
    if (g.current.idx === i) return;
    g.current.idx = i;
    setIdx(i);
    onChangeRef.current?.(i);
  }, []);

  const release = useCallback(() => {
    window.clearTimeout(g.current.timer);
    g.current.timer = 0;
    g.current.active = false;
    g.current.measured = false;
    g.current.pid = -1;
    set(null);
    setSource(null);
  }, [set]);

  /** Measure rect + ancestor scale once per gesture so pointermove never forces layout. */
  const measurePlot = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    const scale = el.offsetWidth ? r.width / el.offsetWidth || 1 : 1;
    g.current.left = r.left;
    g.current.scale = scale;
    g.current.measured = true;
  };

  /** Pointer x in the plot's own px, even when an ancestor is scaled (the framed phone). */
  const localX = (clientX: number) => {
    if (!g.current.measured) {
      const el = ref.current;
      if (!el) return 0;
      measurePlot(el);
    }
    return (clientX - g.current.left) / g.current.scale;
  };

  /** The finger's x in plot px, clamped to the drawn span: the hairline follows it exactly. */
  const follow = (clientX: number) => {
    const points = g.current.xs;
    if (!points.length) return 0;
    const px = clamp(localX(clientX), points[0], points[points.length - 1]);
    x.set(px);
    return px;
  };

  const activate = (clientX: number) => {
    const el = ref.current;
    if (!el) return;
    measurePlot(el);
    g.current.active = true;
    try {
      el.setPointerCapture(g.current.pid);
    } catch {
      /* capture is best effort */
    }
    setSource('pointer');
    set(nearestIndex(g.current.xs, follow(clientX)));
  };

  // After the hold, the page must not scroll under the finger. React's touch handlers are passive, so this is native.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const block = (e: TouchEvent) => {
      if (g.current.active && e.cancelable) e.preventDefault();
    };
    el.addEventListener('touchmove', block, { passive: false });
    return () => el.removeEventListener('touchmove', block);
  }, []);

  useEffect(
    () => () => {
      window.clearTimeout(g.current.timer);
      if (g.current.idx != null) onChangeRef.current?.(null);
    },
    [],
  );

  const onPointerDown = (e: ReactPointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (g.current.pid !== -1 && g.current.pid !== e.pointerId) return;
    g.current.pid = e.pointerId;
    g.current.x = e.clientX;
    g.current.y = e.clientY;
    g.current.lastX = e.clientX;
    if (e.pointerType === 'touch') {
      window.clearTimeout(g.current.timer);
      g.current.timer = window.setTimeout(
        () => activate(g.current.lastX),
        HOLD_MS,
      );
    } else {
      activate(e.clientX);
    }
  };

  const onPointerMove = (e: ReactPointerEvent) => {
    if (e.pointerId !== g.current.pid) return;
    g.current.lastX = e.clientX;
    if (g.current.active) {
      set(nearestIndex(g.current.xs, follow(e.clientX)));
    } else if (g.current.timer) {
      const dx = e.clientX - g.current.x;
      const dy = e.clientY - g.current.y;
      if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) {
        // horizontal intent: scrub at once
        window.clearTimeout(g.current.timer);
        g.current.timer = 0;
        activate(e.clientX);
      } else if (Math.abs(dy) > SLOP) {
        // a page scroll
        window.clearTimeout(g.current.timer);
        g.current.timer = 0;
      }
    }
  };

  const onPointerEnd = (e: ReactPointerEvent) => {
    if (e.pointerId !== g.current.pid) return;
    release();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const n = g.current.xs.length;
    if (!n) return;
    const cur = g.current.idx ?? g.current.nowIdx;
    let next: number | null = null;
    switch (e.key) {
      case 'ArrowLeft':
      case 'ArrowDown':
        next = cur - 1;
        break;
      case 'ArrowRight':
      case 'ArrowUp':
        next = cur + 1;
        break;
      case 'PageDown':
        next = cur - 6;
        break;
      case 'PageUp':
        next = cur + 6;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = n - 1;
        break;
      case 'Escape':
        if (g.current.idx != null) {
          e.preventDefault();
          release();
        }
        return;
      default:
        return;
    }
    e.preventDefault();
    setSource((s) => s ?? 'key');
    const ni = clamp(next, 0, n - 1);
    x.set(g.current.xs[ni]);
    set(ni);
  };

  const onBlur = () => {
    if (!g.current.active) release();
  };

  return {
    ref,
    idx: activeIdx,
    x,
    source,
    release,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
      // Moving the capture from the child a touch started on to the plot fires lostpointercapture on that child, and it bubbles: only the plot losing it counts.
      onLostPointerCapture: (e: ReactPointerEvent) => {
        if (e.target === e.currentTarget) onPointerEnd(e);
      },
      onKeyDown,
      onBlur,
      onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
    },
  };
}
