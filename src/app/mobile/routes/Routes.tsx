/** Routes. A full-bleed map with the trip on it and a real bottom sheet (peek, half, full). Peek: the selected route in one line. Half: everything needed to choose, with nothing below the fold: its time big with its air and arrival, the From/To field, the route chooser, one honest sentence, the street it runs through, and a row of facts that opens the rest. Full: the stretches along the way, what the corridor is like and where the air numbers come from. The last routes for each trip are remembered, so a trip seen before shows its routes (and the map its lines) at once while fresh ones load. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { usePlaces } from '../../context/PlacesContext';
import { useRoutePlanner } from '../../hooks/useRoutePlanner';
import { useI18n, type StringKey } from '../../i18n/useI18n';
import type { RouteOption } from '../../lib/routes';
import { useCopy } from '../copy';
import { ROUTES_COVERAGE_COPY } from '../search/copy';
import { PlaceChooser } from '../search/PlaceChooser';
import { toRoutePoint } from '../lib/routes-view';
import { MapStrip, ABOVE_H } from './MapStrip';
import { RouteHead } from './RouteHead';
import { RouteNotices } from './RouteNotices';
import { useOpening } from './useOpening';
import { useInert, useSheetLayout, useSize } from './useSheetLayout';
import { Status } from './Status';
import { RouteIntro } from './RouteIntro';
import { RouteFacts, RoutePicks } from './RoutePicks';
import { StreetScene } from './StreetScene';
import { TripField } from './TripField';
import { AirMap, MAP_GROUND, type MapPad } from './AirMap';
import { readTrip, saveTrip, tripKey } from './lastResult';
import {
  Along,
  CorridorSummary,
  FocusLine,
  SourceNote,
  VerdictText,
  type T,
} from './Along';
import { ROUTE_COPY } from './copy';
import { compareRoutes, verdictFor } from './compare';
import { RouteSheet } from './RouteSheet';
import { PicksSkeleton } from './Skeleton';
import { buildStretches, type Stretch } from './stretches';
import type { Detent } from './sheetMath';
import { DOCK_INSET, SP, TYPE, COLORS, bodyStyle } from '../theme';
import { srOnly } from '../chrome/srOnly';

type Target = 'start' | 'end';

const ERR_KEYS: Record<string, [StringKey, StringKey]> = {
  offline: ['rtErrOfflineT', 'rtErrOfflineB'],
  'not-configured': ['rtErrSetupT', 'rtErrSetupB'],
  'service-unavailable': ['rtErrSetupT', 'rtErrSetupB'],
  'same-place': ['rtErrSameT', 'rtErrSameB'],
  unavailable: ['rtErrFailT', 'rtErrFailB'],
  limited: ['rtErrLimitedT', 'rtErrLimitedB'],
  busy: ['rtErrBusyT', 'rtErrBusyB'],
  off: ['rtErrOffT', 'rtErrOffB'],
};
const PAD = SP.page;
const NO_ROUTES: RouteOption[] = [];

export function RoutesTab({ active = true }: { active?: boolean } = {}) {
  const { s, lang } = useI18n();
  const t = useCopy(ROUTE_COPY) as T;
  const cover = useCopy(ROUTES_COVERAGE_COPY);
  const [target, setTarget] = useState<Target | null>(null);
  const [root, H] = useSize<HTMLDivElement>();
  const [topBar, topH] = useSize<HTMLDivElement>();
  const planner = useRoutePlanner({ paused: target !== null, active });
  const { activePlace } = usePlaces();
  const {
    origin,
    destination,
    setOrigin,
    setDestination,
    swap,
    mode,
    setMode,
    state,
    routes: liveRanked,
    selected: liveSelected,
    select: liveSelect,
    failure,
    retry,
    notice,
    locate,
    locating,
    online,
    attribution: liveAttribution,
    coverageGap,
  } = planner;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const tick = () => {
      if (typeof document === 'undefined' || !document.hidden)
        setNow(Date.now());
    };
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, [active]);

  // ---- routes: live (including instant memory-cache hits), or last saved for this trip while fresh ones load ----
  const key = tripKey(
    origin ? toRoutePoint(origin) : undefined,
    destination ? toRoutePoint(destination) : undefined,
    mode,
  );
  const live = state === 'available' && !failure && liveRanked.length > 0;
  useEffect(() => {
    if (live) saveTrip(key, liveRanked, liveAttribution);
  }, [live, key, liveRanked, liveAttribution]);
  const cached = useMemo(
    () => (!live && !failure ? readTrip(key) : null),
    [live, failure, key],
  );
  const ranked = live ? liveRanked : (cached?.routes ?? NO_ROUTES);
  const attribution = live ? liveAttribution : (cached?.attribution ?? null);
  // While cached routes show, a pick is remembered here and handed to the planner, so it carries over to the fresh routes.
  const [picked, setPicked] = useState<string | null>(null);
  const selected = live
    ? liveSelected
    : (ranked.find((r) => r.id === picked) ?? ranked[0]);
  const select = useCallback(
    (id: string) => {
      setPicked(id);
      liveSelect(id);
    },
    [liveSelect],
  );

  const canShow = !failure && ranked.length > 0 && !!selected;
  const errKeys = failure
    ? (ERR_KEYS[failure.kind] ?? ERR_KEYS.unavailable)
    : null;
  const shown = useMemo(() => ranked.slice(0, 3), [ranked]);
  // Cached and fresh routes for a trip share ids: swapping one for the other is not a new result.
  const idsKey = ranked.map((r) => r.id).join(',');
  const comparison = useMemo(() => compareRoutes(shown), [shown]);
  // Per-stretch air expires with its map data; the 30 s clock re-checks, and expired routes fall back to one honest band.
  const fresh = shown
    .map((r) => (r.mapData && Date.parse(r.mapData.expiresAt) > now ? 1 : 0))
    .join('');
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `fresh` is the clock input
  const stretchesById = useMemo(
    () =>
      new Map<string, Stretch[] | null>(
        shown.map((r) => [r.id, buildStretches(r)]),
      ),
    [shown, fresh],
  );
  const stretches = selected ? (stretchesById.get(selected.id) ?? null) : null;
  const expandable = !!stretches && stretches.length > 1;
  const verdict = selected && canShow ? verdictFor(selected, comparison) : null;

  // Along the way + the stretch shown on the map. A new route or result set starts clean.
  const routeScope = `${selected?.id ?? ''}|${idsKey}`;
  const [alongState, setAlongState] = useState({
    key: routeScope,
    open: false,
  });
  const alongOpen = alongState.key === routeScope ? alongState.open : false;
  const [focusState, setFocusState] = useState<{
    key: string;
    id: string | null;
  }>({ key: routeScope, id: null });
  const focusId = focusState.key === routeScope ? focusState.id : null;
  const setFocusId = useCallback(
    (id: string | null) => setFocusState({ key: routeScope, id }),
    [routeScope],
  );
  const focusSegmentIds = useMemo(
    () => stretches?.find((x) => x.id === focusId)?.segmentIds ?? null,
    [stretches, focusId],
  );

  // ---- sheet geometry ----
  const [detent, setDetent] = useState<Detent>('half');
  const [settled, setSettled] = useState<Detent>('half');
  const scrollRef = useRef<HTMLDivElement>(null);
  const { top, height, peekVis, halfVis, ys, y, setContent, halfEnd, opacity } =
    useSheetLayout(H, topH);
  const activeDetent: Detent = !canShow && detent === 'peek' ? 'half' : detent;
  const halfRef = useInert(activeDetent === 'peek');
  const fullRef = useInert(activeDetent !== 'full');

  // ---- map framing ----
  const fitDetent = settled === 'full' ? 'half' : settled;
  // The bottom pad clears the sheet and the strip riding on its edge (attribution, recenter), so no line runs under either.
  const pad: MapPad = useMemo(
    () => ({
      top: (topH || 66) + SP.lg,
      bottom: (fitDetent === 'peek' ? peekVis : halfVis) + ABOVE_H + SP.md,
      left: 40,
      right: 40,
    }),
    [topH, fitDetent, peekVis, halfVis],
  );
  const routesKey =
    idsKey +
    '|' +
    mode +
    '|' +
    (origin?.name ?? '') +
    '|' +
    (destination?.name ?? '');
  const fitRef = useRef<() => void>(() => undefined);
  const onFitReady = useCallback((fit: () => void) => {
    fitRef.current = fit;
  }, []);
  const reduceMotion = useReducedMotion();
  const revealAlong = useCallback(
    (el: HTMLElement) => {
      const sc = scrollRef.current;
      if (!sc) return;
      sc.scrollTo({
        top:
          sc.scrollTop +
          el.getBoundingClientRect().top -
          sc.getBoundingClientRect().top -
          SP.sm,
        behavior: reduceMotion ? 'auto' : 'smooth',
      });
    },
    [reduceMotion],
  );
  const onFocus = (id: string | null) => {
    setFocusId(id);
    if (id) setDetent('half');
  };

  const header = (
    <RouteHead
      route={canShow && selected ? selected : null}
      loading={state === 'loading' && !failure}
      emptyTitle={
        coverageGap ? cover('title') : s(errKeys ? errKeys[0] : 'rtEmptyTitle')
      }
      peeking={activeDetent === 'peek'}
      onLift={() => setDetent('half')}
      mode={mode}
      onMode={setMode}
      now={now}
      opacity={opacity}
      t={t}
    />
  );

  const body = coverageGap ? (
    <Status
      kind="empty"
      title={cover('title')}
      body={cover('body')}
      actionLabel={s(
        coverageGap === 'destination' ? 'rtChooseEnd' : 'rtChooseStart',
      )}
      onAction={() =>
        setTarget(coverageGap === 'destination' ? 'end' : 'start')
      }
    />
  ) : failure && errKeys ? (
    <Status
      kind={failure.cardKind}
      title={s(errKeys[0])}
      body={s(errKeys[1])}
      actionLabel={failure.retryable ? s('retry') : s('changeTo')}
      onAction={failure.retryable ? retry : () => setTarget('end')}
    />
  ) : (!canShow || !selected) && state === 'loading' ? (
    <PicksSkeleton label={s('loading')} />
  ) : !canShow || !selected ? (
    <Status
      kind="empty"
      title={s('rtEmptyTitle')}
      body={s('rtEmptyBody')}
      actionLabel={s('changeTo')}
      onAction={() => setTarget('end')}
    />
  ) : (
    <>
      <RoutePicks
        routes={shown}
        selectedId={selected.id}
        onSelect={select}
        comparison={comparison}
      />
      <div
        aria-live="polite"
        style={{
          margin: focusId || verdict ? `${SP.sm}px 0 ${SP.md}px` : 0,
        }}
      >
        {focusId && stretches ? (
          <FocusLine
            stretches={stretches}
            focusId={focusId}
            onClear={() => setFocusId(null)}
            t={t}
          />
        ) : verdict ? (
          <p
            style={{
              ...bodyStyle(lang, TYPE.body),
              lineHeight: lang === 'en' ? 1.4 : 1.6,
              color: COLORS.ink2,
              margin: 0,
              textWrap: 'pretty',
            }}
          >
            <VerdictText verdict={verdict} t={t} />
          </p>
        ) : null}
      </div>
      <StreetScene
        route={selected}
        mode={mode}
        stretches={stretchesById.get(selected.id) ?? null}
      />
      <RouteFacts
        route={selected}
        open={activeDetent === 'full'}
        onToggle={() => setDetent(activeDetent === 'full' ? 'half' : 'full')}
      />
    </>
  );

  const asking = state === 'setup';
  const intro = useOpening({
    asking,
    canShow,
    nothing: !asking && !canShow && state !== 'loading',
  });
  const opening = intro !== 'gone';

  const mapLabels = useMemo(
    () => ({
      from: s('routeFrom') + ' ' + (origin?.name ?? ''),
      to: s('routeTo') + ' ' + (destination?.name ?? ''),
      min: s('rtMin'),
    }),
    [s, origin?.name, destination?.name],
  );

  return (
    <div
      ref={root}
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
      }}
    >
      <h1 style={srOnly}>{s('tabRoutes')}</h1>
      <div
        {...(opening ? { inert: '' as unknown as boolean } : {})}
        style={{
          position: 'absolute',
          inset: 0,
          background: MAP_GROUND,
          // Its own layer order (map, sheet) stays inside it, under the opening.
          isolation: 'isolate',
        }}
      >
        <div style={{ position: 'absolute', inset: 0, zIndex: 0 }}>
          <style>
            {
              '.route-airmap .maplibregl-ctrl-bottom-right, .route-airmap .maplibregl-ctrl-bottom-left { display: none; }'
            }
          </style>
          <AirMap
            held={intro === 'ask' && !destination}
            routes={shown}
            selectedId={selected?.id ?? null}
            fresh={fresh}
            focusSegmentIds={focusSegmentIds}
            origin={origin ? toRoutePoint(origin) : null}
            destination={destination ? toRoutePoint(destination) : null}
            home={activePlace}
            pad={pad}
            fitKey={
              routesKey + '|' + fitDetent + '|' + Math.round(halfVis / 24)
            }
            onSelect={select}
            onFitReady={onFitReady}
            labels={mapLabels}
          />
        </div>
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            height: 'calc(var(--vw-top) + 28px)',
            zIndex: 5,
            pointerEvents: 'none',
            background:
              'linear-gradient(to bottom, #FAFAF8 0%, #FAFAF8 var(--vw-edge-top, 12px), rgba(250,250,248,0) 100%)',
          }}
        />

        {/* Nothing floats on the map except transient notices. The spacer only measures the status bar, so the sheet and the map framing know where the top is. */}
        <div
          ref={topBar}
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            height: 'calc(var(--vw-top) + ' + SP.sm + 'px)',
            pointerEvents: 'none',
          }}
        />
        {H > 0 && (
          <RouteSheet
            y={y}
            ys={ys}
            height={height}
            top={top}
            detent={activeDetent}
            onDetent={setDetent}
            onSettle={setSettled}
            grabberLabel={t('sheetLabel')}
            scrollRef={scrollRef}
            header={header}
            above={
              <MapStrip
                attribution={attribution}
                hidden={activeDetent === 'full' && ys.full < 96}
                opacity={opacity.above}
                onRecenter={() => fitRef.current()}
                t={t}
              />
            }
          >
            <div
              ref={setContent}
              style={{
                position: 'relative',
                padding: `${SP.sm}px ${PAD}px calc(var(--vw-dock-inset, ${DOCK_INSET}px) + 8px)`,
              }}
            >
              <motion.div ref={halfRef} style={{ opacity: opacity.half }}>
                <TripField
                  origin={origin?.name ?? ''}
                  destination={destination?.name ?? ''}
                  onPick={setTarget}
                  onSwap={swap}
                />
                {origin?.approximate && (
                  <p
                    style={{
                      ...bodyStyle(lang, TYPE.caption),
                      color: COLORS.ink2,
                      margin: `${SP.sm}px 0 0`,
                    }}
                  >
                    {t('approximateStart')}
                  </p>
                )}
                <div style={{ marginTop: SP.md }}>{body}</div>
              </motion.div>
              <div ref={halfEnd} aria-hidden="true" style={{ height: SP.md }} />
              <motion.div
                ref={fullRef}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: SP.lg,
                  paddingTop: SP.sm,
                  opacity: opacity.full,
                }}
              >
                {canShow && selected && (
                  <>
                    {expandable && stretches && (
                      <div>
                        <Along
                          stretches={stretches}
                          open={alongOpen}
                          onToggle={() => {
                            setAlongState((cur) => ({
                              key: routeScope,
                              open: cur.key === routeScope ? !cur.open : true,
                            }));
                            setFocusId(null);
                          }}
                          focusId={focusId}
                          onFocus={onFocus}
                          onOpened={revealAlong}
                          t={t}
                        />
                      </div>
                    )}
                    <CorridorSummary route={selected} t={t} />
                    <SourceNote route={selected} />
                  </>
                )}
              </motion.div>
            </div>
          </RouteSheet>
        )}
      </div>
      {opening && (
        <RouteIntro
          searching={target !== null}
          origin={origin}
          destination={destination}
          locating={locating}
          comparing={!asking}
          leaving={intro === 'leave'}
          onLocate={locate}
          onChooseStart={() => setTarget('start')}
          onChooseEnd={() => setTarget('end')}
          onPickEnd={setDestination}
        />
      )}
      <RouteNotices online={online} notice={notice} t={t} />

      <PlaceChooser
        open={target !== null}
        title={t(target === 'start' ? 'setupStartTitle' : 'setupTitle')}
        scope="any"
        gps={target === 'start'}
        onPick={(point, meta) => {
          // The visitor's own position reads "My location · Indiranagar", never coordinates.
          const named =
            meta.fromGps && point.name !== s('myLocation')
              ? { ...point, name: `${s('myLocation')} · ${point.name}` }
              : point;
          const end = meta.approximate
            ? { ...named, approximate: true }
            : named;
          if (target === 'start') setOrigin(end);
          else if (target === 'end') setDestination(end);
          setTarget(null);
        }}
        onClose={() => setTarget(null)}
      />
    </div>
  );
}
