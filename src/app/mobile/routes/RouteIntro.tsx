/** Routes before there is a trip: a street map with the ways through it, and one card with the two ends of the trip. Once real routes are in, the
 * card gives way and the real map takes over. */
import { useMemo } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ChevronRight, Clock3, LocateFixed, Search } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import { isWithinIndiaBounds } from '../../data/navigation';
import { distanceKm } from '../../lib/geo/distance';
import { readPicks } from '../../lib/geo/pickHistory';
import type { TripPoint } from '../../hooks/useRoutePlanner';
import { SwapText } from '../chrome/Ui';
import { useCopy } from '../copy';
import {
  COLORS,
  EASE,
  INNER_FILL,
  PAGE_X,
  PRESS,
  PRESS_T,
  SP,
  TYPE,
  bodyStyle,
  displayStyle,
} from '../theme';
import { CARD_SHADOW } from './colors';
import { ROUTE_COPY } from './copy';
import { StreetCity } from './StreetCity';

const MAX_RECENT = 2;
/** Closer than this to the start is where they already are, not somewhere to go. */
const HERE_KM = 0.3;

const plain = {
  border: 'none',
  cursor: 'pointer',
  touchAction: 'manipulation',
  WebkitTapHighlightColor: 'transparent',
} as const;
const clip = {
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
} as const;

export function RouteIntro({
  origin,
  destination,
  locating,
  comparing,
  leaving,
  searching,
  onLocate,
  onChooseStart,
  onChooseEnd,
  onPickEnd,
}: {
  origin: TripPoint | null;
  destination: TripPoint | null;
  locating: boolean;
  /** Both ends are known and the roads between them are being compared. */
  comparing: boolean;
  /** The routes are in: move into the streets and hand over to the map. */
  leaving: boolean;
  /** The card has turned into the search (TripSearch), which stands in its place. */
  searching: boolean;
  onLocate: () => void;
  onChooseStart: () => void;
  onChooseEnd: () => void;
  onPickEnd: (point: TripPoint) => void;
}) {
  const { lang } = useI18n();
  const t = useCopy(ROUTE_COPY);
  const reduce = !!useReducedMotion();
  const recent = useMemo(
    () =>
      readPicks()
        .filter((p) =>
          isWithinIndiaBounds({ lat: p.latitude, lng: p.longitude }),
        )
        .filter(
          (p) =>
            !origin ||
            distanceKm(p, { latitude: origin.lat, longitude: origin.lng }) >
              HERE_KM,
        )
        .slice(0, MAX_RECENT),
    [origin],
  );
  const needsEnd = !destination;
  const title = t(
    comparing ? 'comparing' : needsEnd ? 'setupTitle' : 'setupStartTitle',
  );

  return (
    <motion.div
      initial={false}
      animate={{ opacity: leaving ? 0 : 1 }}
      transition={{ duration: 0.45, ease: EASE, delay: leaving ? 0.16 : 0 }}
      {...(leaving ? { inert: '' as unknown as boolean } : {})}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 35,
        background: COLORS.white,
        overflow: 'hidden',
      }}
    >
      <motion.div
        animate={{ scale: leaving && !reduce ? 1.12 : 1 }}
        transition={{ duration: 0.7, ease: EASE }}
        style={{ position: 'absolute', inset: 0 }}
      >
        <StreetCity mood={comparing ? 'compare' : 'idle'} hasEnd={!needsEnd} />
      </motion.div>

      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          maxWidth: 'var(--vw-content-max, 520px)',
          marginInline: 'auto',
          boxSizing: 'border-box',
          padding: `0 ${SP.md}px calc(var(--vw-dock-inset, 112px) - 4px)`,
        }}
      >
        <motion.div
          initial={false}
          // Gone before the results come through, so their text never shows on top of this.
          animate={{
            opacity: leaving || searching ? 0 : 1,
            y: leaving && !reduce ? 24 : 0,
          }}
          transition={{ duration: 0.18, ease: EASE }}
          style={{
            padding: PAGE_X,
            borderRadius: 28,
            background: COLORS.white,
            boxShadow: CARD_SHADOW,
          }}
        >
          <h2
            aria-live="polite"
            style={{
              ...displayStyle(lang, 28, 600),
              lineHeight: lang === 'en' ? 1.15 : 1.4,
              margin: 0,
            }}
          >
            <SwapText id={title}>{title}</SwapText>
          </h2>
          <motion.button
            type="button"
            className="app-focus"
            aria-haspopup="dialog"
            aria-label={`${t('startAria')} ${origin?.name ?? t('whereFrom')}`}
            onClick={onChooseStart}
            disabled={comparing}
            whileTap={{ scale: PRESS }}
            transition={PRESS_T}
            style={{
              ...bodyStyle(lang, TYPE.body),
              ...plain,
              display: 'flex',
              alignItems: 'center',
              gap: SP.md,
              width: '100%',
              minHeight: 48,
              marginTop: SP.xs,
              padding: 0,
              background: 'transparent',
              color: COLORS.ink,
              textAlign: 'start',
            }}
          >
            <span
              aria-hidden="true"
              style={{
                flex: 'none',
                boxSizing: 'border-box',
                width: 14,
                height: 14,
                borderRadius: 14,
                border: `4px solid ${COLORS.ink}`,
              }}
            />
            <span style={{ ...clip, flex: 1 }}>
              {origin?.name ?? t('whereFrom')}
            </span>
            {!comparing && (
              <ChevronRight size={18} color={COLORS.ink2} aria-hidden="true" />
            )}
          </motion.button>
          {destination && (
            <div
              style={{
                ...bodyStyle(lang, TYPE.body),
                display: 'flex',
                alignItems: 'center',
                gap: SP.md,
                minHeight: 48,
                color: COLORS.ink,
                fontWeight: 600,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  flex: 'none',
                  width: 14,
                  height: 14,
                  borderRadius: 4,
                  background: COLORS.ink,
                }}
              />
              <span style={clip}>{destination.name}</span>
            </div>
          )}
          {!comparing && (
            <div style={{ marginTop: SP.sm }}>
              {needsEnd ? (
                <motion.button
                  type="button"
                  className="app-focus"
                  aria-haspopup="dialog"
                  onClick={onChooseEnd}
                  whileTap={{ scale: PRESS }}
                  transition={PRESS_T}
                  style={{
                    ...bodyStyle(lang, TYPE.bodyL),
                    ...plain,
                    display: 'flex',
                    alignItems: 'center',
                    gap: SP.md,
                    width: '100%',
                    minHeight: 58,
                    padding: '0 18px',
                    borderRadius: 20,
                    background: COLORS.ink,
                    color: COLORS.white,
                    fontWeight: 600,
                    textAlign: 'start',
                  }}
                >
                  <Search size={20} aria-hidden="true" />
                  {t('fieldTo')}
                </motion.button>
              ) : (
                <motion.button
                  type="button"
                  className="app-focus"
                  onClick={onLocate}
                  disabled={locating}
                  aria-busy={locating}
                  whileTap={{ scale: PRESS }}
                  transition={PRESS_T}
                  style={{
                    ...bodyStyle(lang, TYPE.bodyL),
                    ...plain,
                    display: 'flex',
                    alignItems: 'center',
                    gap: SP.md,
                    width: '100%',
                    minHeight: 58,
                    padding: '0 18px',
                    borderRadius: 20,
                    background: COLORS.ink,
                    color: COLORS.white,
                    fontWeight: 600,
                  }}
                >
                  <LocateFixed size={20} aria-hidden="true" />
                  {t(locating ? 'setupLocating' : 'setupLocate')}
                </motion.button>
              )}
              <div
                style={{
                  display: 'flex',
                  gap: SP.sm,
                  marginTop: recent.length && needsEnd ? SP.md : 0,
                }}
              >
                {needsEnd
                  ? recent.map((p) => (
                      <motion.button
                        key={p.id}
                        type="button"
                        className="app-focus"
                        onClick={() =>
                          onPickEnd({
                            name: p.name,
                            lat: p.latitude,
                            lng: p.longitude,
                          })
                        }
                        whileTap={{ scale: PRESS }}
                        transition={PRESS_T}
                        style={{
                          ...bodyStyle(lang, TYPE.body),
                          ...plain,
                          display: 'flex',
                          alignItems: 'center',
                          gap: SP.sm,
                          minWidth: 0,
                          // A long name gives way first, so a short one beside it stays whole.
                          flexShrink: p.name.length > 14 ? 1 : 0,
                          minHeight: 44,
                          padding: '0 14px',
                          borderRadius: 14,
                          background: INNER_FILL,
                          color: COLORS.ink,
                          fontWeight: 500,
                        }}
                      >
                        <Clock3
                          size={16}
                          color={COLORS.ink2}
                          style={{ flexShrink: 0 }}
                          aria-hidden="true"
                        />
                        <span style={clip}>{p.name}</span>
                      </motion.button>
                    ))
                  : null}
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}
