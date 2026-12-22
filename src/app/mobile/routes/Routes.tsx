/** Routes. A full-bleed map with the trip on it and a real bottom sheet (peek, half, full). Peek: the selected route in one line. Half: its time big with its air and arrival, the From/To field, then the route chooser (name, time, air in words, a time bar; the cleanest is named "Best for your lungs") and one honest sentence. Full: the stretches along the way and where the air numbers come from. The last routes for each trip are remembered, so a trip seen before shows its routes (and the map its lines) at once while fresh ones load. */
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import { ArrowUpDown, Bike, Footprints, Scan, WifiOff } from 'lucide-react';
import { useRoutePlanner } from '../../hooks/useRoutePlanner';
import { formatDistance, usePrefs } from '../../hooks/usePrefs';
import { useI18n, type StringKey } from '../../i18n/useI18n';
import type { RouteOption, RouteTravelMode } from '../../lib/routes';
import { useCopy } from '../copy';
import { ROUTES_COVERAGE_COPY } from '../search/copy';
import { PlaceChooser } from '../search/PlaceChooser';
import { toRoutePoint } from '../lib/routes-view';
import { CountNumber } from './CountNumber';
import { bandHue } from './colors';
import { Status } from './Status';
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
import {
  compareRoutes,
  effectivePm25Of,
  minutesOf,
  verdictFor,
} from './compare';
import { RouteSheet } from './RouteSheet';
import { StripSkeleton, Shim } from './Skeleton';
import { bandOf, buildStretches, type Stretch } from './stretches';
import { useBasemapCredit } from '../../hooks/useBasemap';
import { TimeStrip } from './TimeStrip';
import { usePress } from './usePress';
import type { Detent } from './sheetMath';
import { BAND_INK, BAND_LONG, clockTime } from './words';
import {
  DOCK_INSET,
  INNER_FILL,
  PRESS,
  PRESS_T,
  SP,
  SPRING,
  TYPE,
  COLORS,
  bodyStyle,
  displayStyle,
} from '../theme';
import { Segmented, SwapText } from '../chrome/Ui';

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
const GRAB = 22;
const HEADER_H = 56;
/** The strip riding above the sheet's edge: attribution and the recenter button. */
const ABOVE_H = 52;
const CARD_SHADOW =
  '0 1px 3px rgba(16,22,43,0.08), 0 10px 28px -14px rgba(16,22,43,0.28)';
import { srOnly } from '../chrome/srOnly';

function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [h, setH] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Read now, not only when the observer first reports (a frame or more later): the sheet must not miss the first paint.
    setH(el.offsetHeight);
    const ro = new ResizeObserver(([e]) =>
      setH(Math.round(e.borderBoxSize?.[0]?.blockSize ?? e.contentRect.height)),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, h] as const;
}

/** Hidden below the current detent: out of the tab order and the accessibility tree. */
function useInert(on: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.inert = on;
  }, [on]);
  return ref;
}

/** One tappable line of the trip field (its own component so each line has its own press state). */
function FieldRow({
  which,
  name,
  onPick,
}: {
  which: Target;
  name: string;
  onPick: (t: Target) => void;
}) {
  const { s, lang } = useI18n();
  const press = usePress();
  return (
    <motion.button
      type="button"
      onClick={() => onPick(which)}
      {...press}
      aria-haspopup="dialog"
      aria-label={
        (which === 'start' ? s('routeFrom') : s('routeTo')) + ' ' + name
      }
      className="app-focus"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        width: '100%',
        height: 44,
        padding: '0 56px 0 16px',
        border: 'none',
        background: 'transparent',
        textAlign: 'start',
        cursor: 'pointer',
        touchAction: 'manipulation',
        color: COLORS.ink,
        borderRadius: 12,
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: 12,
          display: 'flex',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        {which === 'start' ? (
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: 12,
              border: '3px solid ' + COLORS.ink,
              boxSizing: 'border-box',
            }}
          />
        ) : (
          <span
            style={{
              width: 11,
              height: 11,
              borderRadius: 3,
              background: COLORS.ink,
            }}
          />
        )}
      </span>
      <span
        style={{
          ...bodyStyle(lang, 16),
          fontWeight: which === 'end' ? 600 : 500,
          minWidth: 0,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        <SwapText id={name} style={{ display: 'grid', maxWidth: '100%' }}>
          {name}
        </SwapText>
      </span>
    </motion.button>
  );
}

/** From / To in one compact field: two lines with the map's own endpoint marks, swap on the right. A flat fill on the white sheet, no shadow. */
function TripField({
  origin,
  destination,
  onPick,
  onSwap,
}: {
  origin: string;
  destination: string;
  onPick: (t: Target) => void;
  onSwap: () => void;
}) {
  const { s } = useI18n();
  const press = usePress();
  const reduce = useReducedMotion();
  const [swaps, setSwaps] = useState(0);
  return (
    <div
      role="group"
      aria-label={s('rtFromGroup')}
      style={{
        position: 'relative',
        background: INNER_FILL,
        borderRadius: 16,
        padding: '2px 0',
      }}
    >
      <FieldRow which="start" name={origin} onPick={onPick} />
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 21.5,
          top: 31,
          height: 16,
          borderLeft: '1.5px dotted rgba(16,22,43,0.3)',
        }}
      />
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 42,
          right: 56,
          top: 46,
          height: 1,
          background: COLORS.hairline,
        }}
      />
      <FieldRow which="end" name={destination} onPick={onPick} />
      <motion.button
        type="button"
        aria-label={s('rtSwapLabel')}
        onClick={() => {
          setSwaps((n) => n + 1);
          onSwap();
        }}
        {...press}
        className="app-focus"
        style={{
          position: 'absolute',
          right: 6,
          top: '50%',
          marginTop: -22,
          width: 44,
          height: 44,
          borderRadius: 44,
          border: 'none',
          background: 'transparent',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          touchAction: 'manipulation',
        }}
      >
        <motion.span
          initial={false}
          animate={{ rotate: swaps * 180 }}
          transition={reduce ? { duration: 0 } : SPRING}
          style={{ display: 'flex' }}
        >
          <ArrowUpDown size={18} color={COLORS.ink2} aria-hidden="true" />
        </motion.span>
      </motion.button>
    </div>
  );
}

function ModeToggle({
  value,
  onChange,
}: {
  value: RouteTravelMode;
  onChange: (m: RouteTravelMode) => void;
}) {
  const { s } = useI18n();
  return (
    <Segmented
      id="rt-mode"
      label={s('rtModeLabel')}
      value={value}
      onChange={onChange}
      style={{ width: 104, minHeight: 44, padding: 2, flexShrink: 0 }}
      options={[
        {
          value: 'walk' as const,
          aria: s('modeWalk'),
          label: <Footprints size={17} aria-hidden="true" />,
        },
        {
          value: 'cycle' as const,
          aria: s('modeCycle'),
          label: <Bike size={18} aria-hidden="true" />,
        },
      ]}
    />
  );
}

function useDist() {
  const { prefs } = usePrefs();
  return (km: number) => {
    const d = formatDistance(km, prefs.units);
    return d.value + ' ' + d.unit;
  };
}

/** The peek line: "70 min · Moderate air · 5.8 km". */
function PeekLine({ route, t }: { route: RouteOption; t: T }) {
  const { s, lang } = useI18n();
  const dist = useDist();
  const band = bandOf(effectivePm25Of(route));
  return (
    <span
      style={{
        ...bodyStyle(lang, 16),
        display: 'flex',
        alignItems: 'center',
        gap: SP.sm,
        minWidth: 0,
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: 8,
          height: 8,
          borderRadius: 8,
          background: bandHue(band),
          flexShrink: 0,
        }}
      />
      {/* Long copy wraps between the three facts; it is never cut off. */}
      <span style={{ minWidth: 0 }}>
        <span style={{ whiteSpace: 'nowrap', fontWeight: 600 }}>
          {minutesOf(route) + ' ' + s('rtMin')}
          <span style={{ fontWeight: 400, color: COLORS.ink2 }}>{' ·'}</span>
        </span>{' '}
        <span
          style={{
            whiteSpace: 'nowrap',
            fontWeight: 600,
            color: BAND_INK[band],
          }}
        >
          {t(BAND_LONG[band])}
          <span style={{ fontWeight: 400, color: COLORS.ink2 }}>{' ·'}</span>
        </span>{' '}
        <span style={{ whiteSpace: 'nowrap', color: COLORS.ink2 }}>
          {dist(route.distanceKm)}
        </span>
      </span>
    </span>
  );
}

/** The sheet's headline once it is lifted: the selected route's time, big; under it the air in its colour, then when you would arrive. */
function Hero({ route, now, t }: { route: RouteOption; now: number; t: T }) {
  const { s, lang } = useI18n();
  const band = bandOf(effectivePm25Of(route));
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
        <CountNumber
          value={minutesOf(route)}
          style={{ ...displayStyle(lang, 40, 600), lineHeight: '40px' }}
        />
        <span
          style={{
            ...bodyStyle(lang, TYPE.bodyL),
            lineHeight: '24px',
            fontWeight: 500,
            color: COLORS.ink2,
          }}
        >
          {s('rtMin')}
        </span>
      </div>
      {/* Indic scripts carry marks above and below the line: more leading, and never clipped. */}
      <div
        style={{
          ...bodyStyle(lang, TYPE.caption),
          lineHeight: lang === 'en' ? '16px' : '20px',
          color: COLORS.ink2,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        <span style={{ fontWeight: 600, color: BAND_INK[band] }}>
          {t(BAND_LONG[band])}
        </span>
        {' · ' +
          t('arrive', {
            time: clockTime(lang, now + route.durationMinutes * 60_000),
          })}
      </div>
    </div>
  );
}

export function RoutesTab({ active = true }: { active?: boolean } = {}) {
  const { s, lang } = useI18n();
  const t = useCopy(ROUTE_COPY) as T;
  const cover = useCopy(ROUTES_COVERAGE_COPY);
  const basemapCredit = useBasemapCredit();
  const [target, setTarget] = useState<Target | null>(null);
  const [root, H] = useSize<HTMLDivElement>();
  const [topBar, topH] = useSize<HTMLDivElement>();
  const planner = useRoutePlanner({ paused: target !== null });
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
  const key = tripKey(toRoutePoint(origin), toRoutePoint(destination), mode);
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
  const halfEnd = useRef<HTMLDivElement>(null);
  const [halfOffset, setHalfOffset] = useState(320);
  const [contentH, setContentH] = useState(0);
  const [content, setContent] = useState<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = content;
    if (!el) return;
    const read = () => {
      setHalfOffset(Math.round(halfEnd.current?.offsetTop ?? 320));
      setContentH(el.offsetHeight);
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [content]);
  const top = topH || 66;
  const height = Math.max(0, H - top);
  const dockClearance = Math.min(
    DOCK_INSET,
    Math.max(84, Math.round(H * 0.14)),
  );
  const peekVis = Math.min(
    Math.round(height * 0.44),
    GRAB + HEADER_H + dockClearance,
  );
  const halfVis = Math.min(
    height,
    GRAB + HEADER_H + halfOffset + dockClearance,
  );
  // Full lifts only as far as there is content: never a tall empty sheet.
  const fullVis = Math.min(
    height,
    Math.max(halfVis, GRAB + HEADER_H + contentH),
  );
  const ys = useMemo(
    () => ({
      full: Math.max(0, height - fullVis),
      half: Math.max(0, height - halfVis),
      peek: Math.max(0, height - peekVis),
    }),
    [height, fullVis, halfVis, peekVis],
  );
  const y = useMotionValue(9999);
  // Peek shows "70 min · Moderate air · 5.8 km"; lifted, the line becomes the big time and the arrival.
  // One text out, then the other in (no frame where both are half visible on top of each other).
  const peekOpacity = useTransform(y, [ys.peek - 40, ys.peek - 12], [0, 1]);
  const heroOpacity = useTransform(y, [ys.peek - 72, ys.peek - 44], [1, 0]);
  // The attribution and recenter strip shows whenever there is map to show it on.
  const aboveOpacity = useTransform(y, [0, 96], [0, 1]);
  // What a detent hides stays hidden around the floating dock, and arrives as the sheet lifts.
  const halfOpacity = useTransform(y, [ys.peek - 24, ys.peek - 96], [0, 1]);
  // Fully visible by the time the sheet reaches full, however short the lift is.
  const fullSpan = Math.max(16, Math.min(64, ys.half - ys.full));
  const fullOpacity = useTransform(y, [ys.half, ys.half - fullSpan], [0, 1]);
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
    idsKey + '|' + mode + '|' + origin.name + '|' + destination.name;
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

  const peekContent: ReactNode =
    canShow && selected ? (
      <PeekLine route={selected} t={t} />
    ) : state === 'loading' && !failure ? (
      <Shim w={180} h={14} />
    ) : (
      <span style={{ ...bodyStyle(lang, TYPE.bodyL), fontWeight: 600 }}>
        {coverageGap
          ? cover('title')
          : errKeys
            ? s(errKeys[0])
            : s('rtEmptyTitle')}
      </span>
    );

  const header = (
    <div
      style={{
        position: 'relative',
        flex: 'none',
        height: HEADER_H,
        display: 'flex',
        alignItems: 'center',
        gap: SP.md,
        padding: '0 ' + PAD + 'px',
      }}
    >
      <div
        style={{ position: 'relative', flex: 1, minWidth: 0, height: '100%' }}
      >
        <motion.div
          aria-hidden={activeDetent !== 'peek'}
          role={activeDetent === 'peek' ? 'button' : undefined}
          tabIndex={activeDetent === 'peek' ? 0 : -1}
          aria-label={activeDetent === 'peek' ? t('sheetLabel') : undefined}
          className="app-focus"
          onClick={() => activeDetent === 'peek' && setDetent('half')}
          onKeyDown={(e) => {
            if (
              activeDetent === 'peek' &&
              (e.key === 'Enter' || e.key === ' ')
            ) {
              e.preventDefault();
              setDetent('half');
            }
          }}
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            opacity: peekOpacity,
            cursor: activeDetent === 'peek' ? 'pointer' : undefined,
            borderRadius: 12,
          }}
        >
          {peekContent}
        </motion.div>
        {canShow && selected && (
          <motion.div
            aria-hidden={activeDetent === 'peek'}
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              opacity: heroOpacity,
              pointerEvents: 'none',
            }}
          >
            <Hero route={selected} now={now} t={t} />
          </motion.div>
        )}
      </div>
      <ModeToggle value={mode} onChange={setMode} />
    </div>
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
    <StripSkeleton label={s('loading')} />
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
      <TimeStrip
        routes={shown}
        selectedId={selected.id}
        onSelect={select}
        stretchesById={stretchesById}
        comparison={comparison}
        focusId={focusId}
      />
      <div aria-live="polite" style={{ marginTop: SP.sm }}>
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
              color: COLORS.ink2,
              margin: 0,
              textWrap: 'pretty',
            }}
          >
            <VerdictText verdict={verdict} t={t} />
          </p>
        ) : null}
      </div>
    </>
  );

  const mapLabels = useMemo(
    () => ({
      from: s('routeFrom') + ' ' + origin.name,
      to: s('routeTo') + ' ' + destination.name,
    }),
    [s, origin.name, destination.name],
  );
  const aboveHidden = activeDetent === 'full' && ys.full < 96;

  return (
    <div
      ref={root}
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        background: MAP_GROUND,
      }}
    >
      <h1 style={srOnly}>{s('tabRoutes')}</h1>
      <div style={{ position: 'absolute', inset: 0, zIndex: 0 }}>
        <style>
          {
            '.route-airmap .maplibregl-ctrl-bottom-right, .route-airmap .maplibregl-ctrl-bottom-left { display: none; }'
          }
        </style>
        <AirMap
          routes={shown}
          selectedId={selected?.id ?? null}
          fresh={fresh}
          focusSegmentIds={focusSegmentIds}
          origin={toRoutePoint(origin) ?? null}
          destination={toRoutePoint(destination) ?? null}
          pad={pad}
          fitKey={routesKey + '|' + fitDetent + '|' + Math.round(halfVis / 24)}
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
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 'calc(var(--vw-top) + ' + SP.sm + 'px)',
          zIndex: 40,
          pointerEvents: 'none',
          paddingLeft: 'max(' + SP.md + 'px, var(--vw-safe-left, 0px))',
          paddingRight: 'max(' + SP.md + 'px, var(--vw-safe-right, 0px))',
          display: 'flex',
          flexDirection: 'column',
          gap: SP.sm,
        }}
      >
        <AnimatePresence>
          {!online && (
            <motion.span
              key="offline"
              role="status"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              style={{
                ...bodyStyle(lang, TYPE.caption),
                fontWeight: 600,
                alignSelf: 'flex-start',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 12px',
                borderRadius: 12,
                background: COLORS.white,
                boxShadow: CARD_SHADOW,
              }}
            >
              <WifiOff size={14} aria-hidden="true" /> {s('rtOffline')}
            </motion.span>
          )}
        </AnimatePresence>
        <div aria-live="polite">
          <AnimatePresence>
            {notice && (
              <motion.div
                key={notice.id}
                role="alert"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.24 }}
                style={{
                  ...bodyStyle(lang, TYPE.caption),
                  padding: '10px 14px',
                  borderRadius: 12,
                  background: COLORS.white,
                  boxShadow: CARD_SHADOW,
                }}
              >
                {s('rtLocateFail')}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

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
            <motion.div
              aria-hidden={aboveHidden || undefined}
              {...(aboveHidden ? { inert: '' as unknown as boolean } : {})}
              onPointerDown={(e) => e.stopPropagation()}
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                top: -ABOVE_H,
                height: 44,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: SP.sm,
                paddingLeft: 'max(' + SP.md + 'px, var(--vw-safe-left, 0px))',
                paddingRight: 'max(' + SP.md + 'px, var(--vw-safe-right, 0px))',
                opacity: aboveOpacity,
                pointerEvents: aboveHidden ? 'none' : 'auto',
              }}
            >
              {/* Opaque, so map labels never show through it; the route framing keeps lines clear of this strip. */}
              <span
                style={{
                  ...bodyStyle(lang, 11),
                  lineHeight: '14px',
                  color: COLORS.ink2,
                  padding: '3px 8px',
                  borderRadius: 8,
                  background: COLORS.white,
                  boxShadow: '0 0 0 0.5px rgba(16,22,43,0.1)',
                  minWidth: 0,
                  textWrap: 'balance',
                }}
              >
                {basemapCredit +
                  (attribution
                    ? ' · ' +
                      attribution
                        .replace(/^Routes?:\s*/i, '')
                        .split('|')[0]
                        .trim()
                    : '')}
              </span>
              <motion.button
                type="button"
                tabIndex={aboveHidden ? -1 : undefined}
                aria-label={t('recenter')}
                onClick={() => fitRef.current()}
                whileTap={{ scale: PRESS }}
                transition={PRESS_T}
                className="app-focus"
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 44,
                  border: 'none',
                  background: COLORS.white,
                  boxShadow: CARD_SHADOW,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  touchAction: 'manipulation',
                }}
              >
                <Scan size={18} color={COLORS.ink} aria-hidden="true" />
              </motion.button>
            </motion.div>
          }
        >
          <div
            ref={setContent}
            style={{
              position: 'relative',
              padding: `${SP.sm}px ${PAD}px calc(var(--vw-dock-inset, ${DOCK_INSET}px) + 8px)`,
            }}
          >
            <motion.div ref={halfRef} style={{ opacity: halfOpacity }}>
              <TripField
                origin={origin.name}
                destination={destination.name}
                onPick={setTarget}
                onSwap={swap}
              />
              <div style={{ marginTop: SP.md }}>{body}</div>
            </motion.div>
            <div ref={halfEnd} aria-hidden="true" style={{ height: SP.xl }} />
            <motion.div
              ref={fullRef}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: SP.lg,
                paddingTop: SP.sm,
                opacity: fullOpacity,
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

      <PlaceChooser
        open={target !== null}
        title={s(target === 'end' ? 'rtChooseEnd' : 'rtChooseStart')}
        tint={COLORS.periwinkle}
        scope="any"
        onPick={(point, meta) => {
          // The visitor's own position reads "My location · Indiranagar", never coordinates.
          const named =
            meta.fromGps && point.name !== s('myLocation')
              ? { ...point, name: `${s('myLocation')} · ${point.name}` }
              : point;
          if (target === 'start') setOrigin(named);
          else if (target === 'end') setDestination(named);
          setTarget(null);
        }}
        onClose={() => setTarget(null)}
      />
    </div>
  );
}
