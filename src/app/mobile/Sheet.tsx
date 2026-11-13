import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import {
  motion,
  useDragControls,
  useIsPresent,
  useReducedMotion,
} from 'motion/react';
import { UI } from './ui';

const FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

const DISMISS_DISTANCE = 120;
const DISMISS_VELOCITY = 600;

interface SheetProps {
  label: string;
  onClose: () => void;
  /** Distance from the top of the stage; leaves the status bar and a sliver of the app visible. */
  top: number;
  /** The element that sits behind the sheet. It is made inert while the sheet is open. */
  backgroundRef: RefObject<HTMLElement | null>;
  children: ReactNode;
}

/**
 * Modal bottom sheet: spring entrance, drag handle with velocity dismissal,
 * Escape to close, focus trapped inside and restored to the opener on close.
 */
export function Sheet({
  label,
  onClose,
  top,
  backgroundRef,
  children,
}: SheetProps) {
  const reduced = !!useReducedMotion();
  const isPresent = useIsPresent();
  const panelRef = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(
    typeof document === 'undefined' ? null : document.activeElement,
  );
  const controls = useDragControls();

  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const background = backgroundRef.current;
    if (!isPresent) {
      background?.removeAttribute('inert');
      if (opener.current instanceof HTMLElement && opener.current.isConnected)
        opener.current.focus({ preventScroll: true });
      return;
    }
    background?.setAttribute('inert', '');
    return () => background?.removeAttribute('inert');
  }, [isPresent, backgroundRef]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const items = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE),
      ).filter(
        (el) => el.offsetParent !== null || el === document.activeElement,
      );
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const current = document.activeElement;
      if (e.shiftKey && (current === first || current === panelRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && current === last) {
        e.preventDefault();
        first.focus();
      } else if (!panelRef.current.contains(current)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <>
      <motion.div
        key="dim"
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reduced ? 0.12 : 0.3, ease: 'easeOut' }}
        onClick={onClose}
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 70,
          background: 'rgba(20,18,58,0.32)',
        }}
      />
      <motion.div
        key="panel"
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        initial={reduced ? { opacity: 0 } : { y: '100%' }}
        animate={reduced ? { opacity: 1 } : { y: 0 }}
        exit={reduced ? { opacity: 0 } : { y: '100%' }}
        transition={
          reduced
            ? { duration: 0.15 }
            : { type: 'spring', duration: 0.5, bounce: 0 }
        }
        drag={reduced ? false : 'y'}
        dragControls={controls}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.05, bottom: 0.9 }}
        onDragEnd={(_, info) => {
          if (
            info.offset.y > DISMISS_DISTANCE ||
            info.velocity.y > DISMISS_VELOCITY
          )
            onClose();
        }}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          top,
          zIndex: 80,
          background: UI.bg,
          borderRadius: '34px 34px 0 0',
          overflow: 'hidden',
          boxShadow: '0 -10px 40px rgba(20,18,58,0.18)',
          outline: 'none',
        }}
      >
        <div
          aria-hidden="true"
          onPointerDown={(e) => controls.start(e)}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 84,
            height: 60,
            zIndex: 2,
            touchAction: 'none',
            cursor: 'grab',
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 6,
            left: '50%',
            marginLeft: -18,
            width: 36,
            height: 5,
            borderRadius: 999,
            background: 'rgba(32,28,78,0.3)',
            pointerEvents: 'none',
            zIndex: 3,
          }}
        />
        {children}
      </motion.div>
    </>
  );
}
