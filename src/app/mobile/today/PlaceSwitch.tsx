/** Changing the place from Today: the chooser, and the short note with an undo when the pick was a new place. */
import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { findDuplicatePlace, usePlaces } from '../../context/PlacesContext';
import { useI18n } from '../../i18n/useI18n';
import { Glass } from '../chrome/Glass';
import { Overlay } from '../chrome/Tray';
import { placeFromPick } from '../lib/newPlace';
import { COLORS, DUR, EASE, PRESS, PRESS_T, SP, Z, bodyStyle } from '../theme';

const PlaceChooser = lazy(() =>
  import('../search/PlaceChooser').then((m) => ({ default: m.PlaceChooser })),
);

export function PlaceSwitch({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { s, lang } = useI18n();
  const reduce = useReducedMotion();
  const { places, activePlace, setActivePlaceId, addAndActivate, removePlace } =
    usePlaces();
  // Loaded the first time it is asked for, and kept.
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  const [added, setAdded] = useState<{
    id: string;
    name: string;
    prev: string;
  } | null>(null);
  const [toastHold, setToastHold] = useState(false);
  const toastLeftRef = useRef(5000);
  useEffect(() => {
    if (!added) {
      toastLeftRef.current = 5000;
      return;
    }
    if (toastHold || (typeof document !== 'undefined' && document.hidden))
      return;
    const started = Date.now();
    const timer = window.setTimeout(() => setAdded(null), toastLeftRef.current);
    return () => {
      window.clearTimeout(timer);
      toastLeftRef.current = Math.max(
        0,
        toastLeftRef.current - (Date.now() - started),
      );
    };
  }, [added, toastHold]);
  useEffect(() => {
    const onVis = () => setToastHold(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);
  return (
    <>
      {mounted && (
        <Suspense fallback={null}>
          <PlaceChooser
            open={open}
            title={s('locChange')}
            onClose={onClose}
            onPick={(pt, meta) => {
              const p = places.find(
                (x) =>
                  Math.abs(x.latitude - pt.lat) < 1e-6 &&
                  Math.abs(x.longitude - pt.lng) < 1e-6,
              );
              if (meta.fromSaved) {
                if (p) setActivePlaceId(p.id);
                return;
              }
              // Unsaved pick (search or GPS): add and switch, with a 5 s undo.
              const prev = activePlace.id;
              const input = placeFromPick(pt, meta);
              const isNew = !findDuplicatePlace(places, input);
              const created = addAndActivate(input);
              if (created && isNew) {
                toastLeftRef.current = 5000;
                setAdded({ id: created.id, name: created.name, prev });
              }
            }}
          />
        </Suspense>
      )}
      <Overlay>
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom:
              'calc(var(--vw-dock-bottom, 24px) + var(--vw-dock-h, 62px) + 12px)',
            zIndex: Z.toast,
            display: 'flex',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <AnimatePresence>
            {added && (
              <motion.div
                key="added"
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  transition: { duration: DUR.swapIn, ease: EASE },
                }}
                exit={{
                  opacity: 0,
                  transition: { duration: DUR.swapOut, ease: EASE },
                }}
                onPointerEnter={(e) =>
                  e.pointerType === 'mouse' && setToastHold(true)
                }
                onPointerLeave={() => setToastHold(false)}
                onFocusCapture={() => setToastHold(true)}
                onBlurCapture={() => setToastHold(false)}
                style={{ pointerEvents: 'auto' }}
              >
                <Glass
                  radius={999}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: SP.sm,
                    minHeight: 48,
                    padding: '0 6px 0 20px',
                    maxWidth: 'calc(100% - 40px)',
                    ...bodyStyle(lang, 15),
                    fontWeight: 600,
                    color: COLORS.ink,
                  }}
                >
                  <span
                    style={{
                      minWidth: 0,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {s('placeAdded', { place: added.name })}
                  </span>
                  <motion.button
                    type="button"
                    className="app-focus"
                    whileTap={{ scale: PRESS }}
                    transition={PRESS_T}
                    onClick={() => {
                      setActivePlaceId(added.prev);
                      removePlace(added.id);
                      setAdded(null);
                    }}
                    style={{
                      minHeight: 44,
                      minWidth: 44,
                      padding: '0 14px',
                      border: 'none',
                      borderRadius: 999,
                      background: 'transparent',
                      color: '#1F55B8',
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                      fontSize: 15,
                      fontWeight: 600,
                      touchAction: 'manipulation',
                    }}
                  >
                    {s('undo')}
                  </motion.button>
                </Glass>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Overlay>
    </>
  );
}
