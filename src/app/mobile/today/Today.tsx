/** Today. One vertical scroll on the sky: place row, hour arc, the number and its level, a paragraph that follows the day, the day in a few large lines that turn the sky, then Cleanest, the chart and what is in the air. */
import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAirQuality } from '../../hooks/useAirQuality';
import { useDayTimeline } from '../../hooks/useDayTimeline';
import { useAirSeries } from '../../hooks/useAirSeries';
import { useStation } from '../../hooks/useStation';
import {
  buildSeriesView,
  type SeriesPoint,
  type SeriesRange,
} from '../../lib/air/airSeries';
import { isSameLocalDay, localHour } from '../../lib/air/time';
import { findDuplicatePlace, usePlaces } from '../../context/PlacesContext';
import { useI18n } from '../../i18n/useI18n';
import { placeFromPick } from '../lib/newPlace';
import { areaName, provenanceOf } from '../lib/summary';
import { PlacePill } from './PlacePill';
import { useNameHere } from './useNameHere';
import { Overlay } from '../chrome/Tray';
import { bandOf, hourLabel, placeLabel } from '../helpers';
import { Glass, GlassPill } from '../chrome/Glass';
import { AqiScale, RollingNumber, ScreenScroll } from '../chrome/Ui';
import { BandPill } from '../chrome/BandPill';
import { HourDial } from './HourDial';
import { PullRefresh } from './PullRefresh';
import { aheadOf, composeHeadline } from './headline';
import { TodayBottom } from './sections/TodaySections';
import { FreshnessLine, FreshnessSheet, type Fresh } from './Freshness';
import { StationCard } from './StationCard';
import { stationLead } from './stationLead';
import { STATION_COPY } from './stationText';
import { useCopy } from '../copy';
import { isBuiltInLang } from '../../i18n/catalog';
import { DAY_COPY, PARA } from './day/copy';
import { DayAhead } from './day/DayAhead';
import { DayParagraph } from './day/DayParagraph';
import { dayPlan } from './day/plan';
import { useMinute } from './day/useMinute';
import { useSettled } from './day/useSettled';
import { paragraph, usefulLine } from './day/words';
import { airOutAt, bestTimeOf } from './sections/bestWindow';
import {
  DUR,
  EASE,
  INNER_FILL,
  PAGE_X,
  PRESS,
  PRESS_T,
  SP,
  TYPE,
  COLORS,
  Z,
  bandIndex,
  bodyStyle,
  displayStyle,
} from '../theme';
import { arcText, skyText } from '../chrome/skyPalette';
import { useHomeTheme } from '../themes/store';
import { releaseTodayScroll, trackTodayScroll } from '../chrome/skyScroll';
import { useWarmPlaces } from './warmPlaces';
import {
  glideSkyHour,
  hourIn,
  setSkyHour,
  setSkyLook,
  useSkyHour,
} from '../chrome/skyClock';

const PlaceChooser = lazy(() =>
  import('../search/PlaceChooser').then((m) => ({ default: m.PlaceChooser })),
);
import { srOnly } from '../chrome/srOnly';

/** Set after the first Today mount of the app session: later visits rely on the tab wrapper's transition alone. */
let landed = false;

/** First-landing entrance: fade up, staggered by block. */
function Block({
  i,
  children,
  style,
}: {
  i: number;
  children: ReactNode;
  style?: CSSProperties;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce || landed ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DUR.section, ease: EASE, delay: i * DUR.stagger }}
      style={{ padding: `0 var(--vw-page-x, ${PAGE_X}px)`, ...style }}
    >
      {children}
    </motion.div>
  );
}

const Skel = ({
  h,
  w = '100%',
  r = 12,
  style,
}: {
  h: number;
  w?: number | string;
  r?: number;
  style?: CSSProperties;
}) => (
  <div
    aria-hidden="true"
    style={{
      height: h,
      width: w,
      borderRadius: r,
      background: INNER_FILL,
      ...style,
    }}
  />
);

export function Today({
  onAqi,
  onOpenTrends,
  active = true,
}: {
  onAqi: (aqi: number | null) => void;
  onOpenTrends?: () => void;
  active?: boolean;
}) {
  const skyStyle = useHomeTheme();
  const { s, lang, packRevision } = useI18n();
  const reduce = useReducedMotion();
  const { places, activePlace, setActivePlaceId, addAndActivate, removePlace } =
    usePlaces();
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
  useEffect(() => releaseTodayScroll, []);
  useNameHere();
  const { id, name, latitude, longitude, area, timeZone } = activePlace;
  useWarmPlaces(places, id);
  const location = useMemo(
    () => ({ id, name, latitude, longitude, timeZone }),
    [id, name, latitude, longitude, timeZone],
  );
  const air = useAirQuality(location);
  const stationState = useStation(location);
  const refreshStation = stationState.refresh;
  const refreshAir = air.refresh;
  const refreshAll = useCallback(() => {
    refreshAir();
    refreshStation();
  }, [refreshAir, refreshStation]);
  const day = useDayTimeline(location);
  const [chooser, setChooser] = useState(false);
  const [chooserMounted, setChooserMounted] = useState(false);
  const openChooser = useCallback(() => {
    setChooserMounted(true);
    setChooser(true);
  }, []);
  const [scrub, setScrub] = useState<number | null>(null);
  // Another place always opens on Now, never on the hour last looked at.
  const [scrubPlace, setScrubPlace] = useState(id);
  if (scrubPlace !== id) {
    setScrubPlace(id);
    setScrub(null);
  }
  const [freshOpen, setFreshOpen] = useState(false);
  const [range, setRange] = useState<SeriesRange>('day');
  const seriesState = useAirSeries(location);
  const view = useMemo(
    () =>
      seriesState.status === 'available'
        ? buildSeriesView(seriesState.series, range, new Date())
        : null,
    [seriesState, range],
  );

  // useAirQuality keeps the previous place's result while the next loads: never show it as this place's.
  const loc = air.result?.reading.location;
  const sameSpot =
    !!loc &&
    Math.abs(loc.latitude - latitude) < 1e-6 &&
    Math.abs(loc.longitude - longitude) < 1e-6;
  const reading = sameSpot ? air.reading : null;
  // "Now" is the place's hour, not the device's (a Bengaluru phone looking at London).
  const minuteKey = useMinute(active);
  const nowHour = useMemo(
    () => localHour(minuteKey * 60_000, day.timeZone),
    [minuteKey, day.timeZone],
  );
  const devAqi = useMemo(() => {
    if (!import.meta.env.DEV) return null;
    const q = new URLSearchParams(window.location.search);
    const n = Number(q.get('aqi'));
    return q.has('aqi') && Number.isFinite(n) ? n : null;
  }, []);
  const kind = reading ? provenanceOf(reading) : 'modelled';
  // The official station leads only beside a live modelled reading, and never as a stand-in for demo, cached or offline data.
  const station = kind === 'modelled' && reading ? stationState.station : null;
  const stationNow = stationLead({
    station,
    lead: stationState.lead,
    model: reading?.aqi ?? null,
    live: !!reading && kind === 'modelled',
  });
  // One truth for "now": the dev override, the leading station, or the live model reading, not the timeline's current-hour slot.
  const nowAqi = devAqi ?? stationNow.aqi ?? reading?.aqi ?? null;
  const timeline = useMemo(() => {
    const tl = day.status === 'available' ? day.timeline : null;
    if (!tl || nowAqi == null) return tl;
    return {
      ...tl,
      slots: tl.slots.map((sl, i) =>
        i === nowHour ? { ...sl, aqi: Math.round(nowAqi) } : sl,
      ),
    };
  }, [day, nowAqi, nowHour]);
  const shown = scrub != null ? (timeline?.slots[scrub]?.aqi ?? null) : nowAqi;
  const live = !!reading || devAqi != null;
  useEffect(
    () => onAqi(live || scrub != null ? shown : null),
    [live, scrub, shown, onAqi],
  );
  useEffect(() => {
    landed = true;
  }, []);
  const rd = air.result?.reading;
  const seriesZone =
    seriesState.status === 'available' ? seriesState.series.timeZone : null;
  const hasForecast = seriesState.status === 'available';
  const fresh: Fresh = useMemo(
    () => ({
      kind,
      fetchedAt: rd?.fetchedAt ?? null,
      readingAt: rd?.modelledAt ?? null,
      source: reading?.source ?? '',
      locationLabel: areaName(area, placeLabel(name, s)),
      timeZone: seriesZone,
      hasForecast,
      station: station
        ? {
            name: station.name,
            distanceKm: station.distanceKm,
            measuredAt: station.measuredAt,
            leading: stationNow.aqi != null,
            indiaAqi: station.indiaAqi,
          }
        : null,
      pmNow: reading?.pollutants.find((p) => p.id === 'pm25')?.value ?? null,
    }),
    [
      kind,
      rd?.fetchedAt,
      rd?.modelledAt,
      reading?.source,
      reading?.pollutants,
      area,
      name,
      s,
      seriesZone,
      hasForecast,
      station,
      stationNow.aqi,
    ],
  );
  const place = areaName(area, placeLabel(name, s));
  const band = shown != null ? bandOf(shown) : null;
  const select = useCallback(
    (h: number) => setScrub(h === nowHour ? null : h),
    [nowHour],
  );
  const selectToday = useCallback(
    (h: number | null) => setScrub(h == null || h === nowHour ? null : h),
    [nowHour],
  );
  // Chart hold -> hero: only points that fall on the place's today drive the hero.
  const onScrubPoint = useCallback(
    (p: SeriesPoint | null) => {
      if (!p) return;
      if (!isSameLocalDay(p.t, Date.now(), day.timeZone)) return;
      const h = localHour(p.t, day.timeZone);
      setScrub(h === localHour(Date.now(), day.timeZone) ? null : h);
    },
    [day.timeZone],
  );
  const pols = reading?.pollutants ?? null;
  const activeSeries =
    seriesState.status === 'available' ? seriesState.series : null;
  const selectedHour = scrub ?? nowHour;
  const nowMs = minuteKey * 60_000;
  const isPastScrub = scrub != null && scrub < nowHour;
  // A station that disagrees with the model gets a headline with no forecast and no modelled pollutant, so it never says "rising to 120" or blames ozone beside a measured 180.
  const quiet = stationNow.disagree;
  const ahead = useMemo(
    () =>
      isPastScrub || quiet
        ? []
        : aheadOf(
            activeSeries,
            timeline?.slots ?? null,
            selectedHour,
            nowMs,
            day.timeZone,
          ),
    [
      isPastScrub,
      quiet,
      activeSeries,
      timeline,
      selectedHour,
      nowMs,
      day.timeZone,
    ],
  );
  const { lead, detail } = useMemo(
    () =>
      composeHeadline({
        aqi: shown,
        scrub,
        nowHour,
        nowAqi,
        place,
        ahead,
        lang,
        s,
        hourLabel: (h) => hourLabel(h, lang),
        series: quiet ? null : activeSeries,
        slots: quiet ? null : (timeline?.slots ?? null),
        pollutants: quiet ? null : pols,
        nowMs,
        timeZone: day.timeZone,
      }),
    // packRevision ensures the Today headline refreshes as soon as a pack or background batch finishes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      shown,
      scrub,
      nowHour,
      nowAqi,
      place,
      ahead,
      lang,
      s,
      activeSeries,
      timeline,
      quiet,
      pols,
      nowMs,
      day.timeZone,
      packRevision,
    ],
  );

  // The day in stretches, from the same modelled series as Cleanest and the chart. A leading station is a 24-hour average, so its number never replaces the model's hour here.
  const modelNow = stationNow.aqi == null ? nowAqi : null;
  const plan = useMemo(
    () =>
      dayPlan({
        series: activeSeries,
        nowMs,
        timeZone: day.timeZone,
        nowAqi: modelNow,
      }),
    [activeSeries, nowMs, day.timeZone, modelNow],
  );
  const para = useCopy(PARA);
  const dayCopy = useCopy(DAY_COPY);
  const text = useMemo(() => {
    if (!live && scrub == null) return null;
    // The paragraph is written by hand in English and Hindi; a downloaded language keeps the headline its pack has native words for.
    if (shown == null || !isBuiltInLang(lang))
      return detail ? `*${lead}* ${detail}` : `*${lead}*`;
    return paragraph({
      plan: quiet ? null : plan,
      aqi: shown,
      nowAqi,
      nowHour,
      scrub,
      place,
      p: para,
      d: dayCopy,
      label: (h) => hourLabel(h, lang),
    });
  }, [
    live,
    scrub,
    shown,
    lang,
    detail,
    lead,
    quiet,
    plan,
    nowAqi,
    nowHour,
    place,
    para,
    dayCopy,
  ]);
  // While a finger moves through the hours the words wait for it to rest.
  const calmText = useSettled(text, scrub != null ? 160 : 0);
  const useful =
    kind !== 'modelled' || devAqi != null || !plan
      ? null
      : quiet && stationNow.aqi != null && reading?.aqi != null
        ? dayCopy(
            reading.aqi < stationNow.aqi ? 'forecastLower' : 'forecastHigher',
          )
        : usefulLine(plan, nowMs, dayCopy);
  const airOut = useMemo(() => {
    const best = bestTimeOf(
      seriesState,
      range === 'day' ? view : null,
      new Date(nowMs),
    );
    const at = airOutAt(best);
    return at != null && best.kind === 'window'
      ? hourLabel(localHour(at, best.timeZone), lang)
      : null;
  }, [seriesState, range, view, nowMs, lang]);

  // The sky's text colours reach everything on it (the hero, the dial, the header and the pull indicator) through these variables.
  // Horizon paints the hour: the place's local time, or the hour being scrubbed.
  const scrubHour = scrub;
  // A line of the day being told turns the sky to its own middle hour and its heaviest air.
  const [look, setLook] = useState<number | null>(null);
  const told = look == null ? null : (plan?.stretches[look] ?? null);
  const toldAqi = told?.peak ?? null;
  const toldHour = told ? (told.from + told.to) / 2 : null;
  useEffect(() => setSkyLook(toldAqi), [toldAqi]);
  useEffect(() => () => setSkyLook(null), []);
  const wasTold = useRef(false);
  useEffect(() => {
    const back = wasTold.current && scrubHour == null;
    wasTold.current = toldHour != null;
    if (toldHour != null) return glideSkyHour(toldHour);
    if (back) return glideSkyHour(hourIn(Date.now(), day.timeZone));
    setSkyHour(
      scrubHour != null
        ? scrubHour + 0.5
        : hourIn(minuteKey * 60_000, day.timeZone),
    );
  }, [scrubHour, minuteKey, day.timeZone, toldHour]);
  const skyHour = useSkyHour();
  const primarySkyText = skyText(toldAqi ?? shown, skyStyle, skyHour);
  const headerArcText = arcText(toldAqi ?? shown, skyStyle, skyHour);
  const skyColours = {
    ['--sky-text' as string]: primarySkyText,
    ['--sky-glow' as string]:
      primarySkyText === '#FFFFFF' ? '0 1px 24px rgba(16,30,70,0.18)' : 'none',
    ['--sky-shadow' as string]:
      headerArcText === '#FFFFFF' ? '0 1px 2px rgba(10,25,60,0.35)' : 'none',
    ['--arc-text' as string]: headerArcText,
  } as CSSProperties;

  // By day the lines say what the paragraph would. It stays for a steady day, a station that disagrees, the evening's look back, and languages the lines are not written in.
  const dayTold =
    !!plan &&
    !quiet &&
    plan.phase === 'day' &&
    plan.stretches.length > 1 &&
    isBuiltInLang(lang);

  const st = useCopy(STATION_COPY);
  // A leading station makes the number a 24-hour average: say so. India's own figure and the model's PM2.5 for this hour are in the sheet behind the line.
  const official =
    station && stationNow.aqi != null && devAqi == null ? station : null;
  const hero = (
    <div
      style={{
        padding: `0 var(--vw-page-x, ${PAGE_X}px)`,
        textAlign: 'center',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'center', minHeight: 96 }}>
        <RollingNumber
          fast={scrub != null}
          value={live || scrub != null ? shown : null}
          ariaLabel={
            shown != null ? `AQI ${Math.round(shown)}` : s('airNoValue')
          }
          style={{
            ...displayStyle(lang, 100, 500),
            fontSize: 'clamp(72px, min(25cqi, 12.5cqh), 106px)',
            color: 'var(--sky-text)',
            textShadow: 'var(--sky-glow)',
            transition: 'color 400ms cubic-bezier(0.23,1,0.32,1)',
          }}
        />
      </div>
      <div
        style={{
          ...bodyStyle(lang, TYPE.caption),
          fontWeight: 600,
          letterSpacing: '0.14em',
          color: 'var(--sky-text)',
          textShadow: 'var(--sky-shadow)',
          opacity: 0.92,
          transition: 'color 400ms cubic-bezier(0.23,1,0.32,1)',
          marginTop: 6,
        }}
      >
        {official && scrub == null ? st('usDayAverage') : 'AQI'}
      </div>
      <AqiScale
        compact
        aqi={live || scrub != null ? shown : null}
        label={
          shown != null && band
            ? `AQI ${Math.round(shown)} of 500, ${s(band.label)}`
            : s('airNoValue')
        }
        style={{ marginTop: SP.md }}
      />
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          marginTop: SP.sm,
          minHeight: 36,
        }}
      >
        {(live || scrub != null) && band && (
          <BandPill band={bandIndex(shown)} label={s(band.label)} />
        )}
      </div>
    </div>
  );

  return (
    <ScreenScroll onScroll={trackTodayScroll}>
      <h1 style={srOnly}>{s('tabToday')}</h1>
      <PullRefresh
        onRefresh={refreshAll}
        loading={air.loading}
        color={primarySkyText}
        label={s('refresh')}
        style={{
          ...skyColours,
          maxWidth: 'var(--vw-content-max, 520px)',
          marginInline: 'auto',
        }}
      >
        {/* Compact, balanced sky hero: header with optional Now reset, resting hours-AQI row that morphs into the analog wheel only while swiping, and optically centred AQI figure. */}
        <div
          data-app-hero=""
          style={{
            minHeight: 'clamp(280px, 44cqh, 430px)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <Block
            i={0}
            style={{
              paddingTop: 'var(--vw-top)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: SP.md,
            }}
          >
            <PlacePill place={activePlace} onClick={openChooser} />
            <AnimatePresence>
              {scrub != null && (
                <GlassPill
                  onClick={() => setScrub(null)}
                  initial={
                    reduce ? { opacity: 0 } : { opacity: 0, scale: 0.94 }
                  }
                  animate={{
                    opacity: 1,
                    scale: 1,
                    transition: { duration: DUR.swapIn, ease: EASE },
                  }}
                  exit={
                    reduce
                      ? {
                          opacity: 0,
                          transition: { duration: DUR.swapOut, ease: EASE },
                        }
                      : {
                          opacity: 0,
                          scale: 0.94,
                          transition: { duration: DUR.swapOut, ease: EASE },
                        }
                  }
                  style={{
                    flexShrink: 0,
                    padding: '0 14px',
                    ...bodyStyle(lang, TYPE.body),
                    fontWeight: 600,
                  }}
                >
                  {s('now')}
                </GlassPill>
              )}
            </AnimatePresence>
          </Block>

          <Block i={1} style={{ marginTop: SP.sm, padding: 0 }}>
            <HourDial
              slots={timeline?.slots ?? null}
              nowHour={nowHour}
              selected={scrub ?? nowHour}
              onSelect={select}
              label={s('dayDialLabel')}
              measuredHour={quiet && devAqi == null ? nowHour : null}
            />
          </Block>

          <Block
            i={2}
            style={{
              margin: 'auto 0',
              paddingTop: SP.lg,
              paddingBottom: SP.xs,
              paddingLeft: 0,
              paddingRight: 0,
            }}
          >
            {hero}
          </Block>
        </div>

        {!dayTold && (
          <Block i={3} style={{ marginTop: SP.lg }}>
            <DayParagraph
              text={calmText}
              lang={lang}
              loadingLabel={s('loading')}
              scope={id}
            />
          </Block>
        )}

        <Block i={4} style={{ marginTop: SP.xl }}>
          <DayAhead
            loading={seriesState.status === 'loading'}
            plan={plan}
            quiet={quiet}
            aqi={nowAqi}
            nowHour={nowHour}
            onLook={setLook}
            scrub={scrub}
            playKey={`${id}:${plan?.hours[0].t ?? 0}`}
            active={active && live}
            airOut={airOut}
          />
          <div
            style={{
              display: 'flex',
              justifyContent: dayTold ? 'flex-start' : 'center',
            }}
          >
            {reading ? (
              <FreshnessLine
                fresh={fresh}
                onOpen={() => setFreshOpen(true)}
                refreshing={air.loading}
                scrubHour={scrub}
                nowHour={nowHour}
                active={active}
                useful={useful}
              />
            ) : (
              <div
                aria-hidden="true"
                style={{ minHeight: 44, display: 'flex', alignItems: 'center' }}
              >
                <Skel h={12} w={164} r={6} />
              </div>
            )}
          </div>
          {station && stationNow.aqi == null && (
            <StationCard station={station} />
          )}
        </Block>

        <Block i={5} style={{ marginTop: SP.xl, padding: 0 }}>
          <TodayBottom
            lang={lang}
            s={s}
            place={place}
            loading={!reading}
            pols={pols}
            aqi={shown}
            bandIdx={shown != null ? bandIndex(shown) : null}
            band={band}
            nowHour={nowHour}
            scrubHour={scrub}
            selectToday={selectToday}
            series={seriesState}
            range={range}
            setRange={setRange}
            view={view}
            onScrubPoint={onScrubPoint}
            onMore={onOpenTrends}
          />
        </Block>
      </PullRefresh>

      <FreshnessSheet
        open={freshOpen}
        onClose={() => setFreshOpen(false)}
        fresh={fresh}
        onRefresh={refreshAll}
      />

      {chooserMounted && (
        <Suspense fallback={null}>
          <PlaceChooser
            open={chooser}
            title={s('locChange')}
            onClose={() => setChooser(false)}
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
    </ScreenScroll>
  );
}
