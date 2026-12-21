/**
 * The Today header control: the place as plain text on the sky, not a pill. The name leads (600); a quiet line under it says where it
 * came from ("My location") or the area; a chevron says it opens the place picker. The whole block is the hit area (44 px at least)
 * and presses in on pointer-down.
 */
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronDown, Navigation } from 'lucide-react';
import type { SavedPlace } from '../../data/profile';
import { useI18n } from '../../i18n/useI18n';
import { isCoordinateText, isMyLocationName } from '../../lib/geo/gpsPlace';
import { placeTitle } from '../helpers';
import {
  DUR,
  EASE,
  PRESS,
  PRESS_T,
  TYPE,
  bodyStyle,
  displayStyle,
} from '../theme';

const ELLIPSIS = {
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
} as const;
/** The text sits on the sky: it takes the colour (and legibility shadow) the hour dial below it uses. */
const ON_SKY = {
  color: 'var(--arc-text, var(--sky-text, #fff))',
  textShadow: 'var(--sky-shadow, none)',
} as const;

export function PlacePill({
  place,
  onClick,
}: {
  place: SavedPlace;
  onClick: () => void;
}) {
  const { s, lang } = useI18n();
  const reduce = useReducedMotion();
  const { gps, title, detail } = placeTitle(place, s);
  // A GPS place leads with its locality and shows "My location · City" underneath; a saved place leads with its own name and shows its area.
  const name = gps && detail ? detail : title;
  const rawArea = place.area?.trim() ?? '';
  const safeArea =
    isCoordinateText(rawArea) || isMyLocationName(rawArea) ? '' : rawArea;
  const cityRegion =
    safeArea && safeArea !== name
      ? safeArea.startsWith(name + ', ')
        ? safeArea.slice(name.length + 2)
        : safeArea
      : '';
  const quiet = gps ? (detail ? title : cityRegion) : cityRegion;
  const gpsCity = gps && detail ? cityRegion : '';
  return (
    <motion.button
      type="button"
      className="app-focus"
      onClick={onClick}
      onPointerDown={(e) => e.currentTarget.setAttribute('data-pointer', '')}
      onKeyDown={(e) => e.currentTarget.removeAttribute('data-pointer')}
      aria-haspopup="dialog"
      aria-label={`${s('locChange')}: ${detail ? `${title}, ${detail}` : title}`}
      whileTap={{ scale: PRESS, opacity: 0.7 }}
      transition={PRESS_T}
      style={{
        // The text lines up with the page margin; the hit area reaches 10 px past it on both sides.
        margin: '0 -10px',
        padding: '4px 10px',
        minWidth: 0,
        maxWidth: 'calc(100% + 20px)',
        minHeight: 48,
        border: 'none',
        borderRadius: 14,
        background: 'transparent',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        justifyContent: 'center',
        textAlign: 'left',
        cursor: 'pointer',
        touchAction: 'manipulation',
        WebkitTapHighlightColor: 'transparent',
        transformOrigin: '10px 50%',
        ...ON_SKY,
      }}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={place.id}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
          animate={{
            opacity: 1,
            y: 0,
            transition: { duration: reduce ? 0 : DUR.swapIn, ease: EASE },
          }}
          exit={
            reduce
              ? { opacity: 0, transition: { duration: 0 } }
              : {
                  opacity: 0,
                  y: -6,
                  transition: { duration: DUR.swapOut, ease: EASE },
                }
          }
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            minWidth: 0,
            maxWidth: '100%',
          }}
        >
          <span
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              minWidth: 0,
              maxWidth: '100%',
            }}
          >
            <span
              style={{
                ...displayStyle(lang, 20, 600),
                color: 'inherit',
                ...ELLIPSIS,
              }}
            >
              {name}
            </span>
            <ChevronDown
              size={18}
              strokeWidth={2.4}
              aria-hidden="true"
              style={{ flexShrink: 0, opacity: 0.85 }}
            />
          </span>
          {quiet && (
            <span
              style={{
                ...bodyStyle(lang, TYPE.caption),
                fontWeight: 500,
                color: 'inherit',
                opacity: 0.92,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                minWidth: 0,
                maxWidth: '100%',
              }}
            >
              {gps && (
                <Navigation
                  size={11}
                  fill="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                  style={{ flexShrink: 0 }}
                />
              )}
              <span
                style={
                  gpsCity ? { flexShrink: 0, whiteSpace: 'nowrap' } : ELLIPSIS
                }
              >
                {quiet}
              </span>
              {gpsCity && (
                <>
                  <span
                    aria-hidden="true"
                    style={{ flexShrink: 0, opacity: 0.7 }}
                  >
                    ·
                  </span>
                  <span style={ELLIPSIS}>{gpsCity}</span>
                </>
              )}
            </span>
          )}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}
