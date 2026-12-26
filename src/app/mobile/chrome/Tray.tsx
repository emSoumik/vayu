/** Bottom tray plus the shared overlay root.
 * Every layer rises from the bottom; dragging any layer down (distance or flick) goes back one level. Stacked layers are visibly taller (56/70/82%);
 * the layer below scales back and dims. Base layer has a close X; deeper layers have a Back chevron.
 * Focus moves into the top layer and returns to the trigger on close; the covered layer and the screen behind are inert. */
import {
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import {
  AnimatePresence,
  animate,
  motion,
  useDragControls,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import { ChevronLeft, X } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import { elementScale } from '../measure';
import { velocityOf, type Sample } from '../routes/sheetMath';
import {
  handleSheetKeyDown,
  shouldDismissSheet,
  useCoveredBottom,
  useSheetModal,
} from './sheetDialog';
import { OverlayCtx } from './overlayContext';
import { readUnder } from './under';
import {
  DUR,
  EASE,
  EASE_DRAWER,
  PRESS,
  PRESS_T,
  SHEET,
  SP,
  COLORS,
  bodyStyle,
  displayStyle,
} from '../theme';

export function Overlay({ children }: { children: ReactNode }) {
  const root = useContext(OverlayCtx);
  return root ? createPortal(children, root) : <>{children}</>;
}

const UNCLIPPED = 'inset(0px 0px 0px 0px round 32px 32px 0px 0px)';

/** The tapped box as a clip of the sheet, or null when the sheet does not cover it. */
function clipTo(
  origin: DOMRect | null | undefined,
  root: HTMLElement | null,
  height: number,
  under: number,
): string | null {
  if (!origin || !root) return null;
  const k = elementScale(root);
  const box = root.getBoundingClientRect();
  const w = Math.min(560, root.clientWidth);
  const h = height + under;
  const left = box.left / k + (root.clientWidth - w) / 2;
  const top = box.top / k + root.clientHeight - h;
  const t = origin.top / k - top;
  if (t < 0) return null;
  const px = (n: number) => `${Math.round(Math.max(0, n))}px`;
  return `inset(${px(t)} ${px(left + w - origin.right / k)} ${px(h - t - origin.height / k)} ${px(origin.left / k - left)} round 22px 22px 22px 22px)`;
}

export function Tray({
  open,
  onClose,
  title,
  height,
  level = 0,
  depth = 0,
  z = 60,
  footer,
  origin,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  /** px height; give each stacked layer a visibly different one */
  height: number;
  /** 0 = base sheet, 1+ = deeper layer (gets a Back chevron) */
  level?: number;
  /** how many layers sit above this one */
  depth?: number;
  z?: number;
  /** deprecated: every sheet shares one neutral paper surface */
  tint?: string;
  footer?: ReactNode;
  /** The box (client px) of what was tapped: the sheet grows out of it and folds back into it. Without one, or when it lies above the sheet, the sheet slides up. */
  origin?: DOMRect | null;
  children: ReactNode;
}) {
  const { s, lang } = useI18n();
  const reduce = !!useReducedMotion();
  const root = useContext(OverlayCtx);
  const panel = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const drag = useDragControls();
  const titleId = useId();
  const deeper = level > 0;
  const covered = depth > 0;
  const coveredBottom = useCoveredBottom(open && !covered, panel);
  const [overlayH, setOverlayH] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight : 852,
  );
  const [under, setUnder] = useState(0);
  const [scrolled, setScrolled] = useState(false);

  useLayoutEffect(() => {
    const el = root ?? panel.current?.parentElement;
    if (!el) return;
    const read = () => {
      const u = readUnder(el);
      const h = el.clientHeight
        ? el.clientHeight - u
        : typeof window !== 'undefined'
          ? window.innerHeight
          : 852;
      setUnder(u);
      setOverlayH(h);
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [root, open]);

  const effectiveH = Math.min(height, Math.max(240, overlayH - 48));
  const dragY = useMotionValue(0);
  const dragDim = useTransform(dragY, [0, Math.max(240, effectiveH)], [1, 0]);

  useLayoutEffect(() => {
    if (open) {
      dragY.set(0);
      setScrolled(false);
    }
  }, [open, dragY]);

  useSheetModal(open, panel, { covered, autoFocusPanel: true });

  // Touch pull-down-to-dismiss handoff from the scroll body at scrollTop === 0.
  useEffect(() => {
    const el = bodyRef.current;
    if (!open || covered || reduce || !el) return;
    let active: {
      id: number;
      startClient: number;
      startTop: number;
      k: number;
      owner: 'sheet' | 'native' | null;
      samples: Sample[];
    } | null = null;
    const findTouch = (list: TouchList, id: number) =>
      Array.from(list).find((t) => t.identifier === id) ?? null;

    const start = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        active = null;
        return;
      }
      const t = e.touches[0];
      if (!t) return;
      const k = elementScale(panel.current);
      active = {
        id: t.identifier,
        startClient: t.clientY,
        startTop: el.scrollTop,
        k,
        owner: null,
        samples: [{ t: e.timeStamp, y: t.clientY / k }],
      };
    };

    const move = (e: TouchEvent) => {
      if (!active) return;
      const t = findTouch(e.touches, active.id);
      if (!t) return;
      const dy = (t.clientY - active.startClient) / active.k;
      if (active.owner === null) {
        if (Math.abs(dy) < 5) return;
        active.owner = active.startTop <= 1 && dy > 0 ? 'sheet' : 'native';
      }
      if (active.owner !== 'sheet') return;
      if (e.cancelable) e.preventDefault();
      active.samples.push({ t: e.timeStamp, y: t.clientY / active.k });
      if (active.samples.length > 12) active.samples.shift();
      dragY.set(dy < 0 ? dy * 0.12 : dy);
    };

    const end = (e: TouchEvent) => {
      if (!active || findTouch(e.touches, active.id)) return;
      const g = active;
      active = null;
      if (g.owner !== 'sheet') return;
      const v = e.type === 'touchcancel' ? 0 : velocityOf(g.samples);
      if (
        e.type !== 'touchcancel' &&
        shouldDismissSheet(dragY.get(), v, effectiveH)
      ) {
        onClose();
      } else {
        animate(dragY, 0, {
          type: 'spring',
          stiffness: 420,
          damping: 41,
          mass: 1,
          velocity: v,
        });
      }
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
  }, [open, covered, reduce, dragY, effectiveH, onClose]);

  const slide = {
    y: effectiveH + under,
    transition: { duration: DUR.sheetOut, ease: EASE_DRAWER },
  };
  const seed = reduce ? null : clipTo(origin, root, effectiveH, under);
  // Read when it leaves: a sheet dragged down goes on down, any other folds back into its line.
  const leave = () =>
    reduce
      ? { opacity: 0 }
      : seed && dragY.get() < 2
        ? {
            clipPath: seed,
            opacity: 0,
            transition: {
              duration: DUR.morphOut,
              ease: EASE_DRAWER,
              opacity: { duration: 0.16, delay: 0.08, ease: EASE },
            },
          }
        : slide;
  const inS = seed ? DUR.morphIn : DUR.sheetIn;
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="dim-wrap"
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: z,
              pointerEvents: 'none',
              opacity: reduce ? 1 : dragDim,
            }}
          >
            <motion.div
              key="dim"
              initial={{ opacity: 0 }}
              animate={{
                opacity: 1,
                transition: { duration: inS, ease: EASE_DRAWER },
              }}
              exit={{
                opacity: 0,
                transition: { duration: DUR.sheetOut, ease: EASE_DRAWER },
              }}
              onClick={onClose}
              style={{
                position: 'absolute',
                inset: 0,
                pointerEvents: covered ? 'none' : 'auto',
                background: deeper
                  ? 'rgba(16,22,43,0.08)'
                  : 'rgba(16,22,43,0.2)',
              }}
            />
          </motion.div>
          <motion.div
            key="panel"
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            onKeyDown={(e) => handleSheetKeyDown(e, panel.current, onClose)}
            drag={reduce || covered ? false : 'y'}
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0 }}
            dragElastic={{ top: 0.15, bottom: 0 }}
            dragSnapToOrigin
            onDragEnd={(_, info) => {
              if (
                shouldDismissSheet(info.offset.y, info.velocity.y, effectiveH)
              )
                onClose();
            }}
            variants={{ leave }}
            initial={
              reduce
                ? { opacity: 0 }
                : seed
                  ? { clipPath: seed, opacity: 0 }
                  : { y: effectiveH + under }
            }
            animate={
              reduce
                ? { opacity: 1 }
                : {
                    y: 0,
                    scale: 1 - 0.04 * depth,
                    opacity: covered ? 0.6 : 1,
                    ...(seed ? { clipPath: UNCLIPPED } : null),
                    transition: {
                      duration: inS,
                      ease: EASE_DRAWER,
                      ...(seed
                        ? { opacity: { duration: 0.12, ease: EASE } }
                        : null),
                    },
                  }
            }
            exit="leave"
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: coveredBottom,
              zIndex: z + 1,
              // The visible sheet plus the part that runs on under Safari's toolbar; its bottom padding (--vw-edge-bottom) grows by the same.
              height: effectiveH + under,
              maxWidth: 560,
              marginInline: 'auto',
              maxHeight:
                coveredBottom > 0
                  ? 'calc(100% - var(--vw-edge-top, 12px) - 8px)'
                  : 'calc(100% - var(--vw-top, 24px))',
              y: reduce ? undefined : dragY,
              transformOrigin: 'top center',
              pointerEvents: covered ? 'none' : 'auto',
              display: 'flex',
              flexDirection: 'column',
              ...SHEET.surface,
              borderRadius:
                'var(--vw-r-sheet, 32px) var(--vw-r-sheet, 32px) 0 0',
              border: 'none',
              boxShadow: 'none',
              outline: 'none',
              color: COLORS.ink,
              ...bodyStyle(lang),
            }}
          >
            <div
              onPointerDown={(e) => drag.start(e)}
              style={{ touchAction: 'none', flexShrink: 0, cursor: 'grab' }}
            >
              <div
                aria-hidden="true"
                style={{
                  display: 'grid',
                  placeItems: 'center',
                  height: SHEET.handleZone,
                }}
              >
                <span style={SHEET.handle} />
              </div>
              <header
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: SP.sm,
                  padding: `0 ${SP.md}px ${SP.sm}px ${deeper ? SP.sm : SHEET.padX}px`,
                }}
              >
                {deeper && (
                  <motion.button
                    type="button"
                    onClick={onClose}
                    onPointerDown={(e) => e.stopPropagation()}
                    aria-label={s('back')}
                    whileTap={{ scale: PRESS }}
                    transition={PRESS_T}
                    className="app-focus"
                    style={iconBtn}
                  >
                    <ChevronLeft
                      size={20}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </motion.button>
                )}
                <h2
                  id={titleId}
                  style={{
                    margin: 0,
                    flex: 1,
                    minWidth: 0,
                    ...displayStyle(lang, SHEET.titleSize),
                    textWrap: 'balance',
                  }}
                >
                  {title}
                </h2>
                {!deeper && (
                  <motion.button
                    type="button"
                    onClick={onClose}
                    onPointerDown={(e) => e.stopPropagation()}
                    aria-label={s('close')}
                    whileTap={{ scale: PRESS }}
                    transition={PRESS_T}
                    className="app-focus"
                    style={iconBtn}
                  >
                    <X size={18} strokeWidth={1.75} aria-hidden="true" />
                  </motion.button>
                )}
              </header>
            </div>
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
              ref={bodyRef}
              onScroll={(e) => {
                const el = e.currentTarget;
                if (el.scrollLeft !== 0) el.scrollLeft = 0;
                setScrolled(el.scrollTop > 2);
              }}
              className="app-scroll"
              style={{
                flex: 1,
                minHeight: 0,
                overflowX: 'hidden',
                overflowY: 'auto',
                overscrollBehaviorX: 'none',
                overscrollBehaviorY: 'contain',
                touchAction: 'pan-y pinch-zoom',
                WebkitOverflowScrolling: 'touch',
                padding: `${SP.sm}px ${SHEET.padX}px ${footer ? SP.lg + 'px' : 'calc(' + SP.xl + 'px + var(--vw-edge-bottom, env(safe-area-inset-bottom, 0px)))'}`,
              }}
            >
              {children}
            </div>
            {footer && (
              <div
                style={{
                  padding: `${SP.md}px ${SHEET.padX}px calc(${SP.lg}px + var(--vw-edge-bottom, env(safe-area-inset-bottom, 0px)))`,
                  flexShrink: 0,
                  boxShadow: '0 -10px 20px -12px rgba(60,70,140,0.18)',
                }}
              >
                {footer}
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

const iconBtn: CSSProperties = {
  width: 44,
  height: 44,
  borderRadius: 999,
  border: 'none',
  background: 'rgba(16,22,43,0.05)',
  color: COLORS.ink2,
  display: 'grid',
  placeItems: 'center',
  flexShrink: 0,
  cursor: 'pointer',
  touchAction: 'manipulation',
};
