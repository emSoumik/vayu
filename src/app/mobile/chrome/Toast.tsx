/** A small toast: one message, one optional action, a visible countdown. One at a time: a new toast replaces the one on screen.
 * The clock is one JS timer, so pausing and resuming are exact and it keeps running under reduced motion and in tests. The countdown line is drawn from the same remaining time.
 * The live region stays mounted so a new message is announced. It renders into the shell's overlay root, above the dock and the safe area.
 * Hold a finger on it, hover it with a mouse or focus it and the clock stops; it resumes from where it was. */
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useMotionValue } from 'motion/react';
import { useI18n } from '../../i18n/useI18n';
import { DOCK_H, dockBottom } from './dockConfig';
import { Overlay } from './Tray';
import { EASE, PRESS, PRESS_T, TYPE, Z, bodyStyle } from '../theme';

export interface ToastSpec {
  /** Changes with every toast: a new id replaces the toast on screen and restarts the clock. */
  id: number;
  message: string;
  /** Optional action (Undo). It runs, then the toast goes away. */
  actionLabel?: string;
  onAction?: () => void;
  /** Milliseconds before it goes away on its own. Default 6000. */
  duration?: number;
}

export const TOAST_MS = 6000;
/** Gap between the top of the dock and the bottom of the toast. */
const GAP = 12;

export function ToastHost({
  toast,
  onDismiss,
  framed,
}: {
  toast: ToastSpec | null;
  onDismiss: (id: number) => void;
  framed: boolean;
}) {
  return (
    <Overlay>
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        data-toast-region=""
        style={{
          position: 'absolute',
          left: 'max(16px, var(--vw-safe-left, 0px))',
          right: 'max(16px, var(--vw-safe-right, 0px))',
          bottom: `calc(var(--vw-dock-bottom, ${dockBottom(framed)}) + var(--vw-dock-h, ${DOCK_H}px) + ${GAP}px)`,
          zIndex: Z.toast,
          display: 'flex',
          justifyContent: 'center',
          pointerEvents: 'none',
        }}
      >
        <AnimatePresence mode="wait">
          {toast && (
            <ToastItem key={toast.id} spec={toast} onDismiss={onDismiss} />
          )}
        </AnimatePresence>
      </div>
    </Overlay>
  );
}

function ToastItem({
  spec,
  onDismiss,
}: {
  spec: ToastSpec;
  onDismiss: (id: number) => void;
}) {
  const { lang } = useI18n();
  const total = spec.duration ?? TOAST_MS;
  const left = useRef(total);
  const bar = useMotionValue(1);
  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;
  const [holds, setHolds] = useState({
    press: false,
    hover: false,
    focus: false,
    hidden: typeof document !== 'undefined' && document.hidden,
  });
  const paused = holds.press || holds.hover || holds.focus || holds.hidden;
  const hold = (key: keyof typeof holds, on: boolean) =>
    setHolds((h) => (h[key] === on ? h : { ...h, [key]: on }));

  useEffect(() => {
    const onVis = () =>
      setHolds((h) =>
        h.hidden === document.hidden ? h : { ...h, hidden: document.hidden },
      );
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    if (paused) return;
    const started = Date.now();
    const timer = window.setTimeout(
      () => dismiss.current(spec.id),
      left.current,
    );
    const line = animate(bar, 0, {
      duration: left.current / 1000,
      ease: 'linear',
    });
    return () => {
      window.clearTimeout(timer);
      line.stop();
      left.current = Math.max(0, left.current - (Date.now() - started));
    };
  }, [paused, spec.id, bar]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.2, ease: EASE }}
      onPointerDown={() => hold('press', true)}
      onPointerUp={() => hold('press', false)}
      onPointerCancel={() => hold('press', false)}
      onPointerEnter={(e) => e.pointerType === 'mouse' && hold('hover', true)}
      onPointerLeave={() => {
        hold('press', false);
        hold('hover', false);
      }}
      onFocusCapture={() => hold('focus', true)}
      onBlurCapture={() => hold('focus', false)}
      style={{
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        maxWidth: '100%',
        boxSizing: 'border-box',
        padding: spec.actionLabel ? '6px 6px 6px 18px' : '14px 18px',
        borderRadius: 999,
        background: 'rgba(16,22,43,0.94)',
        color: '#FFFFFF',
        boxShadow: '0 10px 30px -10px rgba(16,22,43,0.45)',
        pointerEvents: 'auto',
      }}
    >
      <span
        style={{
          minWidth: 0,
          ...bodyStyle(lang, TYPE.body),
          color: '#FFFFFF',
          fontWeight: 500,
          lineHeight: lang === 'en' ? 1.3 : 1.55,
          textWrap: 'pretty',
        }}
      >
        {spec.message}
      </span>
      {spec.actionLabel && (
        <motion.button
          type="button"
          whileTap={{ scale: PRESS }}
          transition={PRESS_T}
          onClick={() => {
            spec.onAction?.();
            dismiss.current(spec.id);
          }}
          className="app-focus"
          style={{
            flexShrink: 0,
            minHeight: 44,
            padding: '0 18px',
            border: 'none',
            borderRadius: 999,
            background: 'rgba(255,255,255,0.16)',
            cursor: 'pointer',
            touchAction: 'manipulation',
            WebkitTapHighlightColor: 'transparent',
            ...bodyStyle(lang, TYPE.body),
            color: '#FFFFFF',
            fontWeight: 600,
          }}
        >
          {spec.actionLabel}
        </motion.button>
      )}
      <motion.span
        data-toast-countdown=""
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 3,
          transformOrigin: '0% 50%',
          scaleX: bar,
          background: 'rgba(255,255,255,0.4)',
          pointerEvents: 'none',
        }}
      />
    </motion.div>
  );
}
