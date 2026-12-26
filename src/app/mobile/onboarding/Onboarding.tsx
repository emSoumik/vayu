/** First run: one screen. The sky, a ribbon of air, one line and one button. A tap on "Use my location" names the place, the sky takes its
 * air's colour and Today opens. Everything else (theme, alerts, units) has a good default and lives in You.
 * Gated by ONBOARDED_KEY; ?onboard=1 replays. */
import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Languages } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import { langInfo } from '../../i18n/catalog';
import { findDuplicatePlace, usePlaces } from '../../context/PlacesContext';
import type { SavedPlace } from '../../data/profile';
import { fetchIpCity, ipCityToPlace, type IpCity } from '../../lib/geo/ipCity';
import { rememberFix } from '../../lib/geo/lastFix';
import { reverseLocality } from '../../lib/geo/places';
import {
  currentPosition,
  isApproximate,
  nameForFix,
} from '../../lib/geo/position';
import { isGeolocationInsecure } from '../../lib/geo/useGeolocation';
import { deviceTimeZone } from '../../lib/air/time';
import { useCopy } from '../copy';
import { HORIZON, HORIZON_NEUTRAL, mixOk } from '../chrome/skyPalette';
import { SwapText } from '../chrome/Ui';
import { placeTitle } from '../helpers';
import { placeFromPick } from '../lib/newPlace';
import { ONBOARDED_KEY } from '../onboardingKey';
import type { PlacePickMeta } from '../search/PlaceSearch';
import {
  COLORS,
  EASE,
  PAGE_X,
  PRESS,
  PRESS_T,
  SP,
  TYPE,
  bandIndex,
  bodyStyle,
  displayStyle,
} from '../theme';
import { AirThreads } from './AirThreads';
import { ONB } from './copy';
import { LiveAir, type LiveReading } from './LiveAir';
import { COLOR_T, useTone } from './tone';

const loadChooser = () =>
  import('../search/PlaceChooser').then((m) => ({ default: m.PlaceChooser }));
const PlaceChooser = lazy(loadChooser);
const LanguageManagerSheet = lazy(() =>
  import('../you/LanguageSheet').then((m) => ({
    default: m.LanguageManagerSheet,
  })),
);

type Phase = 'idle' | 'locating' | 'found' | 'denied' | 'lost';

/** How long the place's name stays before Today opens: from its reading, and at most from the name itself. */
const HOLD_MS = 900;
const HOLD_MAX_MS = 2000;

/** The folds take the sky's own hue, a step deeper. */
const foldShade = (aqi: number | null, dark: boolean) =>
  dark
    ? '#FFFFFF'
    : mixOk(
        (aqi == null ? HORIZON_NEUTRAL : HORIZON[bandIndex(aqi)]).day,
        COLORS.ink,
        0.18,
      );

const shownName = (
  place: SavedPlace,
  s: Parameters<typeof placeTitle>[1],
): string => {
  const { title, detail } = placeTitle(place, s);
  return detail || title;
};

/** A line that arrives word by word, each coming into focus. */
function Words({ text, delay = 0 }: { text: string; delay?: number }) {
  const reduce = !!useReducedMotion();
  return (
    <span aria-hidden="true">
      {text.split(' ').map((word, i) => (
        <motion.span
          key={i}
          initial={
            reduce ? { opacity: 0 } : { opacity: 0, y: 8, filter: 'blur(8px)' }
          }
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.7, ease: EASE, delay: delay + i * 0.07 }}
          style={{ display: 'inline-block', whiteSpace: 'pre' }}
        >
          {word}{' '}
        </motion.span>
      ))}
    </span>
  );
}

const PLAIN: CSSProperties = {
  minHeight: 44,
  minWidth: 44,
  padding: 0,
  border: 'none',
  background: 'transparent',
  fontWeight: 600,
  cursor: 'pointer',
  touchAction: 'manipulation',
  WebkitTapHighlightColor: 'transparent',
};

export function Onboarding({
  onDone,
  onAqi,
}: {
  onDone: () => void;
  onAqi: (aqi: number | null) => void;
}) {
  const { s, lang } = useI18n();
  const t = useCopy(ONB);
  const reduce = !!useReducedMotion();
  const { places, setActivePlaceId, addAndActivate } = usePlaces();
  const [phase, setPhase] = useState<Phase>('idle');
  const [place, setPlace] = useState<SavedPlace | null>(null);
  const [live, setLive] = useState<LiveReading | null>(null);
  const [city, setCity] = useState<IpCity | null>(null);
  const [sheet, setSheet] = useState<'place' | 'language' | null>(null);
  /** Sheets load on first use and stay mounted, so they can animate out. */
  const [used, setUsed] = useState({ place: false, language: false });
  const open = (which: 'place' | 'language') => {
    setUsed((u) => ({ ...u, [which]: true }));
    setSheet(which);
  };
  /** Counts attempts, so a location that arrives after another choice was made is dropped. */
  const run = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    void fetchIpCity(controller.signal).then(setCity);
    return () => {
      controller.abort();
      run.current += 1;
    };
  }, []);

  const aqi = place && live?.placeId === place.id ? live.aqi : null;
  useEffect(() => onAqi(aqi), [aqi, onAqi]);
  const tone = useTone(aqi);

  const finish = useCallback(() => {
    try {
      window.localStorage.setItem(ONBOARDED_KEY, '1');
    } catch {
      /* private mode */
    }
    onDone();
  }, [onDone]);

  const settle = useCallback((next: SavedPlace | null) => {
    run.current += 1;
    setSheet(null);
    setPlace(next);
    setPhase(next ? 'found' : 'lost');
  }, []);

  // Today opens once the place's reading is in and has been seen, or without it if it is slow.
  const settled = phase === 'found';
  const read = settled && !!live && !live.loading;
  useEffect(() => {
    if (!settled) return;
    const id = window.setTimeout(finish, HOLD_MAX_MS);
    return () => window.clearTimeout(id);
  }, [settled, finish]);
  useEffect(() => {
    if (!read) return;
    const id = window.setTimeout(finish, HOLD_MS);
    return () => window.clearTimeout(id);
  }, [read, finish]);

  const findMe = async () => {
    const mine = ++run.current;
    setPhase('locating');
    const found = isGeolocationInsecure()
      ? ({ ok: false, error: null } as const)
      : await currentPosition();
    if (mine !== run.current) return;
    if (!found.ok) {
      const refused =
        found.error?.code === 1 && !isGeolocationInsecure(found.error);
      setPhase(refused ? 'denied' : 'lost');
      return;
    }
    const { fix } = found;
    rememberFix(fix);
    const here = await reverseLocality(fix.latitude, fix.longitude, {
      lang,
      timeoutMs: 1800,
    });
    if (mine !== run.current) return;
    const approximate = isApproximate(fix);
    const spot = here ? nameForFix(here, approximate) : null;
    settle(
      addAndActivate(
        placeFromPick(
          { lat: fix.latitude, lng: fix.longitude },
          {
            name: spot?.name ?? s('myLocation'),
            area: spot?.area,
            timeZone: deviceTimeZone(),
            fromGps: true,
            approximate,
          },
        ),
      ),
    );
  };

  const choose = () => open('place');
  const startInCity = () => city && settle(addAndActivate(ipCityToPlace(city)));
  const onPick = (point: { lat: number; lng: number }, meta: PlacePickMeta) => {
    const saved = meta.fromSaved
      ? findDuplicatePlace(places, {
          latitude: point.lat,
          longitude: point.lng,
        })
      : undefined;
    if (saved) setActivePlaceId(saved.id);
    settle(saved ?? addAndActivate(placeFromPick(point, meta)));
  };

  const failed = phase === 'denied' || phase === 'lost';
  const primary = failed
    ? city
      ? { label: t('startIn', { city: city.city }), run: startInCity }
      : { label: t('choose'), run: choose }
    : { label: s('locUseMine'), run: () => void findMe() };
  const secondary =
    failed && !city
      ? phase === 'lost'
        ? { label: t('retry'), run: () => void findMe() }
        : null
      : { label: t('choose'), run: choose };

  const title =
    phase === 'found' && place
      ? shownName(place, s)
      : phase === 'locating'
        ? t('finding')
        : phase === 'denied'
          ? t('denied')
          : phase === 'lost'
            ? t('lost')
            : t('value');
  // No reading here: Today may lead with a station, and two different numbers a second apart would read as a mistake. The sky carries it.
  const sub =
    phase === 'locating'
      ? null
      : phase !== 'found'
        ? t(phase === 'idle' ? 'approx' : `${phase}Sub`)
        : place?.approximate
          ? t('near')
          : place?.fromGps
            ? s('myLocation')
            : null;

  const appear = (delay: number) =>
    ({
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      transition: { duration: 0.6, ease: EASE, delay },
    }) as const;
  const busy = phase === 'locating';

  return (
    <motion.div
      className="vy-onboarding"
      data-app-content=""
      initial={false}
      exit={{ opacity: 0, transition: { duration: 0.45, ease: EASE } }}
      style={{ position: 'absolute', inset: 0, zIndex: 50 }}
    >
      {place && <LiveAir key={place.id} place={place} onChange={setLive} />}
      <AirThreads
        mood={busy ? 'gather' : settled ? 'open' : 'idle'}
        shade={foldShade(aqi, tone.ink === '#FFFFFF')}
      />
      <div
        style={{
          position: 'relative',
          height: '100%',
          maxWidth: 'var(--vw-content-max, 520px)',
          marginInline: 'auto',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          padding: `var(--vw-top) var(--vw-page-x, ${PAGE_X}px) calc(var(--vw-edge-bottom, 12px) + 12px)`,
        }}
      >
        <motion.header
          {...appear(0.3)}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            minHeight: 44,
            color: tone.ink,
            textShadow: tone.shadow,
            transition: COLOR_T,
          }}
        >
          <motion.button
            type="button"
            className="app-focus"
            aria-label={t('language', { name: langInfo(lang)?.native ?? lang })}
            aria-haspopup="dialog"
            onClick={() => open('language')}
            whileTap={{ scale: PRESS }}
            transition={PRESS_T}
            style={{
              ...bodyStyle(lang, TYPE.body),
              ...PLAIN,
              color: 'inherit',
              display: 'inline-flex',
              alignItems: 'center',
              gap: SP.sm,
            }}
          >
            <Languages size={18} strokeWidth={1.9} aria-hidden="true" />
            {langInfo(lang)?.native ?? lang}
          </motion.button>
          <motion.button
            type="button"
            className="app-focus"
            aria-label={t('skipAria')}
            onClick={finish}
            whileTap={{ scale: PRESS }}
            transition={PRESS_T}
            style={{
              ...bodyStyle(lang, TYPE.body),
              ...PLAIN,
              color: 'inherit',
              textAlign: 'end',
            }}
          >
            {t('skip')}
          </motion.button>
        </motion.header>

        <div style={{ flex: 1 }} />

        <div
          aria-live="polite"
          style={{
            minHeight: lang === 'en' ? 124 : 148,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            textAlign: 'center',
          }}
        >
          <AnimatePresence mode="wait" initial>
            <motion.div
              key={`${phase}|${title}`}
              exit={{
                opacity: 0,
                ...(reduce ? {} : { filter: 'blur(6px)' }),
                transition: { duration: 0.2, ease: EASE },
              }}
            >
              <h1
                aria-label={title}
                style={{
                  ...displayStyle(lang, 34, 500),
                  fontSize: 'clamp(28px, 8.8cqi, 36px)',
                  lineHeight: lang === 'en' ? 1.12 : 1.35,
                  margin: '0 auto',
                  maxWidth: '10.5em',
                  textWrap: 'balance',
                  overflowWrap: 'anywhere',
                }}
              >
                <Words text={title} delay={phase === 'idle' ? 0.45 : 0} />
              </h1>
              <div
                style={{
                  ...bodyStyle(lang, TYPE.bodyL),
                  color: COLORS.ink2,
                  minHeight: 28,
                  marginTop: SP.sm,
                }}
              >
                {sub && (
                  <motion.div {...appear(phase === 'idle' ? 0.95 : 0.15)}>
                    {sub}
                  </motion.div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: settled ? 0 : 1 }}
          transition={{
            duration: settled ? 0.25 : 0.6,
            ease: EASE,
            delay: phase === 'idle' ? 0.6 : 0,
          }}
          {...(settled ? { inert: '' as unknown as boolean } : {})}
          style={{ marginTop: SP.xl, display: 'grid', gap: SP.xs }}
        >
          <motion.button
            type="button"
            className="app-focus"
            onClick={primary.run}
            disabled={busy}
            aria-busy={busy}
            whileTap={{ scale: PRESS }}
            animate={{ opacity: busy ? 0 : 1 }}
            transition={PRESS_T}
            style={{
              ...bodyStyle(lang, TYPE.bodyL),
              width: '100%',
              minHeight: 56,
              padding: `0 ${SP.xl}px`,
              border: 'none',
              borderRadius: 28,
              background: COLORS.ink,
              color: COLORS.white,
              fontWeight: 600,
              cursor: busy ? 'default' : 'pointer',
              touchAction: 'manipulation',
              WebkitTapHighlightColor: 'transparent',
            }}
          >
            <SwapText id={primary.label}>{primary.label}</SwapText>
          </motion.button>
          <motion.button
            type="button"
            className="app-focus"
            onClick={secondary?.run}
            onPointerDown={() => void loadChooser().catch(() => {})}
            disabled={!secondary}
            whileTap={{ scale: PRESS }}
            transition={PRESS_T}
            style={{
              ...bodyStyle(lang, TYPE.body),
              ...PLAIN,
              visibility: secondary ? 'visible' : 'hidden',
            }}
          >
            {secondary?.label ?? t('choose')}
          </motion.button>
        </motion.div>
      </div>
      <Suspense fallback={null}>
        {used.place && (
          <PlaceChooser
            open={sheet === 'place'}
            dock={false}
            title={t('choose')}
            onPick={onPick}
            onClose={() => setSheet(null)}
          />
        )}
        {used.language && (
          <LanguageManagerSheet
            open={sheet === 'language'}
            onClose={() => setSheet(null)}
          />
        )}
      </Suspense>
    </motion.div>
  );
}
