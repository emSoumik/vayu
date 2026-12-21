/**
 * Full-height sheet that holds the place search. It is its own container (not Tray) on purpose: Tray always draws
 * a title with a close X above its content, and the search wants the field and Cancel at the top. Everything else
 * is Tray's behaviour with Tray's values: rises from the bottom (EASE_DRAWER), dims what is behind, drags down to
 * dismiss, Esc closes, Tab stays inside, the screen behind is inert, focus returns to the opener.
 * The sheet is anchored to the top and its bottom edge follows the software keyboard (visualViewport).
 */
import {
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import {
  AnimatePresence,
  motion,
  useDragControls,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import { useI18n } from '../../i18n/useI18n';
import { OverlayCtx } from '../chrome/overlayContext';
import {
  handleSheetKeyDown,
  shouldDismissSheet,
  useCoveredBottom,
  useSheetModal,
} from '../chrome/sheetDialog';
import {
  DUR,
  EASE_DRAWER,
  SHEET,
  SP,
  COLORS,
  bodyStyle,
  displayStyle,
} from '../theme';

export function SearchSheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { lang } = useI18n();
  const reduce = !!useReducedMotion();
  const root = useContext(OverlayCtx);
  const panel = useRef<HTMLDivElement>(null);
  const drag = useDragControls();
  const titleId = useId();
  const covered = useCoveredBottom(open, panel);
  const sheetSpan = Math.max(
    480,
    typeof window !== 'undefined' ? window.innerHeight : 852,
  );
  const dragY = useMotionValue(0);
  const dragDim = useTransform(
    dragY,
    [0, Math.max(300, sheetSpan * 0.6)],
    [1, 0],
  );

  useLayoutEffect(() => {
    if (open) dragY.set(0);
  }, [open, dragY]);

  useSheetModal(open, panel);

  const node = (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="dim-wrap"
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 70,
              pointerEvents: 'none',
              opacity: reduce ? 1 : dragDim,
            }}
          >
            <motion.div
              key="dim"
              initial={{ opacity: 0 }}
              animate={{
                opacity: 1,
                transition: { duration: DUR.sheetIn, ease: EASE_DRAWER },
              }}
              exit={{
                opacity: 0,
                transition: { duration: DUR.sheetOut, ease: EASE_DRAWER },
              }}
              onClick={onClose}
              style={{
                position: 'absolute',
                inset: 0,
                pointerEvents: 'auto',
                background: 'rgba(16,22,43,0.2)',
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
            drag={reduce ? false : 'y'}
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0 }}
            dragElastic={{ top: 0.15, bottom: 0 }}
            dragSnapToOrigin
            onDragEnd={(_, info) => {
              if (shouldDismissSheet(info.offset.y, info.velocity.y, sheetSpan))
                onClose();
            }}
            initial={reduce ? { opacity: 0 } : { y: sheetSpan }}
            animate={
              reduce
                ? { opacity: 1 }
                : {
                    y: 0,
                    transition: { duration: DUR.sheetIn, ease: EASE_DRAWER },
                  }
            }
            exit={
              reduce
                ? { opacity: 0 }
                : {
                    y: sheetSpan,
                    transition: { duration: DUR.sheetOut, ease: EASE_DRAWER },
                  }
            }
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: 'calc(var(--vw-edge-top, 12px) + 8px)',
              bottom: covered,
              maxWidth: 560,
              marginInline: 'auto',
              y: reduce ? undefined : dragY,
              zIndex: 71,
              pointerEvents: 'auto',
              display: 'flex',
              flexDirection: 'column',
              ...SHEET.surface,
              borderRadius:
                'var(--vw-r-sheet, 32px) var(--vw-r-sheet, 32px) 0 0',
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
              <h2
                id={titleId}
                style={{
                  margin: 0,
                  padding: `0 ${SHEET.padX}px ${SP.md}px`,
                  ...displayStyle(lang, SHEET.titleSize),
                  textWrap: 'balance',
                }}
              >
                {title}
              </h2>
            </div>
            <div
              style={{
                flex: 1,
                minHeight: 0,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
  return root ? createPortal(node, root) : node;
}
