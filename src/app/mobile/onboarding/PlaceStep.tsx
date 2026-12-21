/** Step 3. The shared PlaceSearch embedded inline (GPS, search, saved places); the line under the title becomes the chosen place with its live AQI. */
import { useCallback, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MapPin } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import { findDuplicatePlace, usePlaces } from '../../context/PlacesContext';
import { placeFromPick } from '../lib/newPlace';
import type { SavedPlace } from '../../data/profile';
import { SYS } from '../pigments';
import { bandOf, placeTitle } from '../helpers';
import { Card, SwapText } from '../chrome/Ui';
import { FLAT } from '../you/surface';
import { useCopy } from '../copy';
import { DUR, EASE, INNER_FILL, SP, TYPE, COLORS, bodyStyle } from '../theme';
import { PlaceSearch, type PlaceSearchProps } from '../search/PlaceSearch';
import { ONB } from './copy';
import type { LiveReading } from './LiveAir';
import { StepHeader } from './parts';
import { COLOR_T, type Tone } from './tone';

/** The chosen place and, only when a real live reading exists, its AQI band. Never a made-up number. */
function Picked({
  place,
  live,
  tone,
}: {
  place: SavedPlace;
  live: LiveReading | null;
  tone: Tone;
}) {
  const { s, lang } = useI18n();
  const mine = live && live.placeId === place.id ? live : null;
  const band = mine?.aqi != null ? bandOf(mine.aqi) : null;
  const { gps, title, detail } = placeTitle(place, s);
  const name = gps && detail ? `${title} · ${detail}` : title;
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: SP.sm + 'px ' + SP.md + 'px',
        minHeight: 32,
      }}
    >
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: SP.sm,
          minWidth: 0,
        }}
      >
        <MapPin
          size={18}
          color={COLORS.accent}
          aria-hidden="true"
          style={{ flexShrink: 0 }}
        />
        <span
          style={{
            ...bodyStyle(lang, 20),
            fontWeight: 600,
            color: tone.ink,
            textShadow: tone.shadow,
            transition: COLOR_T,
            minWidth: 0,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {name}
        </span>
      </span>
      <AnimatePresence mode="popLayout" initial={false}>
        {band && mine?.aqi != null ? (
          <motion.span
            key="chip"
            initial={{ opacity: 0, y: 4 }}
            animate={{
              opacity: 1,
              y: 0,
              transition: { duration: DUR.swapIn, ease: EASE },
            }}
            exit={{
              opacity: 0,
              transition: { duration: DUR.swapOut, ease: EASE },
            }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: SP.sm,
                ...bodyStyle(lang, TYPE.body),
                fontWeight: 600,
                color: tone.ink,
                textShadow: tone.shadow,
                transition: COLOR_T,
                whiteSpace: 'nowrap',
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 8,
                  background: SYS[band.hue],
                  flexShrink: 0,
                }}
              />
              {s('yoAqiN', { n: mine.aqi })} · {s(band.label)}
            </span>
          </motion.span>
        ) : mine?.loading ? (
          <motion.span
            key="load"
            role="status"
            aria-busy="true"
            aria-label={s('loading')}
            initial={{ opacity: 0 }}
            animate={{
              opacity: 1,
              transition: { duration: DUR.swapIn, ease: EASE },
            }}
            exit={{
              opacity: 0,
              transition: { duration: DUR.swapOut, ease: EASE },
            }}
            style={{
              width: 132,
              height: 28,
              borderRadius: 14,
              background: INNER_FILL,
            }}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export function PlaceStep({
  tone,
  headingRef,
  compact,
  boxH,
  picked,
  live,
  onPicked,
}: {
  tone: Tone;
  headingRef: (el: HTMLHeadingElement | null) => void;
  compact: boolean;
  boxH: number;
  picked: SavedPlace | null;
  live: LiveReading | null;
  onPicked: (p: SavedPlace) => void;
}) {
  const { s, lang } = useI18n();
  const t = useCopy(ONB);
  const { places, setActivePlaceId, addAndActivate } = usePlaces();
  const [note, setNote] = useState<string | null>(null);

  const handlePick: PlaceSearchProps['onPick'] = (pt, meta) => {
    const spot = { latitude: pt.lat, longitude: pt.lng };
    const existing = findDuplicatePlace(places, spot);
    let place: SavedPlace | null = null;
    if (meta.fromSaved && existing) {
      setActivePlaceId(existing.id);
      place = existing;
    } else {
      place = addAndActivate(placeFromPick(pt, meta));
    }
    if (!place) {
      setNote(t('placeFail'));
      return;
    }
    setNote(null);
    onPicked(place);
    (document.activeElement as HTMLElement | null)?.blur?.();
  };

  // PlaceSearch may keep its callback in an effect or a memo: hand it one that never changes.
  const pickRef = useRef(handlePick);
  pickRef.current = handlePick;
  const stablePick = useCallback<PlaceSearchProps['onPick']>(
    (pt, meta) => pickRef.current(pt, meta),
    [],
  );

  const dense = compact && boxH < 340;
  const slot = picked ? (
    <Picked place={picked} live={live} tone={tone} />
  ) : compact ? undefined : (
    t('placeSub')
  );
  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        minHeight: 0,
      }}
    >
      <div style={{ flexShrink: 0 }}>
        <StepHeader
          title={s('v3PlaceTitle')}
          tone={tone}
          headingRef={headingRef}
          hidden={dense}
          subtitle={
            slot != null ? (
              <SwapText id={picked ? 'picked-' + picked.id : 'sub'}>
                {slot}
              </SwapText>
            ) : undefined
          }
          subtitleMinHeight={
            compact && !picked
              ? undefined
              : Math.round(TYPE.body * (lang === 'en' ? 1.5 : 1.65) * 2)
          }
        />
      </div>
      <Card
        style={{
          flex: '0 1 auto',
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          marginTop: dense ? 0 : SP.lg,
          padding: `${SP.lg}px 0 0`,
          ...FLAT,
        }}
      >
        <PlaceSearch mode="inline" onPick={stablePick} />
      </Card>
      <AnimatePresence initial={false}>
        {note && (
          <motion.p
            key="note"
            role="status"
            initial={{ opacity: 0 }}
            animate={{
              opacity: 1,
              transition: { duration: DUR.swapIn, ease: EASE },
            }}
            exit={{
              opacity: 0,
              transition: { duration: DUR.swapOut, ease: EASE },
            }}
            style={{
              ...bodyStyle(lang, TYPE.caption),
              color: COLORS.ink2,
              margin: SP.md + 'px 0 0',
              flexShrink: 0,
            }}
          >
            {note}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
