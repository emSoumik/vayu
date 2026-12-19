/** PROTOTYPE (throwaway): V3 bottom tray plus the shared overlay root.
 * Every layer rises from the bottom; dragging any layer down (distance or flick) goes back one level. Stacked layers are visibly taller (56/70/82%);
 * the layer below scales back and dims. Base layer has a close X; deeper layers have a Back chevron.
 * Focus moves into the top layer and returns to the trigger on close; the covered layer and the screen behind are inert. */
import { createContext, useContext, useId, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useDragControls, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { ChevronLeft, X } from 'lucide-react';
import { useI18n } from '../../../i18n/useI18n';
import { handleSheetKeyDown, shouldDismissSheet, useSheetModal } from './sheetDialog';
import { DUR, EASE_DRAWER, EASE_V3, PRESS, PRESS_T, SHEET, SP, V3, bodyStyle, displayStyle } from './theme';

/** The shell provides a top-level absolutely positioned element so trays are never trapped inside a scroller. */
export const OverlayCtx = createContext<HTMLElement | null>(null);

export function Overlay({ children }: { children: ReactNode }) {
  const root = useContext(OverlayCtx);
  return root ? createPortal(children, root) : <>{children}</>;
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
  children: ReactNode;
}) {
  const { s, lang } = useI18n();
  const reduce = !!useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);
  const drag = useDragControls();
  const titleId = useId();
  const deeper = level > 0;
  const covered = depth > 0;
  const dragY = useMotionValue(0);
  const dragDim = useTransform(dragY, [0, Math.max(240, height)], [1, 0]);

  useLayoutEffect(() => {
    if (open) dragY.set(0);
  }, [open, dragY]);

  useSheetModal(open, panel, { covered, autoFocusPanel: true });

  const out = reduce ? { opacity: 0 } : { y: height, transition: { duration: DUR.sheetOut, ease: EASE_DRAWER } };
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="dim-wrap"
            aria-hidden="true"
            style={{ position: 'absolute', inset: 0, zIndex: z, pointerEvents: 'none', opacity: reduce ? 1 : dragDim }}
          >
            <motion.div
              key="dim"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 0.3, ease: EASE_V3 } }}
              exit={{ opacity: 0, transition: { duration: DUR.sheetOut, ease: EASE_V3 } }}
              onClick={onClose}
              style={{ position: 'absolute', inset: 0, pointerEvents: covered ? 'none' : 'auto', background: deeper ? 'rgba(16,22,43,0.08)' : 'rgba(16,22,43,0.2)' }}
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
              if (shouldDismissSheet(info.offset.y, info.velocity.y, height)) onClose();
            }}
            initial={reduce ? { opacity: 0 } : { y: height }}
            animate={reduce ? { opacity: 1 } : { y: 0, scale: 1 - 0.04 * depth, opacity: covered ? 0.6 : 1, transition: { duration: DUR.sheetIn, ease: EASE_DRAWER } }}
            exit={out}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: z + 1,
              height,
              y: reduce ? undefined : dragY,
              transformOrigin: 'top center',
              pointerEvents: covered ? 'none' : 'auto',
              display: 'flex',
              flexDirection: 'column',
              ...SHEET.surface,
              // One depth cue: the scrim behind and the surface colour. No hairline border, no inset highlight, no wide shadow.
              border: 'none',
              boxShadow: 'none',
              outline: 'none',
              color: V3.ink,
              ...bodyStyle(lang),
            }}
          >
            <div onPointerDown={(e) => drag.start(e)} style={{ touchAction: 'none', flexShrink: 0, cursor: 'grab' }}>
              <div aria-hidden="true" style={{ display: 'grid', placeItems: 'center', height: SHEET.handleZone }}>
                <span style={SHEET.handle} />
              </div>
              <header style={{ display: 'flex', alignItems: 'center', gap: SP.sm, padding: `0 ${SP.md}px ${SP.sm}px ${deeper ? SP.sm : SHEET.padX}px` }}>
                {deeper && (
                  <motion.button type="button" onClick={onClose} onPointerDown={(e) => e.stopPropagation()} aria-label={s('v4Back')} whileTap={{ scale: PRESS }} transition={PRESS_T} className="v3-focus" style={iconBtn}>
                    <ChevronLeft size={20} strokeWidth={1.75} />
                  </motion.button>
                )}
                <h2 id={titleId} style={{ margin: 0, flex: 1, minWidth: 0, ...displayStyle(lang, SHEET.titleSize), textWrap: 'balance' }}>{title}</h2>
                {!deeper && (
                  <motion.button type="button" onClick={onClose} onPointerDown={(e) => e.stopPropagation()} aria-label={s('close')} whileTap={{ scale: PRESS }} transition={PRESS_T} className="v3-focus" style={iconBtn}>
                    <X size={18} strokeWidth={1.75} />
                  </motion.button>
                )}
              </header>
            </div>
            <div className="v3-scroll" style={{ flex: 1, minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain', padding: `${SP.sm}px ${SHEET.padX}px ${footer ? SP.lg + 'px' : `calc(${SP.xl}px + env(safe-area-inset-bottom, 0px))`}` }}>{children}</div>
            {footer && <div style={{ padding: `${SP.md}px ${SHEET.padX}px calc(${SP.lg}px + env(safe-area-inset-bottom, 0px))`, flexShrink: 0, boxShadow: '0 -10px 20px -12px rgba(60,70,140,0.18)' }}>{footer}</div>}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

const iconBtn: CSSProperties = { width: 44, height: 44, borderRadius: 999, border: 'none', background: 'rgba(16,22,43,0.05)', color: V3.ink2, display: 'grid', placeItems: 'center', flexShrink: 0, cursor: 'pointer', touchAction: 'manipulation' };
