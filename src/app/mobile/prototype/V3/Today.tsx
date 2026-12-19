/** PROTOTYPE (throwaway): V3 Today. One vertical scroll on the sky: place row, hour arc, the number, three pollutant tiles, then the sentence and a Hours / Advice / Pollutants panel on the ground. */
import { useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAirQuality } from '../../../hooks/useAirQuality';
import { useDayTimeline } from '../../../hooks/useDayTimeline';
import { useAirSeries } from '../../../hooks/useAirSeries';
import { buildSeriesView, type SeriesPoint, type SeriesRange } from '../../../lib/air/airSeries';
import { isSameLocalDay, localHour } from '../../../lib/air/time';
import { findDuplicatePlace, usePlaces } from '../../../context/PlacesContext';
import { useI18n } from '../../../i18n/useI18n';
import { SYS } from '../../ui';
import { placeFromPick } from '../../lib/newPlace';
import { areaName, provenanceOf } from '../../lib/summary';
import { PlaceChooser } from './PlaceChooser';
import { PlacePill } from './PlacePill';
import { useNameHere } from './useNameHere';
import { Overlay } from './Tray';
import { bandOf, hourLabel, placeLabel } from './helpers';
import { Glass, GlassPill } from './Glass';
import { AqiScale, Chip, RollingNumber, ScreenScroll, SwapText } from './Ui';
import { BandFace } from './BandFace';
import { HourDial } from './HourDial';
import { HeadlineBlock } from './HeadlineBlock';
import { PullRefresh } from './PullRefresh';
import { aheadOf, composeHeadline } from './headline';
import { TodayBottom } from './bottom';
import { FreshnessLine, FreshnessSheet, type Fresh } from './Freshness';
import { DUR, EASE_V3, INNER_FILL, PAGE_X, PRESS, PRESS_T, SP, TYPE, V3, bandIndex, bodyStyle, displayStyle } from './theme';
import { arcText, skyText } from './Sky';
import { useHomeTheme } from './themes/store';
import { trackTodayScroll } from './skyScroll';
import { useWarmPlaces } from './warmPlaces';
import { hourIn, setSkyHour, useSkyHour } from './skyClock';

/** Set after the first Today mount of the app session: later visits rely on the tab wrapper's transition alone. */
let landed = false;

/** The chip's face, swapped with a short scale-and-fade whenever the band changes. */
function FaceSwap({ band }: { band: number }) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={band}
        style={{ display: 'grid', gridArea: '1 / 1' }}
        initial={reduce ? false : { opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1, transition: { duration: reduce ? 0 : 0.18, ease: EASE_V3 } }}
        exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.85, transition: { duration: 0.12, ease: EASE_V3 } }}
      >
        <BandFace band={band} />
      </motion.span>
    </AnimatePresence>
  );
}

/** First-landing entrance: fade up, staggered by block. */
function Block({ i, children, style }: { i: number; children: ReactNode; style?: CSSProperties }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce || landed ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DUR.section, ease: EASE_V3, delay: i * DUR.stagger }}
      style={{ padding: `0 ${PAGE_X}px`, ...style }}
    >
      {children}
    </motion.div>
  );
}

const Skel = ({ h, w = '100%', r = 12, style }: { h: number; w?: number | string; r?: number; style?: CSSProperties }) => (
  <div aria-hidden="true" style={{ height: h, width: w, borderRadius: r, background: INNER_FILL, ...style }} />
);

export function Today({ onAqi, onOpenTrends }: { onAqi: (aqi: number | null) => void; onOpenTrends?: () => void }) {
  const skyStyle = useHomeTheme();
  const { s, lang, packRevision } = useI18n();
  const reduce = useReducedMotion();
  const { places, activePlace, setActivePlaceId, addAndActivate, removePlace } = usePlaces();
  const [added, setAdded] = useState<{ id: string; name: string; prev: string } | null>(null);
  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(null), 5000);
    return () => clearTimeout(t);
  }, [added]);
  useNameHere();
  const { id, name, latitude, longitude, area } = activePlace;
  useWarmPlaces(places, id);
  const location = useMemo(() => ({ id, name, latitude, longitude }), [id, name, latitude, longitude]);
  const air = useAirQuality(location);
  const day = useDayTimeline(location);
  const [chooser, setChooser] = useState(false);
  const [scrub, setScrub] = useState<number | null>(null);
  const [freshOpen, setFreshOpen] = useState(false);
  const [range, setRange] = useState<SeriesRange>('day');
  const seriesState = useAirSeries(location);
  const view = useMemo(() => (seriesState.status === 'available' ? buildSeriesView(seriesState.series, range, new Date()) : null), [seriesState, range]);

  // useAirQuality keeps the previous place's result while the next loads: never show it as this place's.
  const loc = air.result?.reading.location;
  const sameSpot = !!loc && Math.abs(loc.latitude - latitude) < 1e-6 && Math.abs(loc.longitude - longitude) < 1e-6;
  const reading = sameSpot ? air.reading : null;
  // "Now" is the place's hour, not the device's (a Bengaluru phone looking at London).
  const minuteKey = Math.floor(Date.now() / 60_000);
  const nowHour = useMemo(() => localHour(minuteKey * 60_000, day.timeZone), [minuteKey, day.timeZone]);
  const devAqi = useMemo(() => {
    if (!import.meta.env.DEV) return null;
    const q = new URLSearchParams(window.location.search);
    const n = Number(q.get('aqi'));
    return q.has('aqi') && Number.isFinite(n) ? n : null;
  }, []);
  // One truth for "now": the live reading (or the dev override), not the timeline's current-hour slot.
  const nowAqi = devAqi ?? reading?.aqi ?? null;
  const timeline = useMemo(() => {
    const tl = day.status === 'available' ? day.timeline : null;
    if (!tl || nowAqi == null) return tl;
    return { ...tl, slots: tl.slots.map((sl, i) => (i === nowHour ? { ...sl, aqi: Math.round(nowAqi) } : sl)) };
  }, [day, nowAqi, nowHour]);
  const shown = scrub != null ? (timeline?.slots[scrub]?.aqi ?? null) : (devAqi ?? reading?.aqi ?? null);
  const live = !!reading || devAqi != null;
  useEffect(() => onAqi(live || scrub != null ? shown : null), [live, scrub, shown, onAqi]);
  useEffect(() => {
    landed = true;
  }, []);
  const kind = reading ? provenanceOf(reading) : 'modelled';
  const rd = air.result?.reading;
  const seriesZone = seriesState.status === 'available' ? seriesState.series.timeZone : null;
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
    }),
    [kind, rd?.fetchedAt, rd?.modelledAt, reading?.source, area, name, s, seriesZone, hasForecast],
  );
  const place = areaName(area, placeLabel(name, s));
  const band = shown != null ? bandOf(shown) : null;
  const select = useCallback((h: number) => setScrub(h === nowHour ? null : h), [nowHour]);
  const selectToday = useCallback((h: number | null) => setScrub(h == null || h === nowHour ? null : h), [nowHour]);
  // Chart hold -> hero: only points that fall on the place's today drive the hero.
  const onScrubPoint = useCallback((p: SeriesPoint | null) => {
    if (!p) return;
    if (!isSameLocalDay(p.t, Date.now(), day.timeZone)) return;
    const h = localHour(p.t, day.timeZone);
    setScrub(h === localHour(Date.now(), day.timeZone) ? null : h);
  }, [day.timeZone]);
  const pols = reading?.pollutants ?? null;
  const activeSeries = seriesState.status === 'available' ? seriesState.series : null;
  const selectedHour = scrub ?? nowHour;
  const nowMs = minuteKey * 60_000;
  const isPastScrub = scrub != null && scrub < nowHour;
  const ahead = useMemo(
    () => (isPastScrub ? [] : aheadOf(activeSeries, timeline?.slots ?? null, selectedHour, nowMs, day.timeZone)),
    [isPastScrub, activeSeries, timeline, selectedHour, nowMs, day.timeZone],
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
        series: activeSeries,
        slots: timeline?.slots ?? null,
        pollutants: pols,
        nowMs,
        timeZone: day.timeZone,
      }),
    // packRevision ensures the Today headline refreshes as soon as a pack or background batch finishes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shown, scrub, nowHour, nowAqi, place, ahead, lang, s, activeSeries, timeline, pols, nowMs, day.timeZone, packRevision],
  );

  // The sky's text colours reach everything on it (the hero, the dial, the header and the pull indicator) through these variables.
  // Horizon paints the hour: the place's local time, or the hour being scrubbed.
  const scrubHour = scrub;
  useEffect(() => {
    setSkyHour(scrubHour != null ? scrubHour + 0.5 : hourIn(minuteKey * 60_000, day.timeZone));
  }, [scrubHour, minuteKey, day.timeZone]);
  const skyHour = useSkyHour();
  const skyColours = { ['--sky-text' as string]: skyText(shown, skyStyle, skyHour), ['--sky-glow' as string]: skyText(shown, skyStyle, skyHour) === '#FFFFFF' ? '0 1px 24px rgba(16,30,70,0.18)' : 'none', ['--sky-shadow' as string]: arcText(shown, skyStyle, skyHour) === '#FFFFFF' ? '0 1px 2px rgba(10,25,60,0.35)' : 'none', ['--arc-text' as string]: arcText(shown, skyStyle, skyHour) } as CSSProperties;

  const hero = (
    <div style={{ padding: `0 ${PAGE_X}px`, textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'center', minHeight: 100 }}>
        <RollingNumber fast={scrub != null} value={live || scrub != null ? shown : null} ariaLabel={shown != null ? `AQI ${Math.round(shown)}` : s('airNoValue')} style={{ ...displayStyle(lang, 100, 500), color: 'var(--sky-text)', textShadow: 'var(--sky-glow)', transition: 'color 600ms cubic-bezier(0.23,1,0.32,1)' }} />
      </div>
      <div style={{ ...bodyStyle(lang, TYPE.caption), fontWeight: 600, letterSpacing: '0.14em', color: 'var(--sky-text)', opacity: 0.72, transition: 'color 600ms cubic-bezier(0.23,1,0.32,1)', marginTop: 6 }}>AQI</div>
      <AqiScale
        compact
        aqi={live || scrub != null ? shown : null}
        label={shown != null && band ? `AQI ${Math.round(shown)} of 500, ${s(band.label)}` : s('airNoValue')}
        style={{ marginTop: SP.md }}
      />
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: SP.sm, minHeight: 32 }}>
        {(live || scrub != null) && band && (
          <Chip icon={<FaceSwap band={bandIndex(shown)} />} style={{ fontWeight: 600 }}>
            <SwapText id={band.label}>{s(band.label)}</SwapText>
          </Chip>
        )}
      </div>
    </div>
  );

  return (
    <ScreenScroll onScroll={trackTodayScroll}>
      <PullRefresh onRefresh={air.refresh} loading={air.loading} color={skyText(shown, skyStyle, skyHour)} label={s('refresh')} style={skyColours}>
        {/* Compact, balanced sky hero: header with optional Now reset, resting hours-AQI row that morphs into the analog wheel only while swiping, and optically centred AQI figure. */}
        <div style={{ minHeight: '45cqh', display: 'flex', flexDirection: 'column' }}>
          <Block i={0} style={{ paddingTop: 'var(--vw-top)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: SP.md }}>
            <PlacePill place={activePlace} onClick={() => setChooser(true)} />
            <AnimatePresence>
              {scrub != null && (
                <GlassPill
                  onClick={() => setScrub(null)}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1, transition: { duration: DUR.swapIn, ease: EASE_V3 } }}
                  exit={reduce ? { opacity: 0, transition: { duration: DUR.swapOut, ease: EASE_V3 } } : { opacity: 0, scale: 0.94, transition: { duration: DUR.swapOut, ease: EASE_V3 } }}
                  style={{ flexShrink: 0, padding: '0 14px', ...bodyStyle(lang, TYPE.body), fontWeight: 600 }}
                >
                  {s('now')}
                </GlassPill>
              )}
            </AnimatePresence>
          </Block>

          <Block i={1} style={{ marginTop: SP.sm, padding: 0 }}>
            <HourDial slots={timeline?.slots ?? null} nowHour={nowHour} selected={scrub ?? nowHour} onSelect={select} label={s('dayDialLabel')} />
          </Block>

          <Block i={2} style={{ margin: 'auto 0', paddingTop: SP.lg, paddingBottom: SP.xs, paddingLeft: 0, paddingRight: 0 }}>
            {hero}
          </Block>
        </div>

        <Block i={3} style={{ marginTop: SP.lg }}>
          <HeadlineBlock ready={!!reading} lead={lead} detail={detail} lang={lang} loadingLabel={s('loading')} resetKey={id} />
        </Block>

        <Block i={4} style={{ marginTop: SP.xs }}>
          {reading ? (
            <FreshnessLine fresh={fresh} onOpen={() => setFreshOpen(true)} refreshing={air.loading} scrubHour={scrub} nowHour={nowHour} />
          ) : (
            <div aria-hidden="true" style={{ minHeight: 44, display: 'flex', alignItems: 'center' }}>
              <Skel h={12} w={164} r={6} />
            </div>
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

      <FreshnessSheet open={freshOpen} onClose={() => setFreshOpen(false)} fresh={fresh} onRefresh={air.refresh} />

      <PlaceChooser
        open={chooser}
        title={s('locChange')}
        tint={SYS.mint}
        chip={placeLabel(name, s)}
        onClose={() => setChooser(false)}
        onPick={(pt, meta) => {
          const p = places.find((x) => Math.abs(x.latitude - pt.lat) < 1e-6 && Math.abs(x.longitude - pt.lng) < 1e-6);
          if (meta.fromSaved) {
            if (p) setActivePlaceId(p.id);
            return;
          }
          // Unsaved pick (search or GPS): add and switch, with a 5 s undo.
          const prev = activePlace.id;
          const input = placeFromPick(pt, meta);
          const isNew = !findDuplicatePlace(places, input);
          const created = addAndActivate(input);
          if (created && isNew) setAdded({ id: created.id, name: created.name, prev });
        }}
      />
      <Overlay>
        <AnimatePresence>
          {added && (
            <motion.div
              key="added"
              role="status"
              aria-live="polite"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0, transition: { duration: DUR.swapIn, ease: EASE_V3 } }}
              exit={{ opacity: 0, transition: { duration: DUR.swapOut, ease: EASE_V3 } }}
              style={{ position: 'absolute', left: 0, right: 0, bottom: 104, zIndex: 120, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}
            >
              <Glass radius={999} style={{ pointerEvents: 'auto', display: 'inline-flex', alignItems: 'center', gap: SP.sm, minHeight: 48, padding: '0 6px 0 20px', maxWidth: 'calc(100% - 40px)', ...bodyStyle(lang, 15), fontWeight: 600, color: V3.ink }}>
                <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s('v3cPlaceAdded', { place: added.name })}</span>
                <motion.button
                  type="button"
                  className="v3-focus"
                  whileTap={{ scale: PRESS }}
                  transition={PRESS_T}
                  onClick={() => {
                    setActivePlaceId(added.prev);
                    removePlace(added.id);
                    setAdded(null);
                  }}
                  style={{ minHeight: 44, minWidth: 44, padding: '0 14px', border: 'none', borderRadius: 999, background: 'transparent', color: V3.accent, cursor: 'pointer', fontFamily: 'inherit', fontSize: 15, fontWeight: 600, touchAction: 'manipulation' }}
                >
                  {s('v4Undo')}
                </motion.button>
              </Glass>
            </motion.div>
          )}
        </AnimatePresence>
      </Overlay>
    </ScreenScroll>
  );
}
