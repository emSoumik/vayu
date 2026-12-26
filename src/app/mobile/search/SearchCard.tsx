/** The place search as a card at the foot of the screen: it grows upward from the thumb, the list above the field, so the field stays put (right on top of the keyboard) while the list changes, and the screen it belongs to stays in view. */
import {
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import {
  AnimatePresence,
  motion,
  useDragControls,
  useReducedMotion,
} from 'motion/react';
import { X } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import { OverlayCtx } from '../chrome/overlayContext';
import {
  handleSheetKeyDown,
  shouldDismissSheet,
  useCoveredBottom,
  useSheetModal,
} from '../chrome/sheetDialog';
import {
  COLORS,
  DUR,
  EASE,
  EASE_DRAWER,
  INNER_FILL,
  PRESS,
  PRESS_T,
  SHEET,
  SP,
  bodyStyle,
  displayStyle,
} from '../theme';
import { CARD_SHADOW } from '../routes/colors';

/** The height the card grows from: about the trip card it replaces. */
const FROM_H = 200;
const MAX_H = 460;
/** Map left in view above the card. */
const TOP_GAP = 88;

interface Props {
  title: string;
  /** The dock is on screen: the card stands above it. */
  dock: boolean;
  /** How much the screen behind dims (0 to 1). */
  dim: number;
  onClose: () => void;
  children: ReactNode;
}

export function SearchCard({ open, ...rest }: Props & { open: boolean }) {
  const root = useContext(OverlayCtx);
  const node = (
    <AnimatePresence>
      {open && <Card key={rest.title} {...rest} />}
    </AnimatePresence>
  );
  return root ? createPortal(node, root) : node;
}

function Card({ title, dock, dim, onClose, children }: Props) {
  const { s, lang } = useI18n();
  const reduce = !!useReducedMotion();
  const layer = useRef<HTMLDivElement>(null);
  const room = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const drag = useDragControls();
  const titleId = useId();
  const covered = useCoveredBottom(true, layer);
  const [max, setMax] = useState(MAX_H);
  const [height, setHeight] = useState(FROM_H);

  useSheetModal(true, panel);

  useLayoutEffect(() => {
    const a = room.current;
    const b = body.current;
    if (!a || !b) return;
    const read = () => {
      if (a.clientHeight) setMax(Math.min(MAX_H, a.clientHeight));
      if (b.offsetHeight) setHeight(b.offsetHeight);
    };
    read();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(read);
    ro.observe(a);
    ro.observe(b);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={layer}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 70,
        pointerEvents: 'none',
      }}
    >
      <motion.div
        aria-hidden="true"

        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25, ease: EASE }}
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'auto',
          background: `rgba(16,22,43,${dim})`,
        }}
      />
      <div
        ref={room}
        style={{
          position: 'absolute',
          top: TOP_GAP,
          left: SP.md,
          right: SP.md,
          bottom: covered
            ? covered + SP.sm
            : dock
              ? 'calc(var(--vw-dock-inset, 112px) - 4px)'
              : `calc(${SP.md}px + var(--vw-edge-bottom, env(safe-area-inset-bottom, 0px)))`,
          maxWidth: 496,
          marginInline: 'auto',
          display: 'flex',
          alignItems: 'flex-end',
        }}
      >
        <motion.div
          ref={panel}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          onKeyDown={(e) => handleSheetKeyDown(e, panel.current, onClose)}
          drag={reduce ? false : 'y'}
          dragControls={drag}
          dragListener={false}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0.04, bottom: 0.6 }}
          onDragEnd={(_, info) => {
            if (shouldDismissSheet(info.offset.y, info.velocity.y, height))
              onClose();
          }}
          initial={{ opacity: 0, height: reduce ? height : FROM_H }}
          animate={{ opacity: 1, height }}
          exit={{
            opacity: 0,
            ...(reduce ? {} : { height: FROM_H }),
            transition: { duration: DUR.sheetOut, ease: EASE_DRAWER },
          }}
          transition={{
            height: { duration: reduce ? 0 : DUR.sheetIn, ease: EASE_DRAWER },
            opacity: { duration: 0.16, ease: EASE },
          }}
          style={{
            position: 'relative',
            width: '100%',
            overflow: 'hidden',
            borderRadius: 28,
            background: COLORS.white,
            boxShadow: CARD_SHADOW,
            outline: 'none',
            pointerEvents: 'auto',
            color: COLORS.ink,
            ...bodyStyle(lang),
          }}
        >
          <div
            ref={body}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              maxHeight: max,
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div
              onPointerDown={(e) => drag.start(e)}
              style={{
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: `${SP.md}px ${SP.md}px ${SP.xs}px ${SHEET.padX}px`,
                touchAction: 'none',
              }}
            >
              <h2 id={titleId} style={{ ...displayStyle(lang, 22), margin: 0 }}>
                {title}
              </h2>
              <motion.button
                type="button"
                className="app-focus"
                aria-label={s('cancel')}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={onClose}
                whileTap={{ scale: PRESS }}
                transition={PRESS_T}
                style={{
                  width: 44,
                  height: 44,
                  padding: 0,
                  border: 0,
                  borderRadius: 22,
                  background: INNER_FILL,
                  color: COLORS.ink,
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                  touchAction: 'manipulation',
                }}
              >
                <X size={18} aria-hidden="true" />
              </motion.button>
            </div>
            {children}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
