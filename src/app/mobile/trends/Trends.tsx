/** Trends, the close reading. A sky hero (a living face, one headline about what is still to come, and the detailed chart: a scale, and AQI or any one pollutant), then the best time today, the last seven days, the picked day by level, and the air this minute. */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronDown, MapPin, RefreshCw } from 'lucide-react';
import { useAirHistory } from '../../hooks';
import { useAirQuality } from '../../hooks/useAirQuality';
import type { SeriesRange } from '../../lib/air/airSeries';
import { useAirSeries } from '../../hooks/useAirSeries';
import {
  buildSeriesView,
  type AirSeriesState,
  type SeriesView,
} from '../../lib/air/airSeries';
import { usePlaces } from '../../context/PlacesContext';
import type { AirDaySummary, AirHistory } from '../../lib/air';
import { useI18n, type Lang } from '../../i18n/useI18n';
import { bandOf } from '../helpers';
import { SeriesChart } from '../chart';
import { useCopy } from '../copy';
import type { CopyTable } from '../copy';
import { Ledger } from '../today/sections/Ledger';
import { bandOfShare, driverId } from '../today/sections/ledgerMath';
import { LEDGER_COPY, type LedgerKey } from '../today/sections/ledgerCopy';
import { dateTimeName, hourName, weekdayName } from '../format';
import { KolamMark } from '../chrome/Kolam';
import {
  localDateKey,
  shiftDateKey,
  startOfLocalDay,
} from '../../lib/air/time';
import { BandFace } from '../chrome/BandFace';
import { heroKey } from './heroKey';
import { LevelCard } from './LevelCard';
import { bestTimeOf } from '../today/sections/bestWindow';
import { COPY as BEST_COPY } from '../today/sections/guideCopy';
import { hourText, rangeText, weekdayLong } from '../chart/impl/format';
import { Num, Pebbles, PebblesSkeleton } from './TrendParts';
import { ScreenScroll, SectionLabel, SwapText } from '../chrome/Ui';
import { EDGE_INNER, EDGE_SCROLL, FLAT } from '../you/surface';
import { ActionButton } from '../you/YouParts';
import {
  DUR,
  EASE_INOUT,
  EASE,
  PAGE_X,
  PRESS,
  PRESS_T,
  RADIUS,
  SPRING,
  SP,
  TYPE,
  COLORS,
  bandIndex,
  bodyStyle,
  displayStyle,
} from '../theme';

/** Stagger entrance runs only for the first Trends mount of the app session. */
let staggerSeen = false;

const localToday = () => {
  const d = new Date();
  return (
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0')
  );
};

const NUMS_H = 56;
const SKEL = 'rgba(16,22,43,0.06)';
/** One grey line (15px at 1.4). */
const LEDE_H = 21;
const NUM_H = 41;
const FACE = 76;
const HEAD = 34;
/** One line of headline at 1.15; a longer one wraps once, below the face. */
const HEAD_H = Math.ceil(HEAD * 1.15);
/** Two lines of the grey sentence. */
const SENT_H = LEDE_H * 2;
import { srOnly } from '../chrome/srOnly';

export function TrendsTab() {
  const { activePlace } = usePlaces();
  const { latitude, longitude, name, id } = activePlace;
  const location = useMemo(
    () => ({ id, name, latitude, longitude }),
    [id, name, latitude, longitude],
  );
  const [attempt, setAttempt] = useState(0);
  return (
    <TrendsBody
      key={attempt}
      location={location}
      placeName={name}
      onRetry={() => setAttempt((a) => a + 1)}
    />
  );
}

/** A section: title, one grey sentence (its line is always reserved), then the content. */
function Section({
  title,
  line,
  children,
}: {
  title: string;
  line?: string | null;
  children: ReactNode;
}) {
  const { lang } = useI18n();
  return (
    <section>
      <SectionLabel style={{ margin: `0 0 ${SP.xs}px` }}>{title}</SectionLabel>
      <p
        style={{
          ...bodyStyle(lang, TYPE.body),
          lineHeight: 1.4,
          color: COLORS.ink2,
          margin: `0 0 ${SP.md}px`,
          minHeight: LEDE_H,
          textWrap: 'pretty',
        }}
      >
        {line || null}
      </p>
      {children}
    </section>
  );
}

const skelBar = (w: number | string, h: number, r = 8) => (
  <span
    style={{
      display: 'block',
      width: w,
      height: h,
      borderRadius: r,
      background: SKEL,
    }}
  />
);

/** A number in the picked day's pair: glides to a new value; read out once, as its final number. */
function Val({ value, size }: { value: number | null; size: number }) {
  if (value == null)
    return (
      <span aria-label="–" role="img">
        –
      </span>
    );
  return (
    <span role="img" aria-label={String(value)}>
      <span aria-hidden="true">
        <Num
          value={value}
          size={size}
          style={{ font: 'inherit', letterSpacing: 'inherit' }}
        />
      </span>
    </span>
  );
}

/** Designed empty / error state: a small kolam, one line, one action, on one flat white panel. Sized like the filled week. */
function Notice({
  role,
  title,
  body,
  action,
}: {
  role: 'alert' | 'status';
  title: string;
  body: string;
  action?: ReactNode;
}) {
  const { lang } = useI18n();
  const reduce = useReducedMotion();
  return (
    <div
      role={role}
      style={{
        ...FLAT,
        borderRadius: RADIUS.card,
        padding: SP.lg,
        minHeight: 320,
        display: 'grid',
        alignContent: 'center',
        justifyItems: 'center',
        gap: SP.sm,
        textAlign: 'center',
      }}
    >
      <motion.span
        animate={reduce ? undefined : { y: [0, -5, 0] }}
        transition={{ repeat: Infinity, duration: 2.6, ease: EASE_INOUT }}
      >
        <KolamMark size={64} />
      </motion.span>
      <div
        style={{ ...bodyStyle(lang, 17), fontWeight: 600, textWrap: 'balance' }}
      >
        {title}
      </div>
      <p
        style={{
          ...bodyStyle(lang, TYPE.body),
          color: COLORS.ink2,
          margin: 0,
          maxWidth: 280,
          textWrap: 'balance',
        }}
      >
        {body}
      </p>
      {action && (
        <div style={{ display: 'flex', marginTop: SP.sm }}>{action}</div>
      )}
    </div>
  );
}

/** Loading placeholder shaped like the loaded week so nothing moves when data lands. */
function Skeleton({ label }: { label: string }) {
  return (
    <>
      <PebblesSkeleton label={label} />
      <div aria-hidden="true" style={{ display: 'grid', rowGap: SP.lg }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            minHeight: 32,
          }}
        >
          {skelBar(120, 24)}
          {skelBar(84, 16)}
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            columnGap: SP.md,
            height: NUMS_H,
          }}
        >
          {skelBar(96, 44)}
          {skelBar(96, 44)}
        </div>
      </div>
      <div
        aria-hidden="true"
        style={{ display: 'flex', alignItems: 'center', minHeight: 48 }}
      >
        {skelBar(140, 14)}
      </div>
    </>
  );
}

type Loc = { id: string; name: string; latitude: number; longitude: number };

/** What is still to come, from this hour to the end of tomorrow: the headline says "ahead", so nothing already past may count. */
function aheadOf(series: AirSeriesState): {
  avg: number;
  peak: { t: number; aqi: number };
  timeZone: string;
} | null {
  if (series.status !== 'available') return null;
  const v = buildSeriesView(series.series, '3d', new Date());
  const left = v.points
    .slice(v.nowIndex)
    .flatMap((p) => (p.aqi == null ? [] : [{ t: p.t, aqi: p.aqi }]));
  if (!left.length) return null;
  return {
    avg: left.reduce((n, p) => n + p.aqi, 0) / left.length,
    peak: left.reduce((m, p) => (p.aqi > m.aqi ? p : m)),
    timeZone: v.timeZone,
  };
}

/** The top of Trends: a living face, the place, one headline for the next three days, one grey sentence, then the chart. Its height is reserved so data landing moves nothing. */
function Hero({
  series,
  view,
  placeName,
  first,
  range,
  onRange,
}: {
  series: AirSeriesState;
  view: SeriesView | null;
  placeName: string;
  first: boolean;
  range: SeriesRange;
  onRange: (r: SeriesRange) => void;
}) {
  const { s, lang } = useI18n();
  const a = useCopy(LEDGER_COPY);
  const reduce = useReducedMotion();
  const ink = 'var(--sky-text, ' + COLORS.ink + ')';
  const ahead = useMemo(() => aheadOf(series), [series]);
  const ready = !!view && !!ahead;
  const loading = !ready && series.status === 'loading';
  const sentence = ahead
    ? a('chartLine', {
        avg: Math.round(ahead.avg),
        peak: Math.round(ahead.peak.aqi),
        day: weekdayLong(ahead.peak.t, ahead.timeZone, lang),
        time: hourText(ahead.peak.t, ahead.timeZone, lang),
      })
    : null;
  const fly = !reduce && first;
  const rise = (i: number) =>
    fly
      ? {
          initial: { opacity: 0, y: 8 },
          animate: { opacity: 1, y: 0 },
          transition: {
            duration: DUR.section,
            ease: EASE,
            delay: i * DUR.stagger,
          },
        }
      : {};
  return (
    <div
      style={{
        padding: `calc(var(--vw-top) + ${SP.lg}px) var(--vw-page-x, ${PAGE_X}px) 0`,
        color: ink,
      }}
    >
      <h1 style={srOnly}>{s('trTitle')}</h1>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: SP.md,
          height: FACE,
        }}
      >
        {ready ? (
          <motion.span
            style={{ display: 'block', lineHeight: 0, flexShrink: 0 }}
            initial={fly ? { scale: 0.6, rotate: -18 } : { rotate: -6 }}
            animate={{ scale: 1, rotate: -6 }}
            transition={fly ? SPRING : { duration: 0 }}
          >
            <BandFace band={bandIndex(ahead.avg)} size={FACE} alive />
          </motion.span>
        ) : loading ? (
          <span
            aria-hidden="true"
            style={{
              display: 'block',
              width: FACE,
              height: FACE,
              borderRadius: '50%',
              background: SKEL,
              flexShrink: 0,
            }}
          />
        ) : (
          <span aria-hidden="true" />
        )}
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: SP.xs,
            minHeight: 32,
            padding: `0 ${SP.md}px`,
            borderRadius: 999,
            background: 'rgba(255,255,255,0.45)',
            maxWidth: '60%',
            minWidth: 0,
            ...bodyStyle(lang, TYPE.body),
          }}
        >
          <MapPin
            size={14}
            strokeWidth={1.7}
            aria-hidden="true"
            style={{ flexShrink: 0 }}
          />
          <span
            style={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              minWidth: 0,
            }}
          >
            {placeName}
          </span>
        </span>
      </div>
      <div style={{ marginTop: SP.md, minHeight: HEAD_H }}>
        {loading ? (
          <div aria-hidden="true">{skelBar(220, HEAD, 10)}</div>
        ) : (
          <motion.p
            {...rise(1)}
            style={{
              margin: 0,
              ...displayStyle(lang, HEAD, 600),
              lineHeight: 1.15,
              textWrap: 'balance',
            }}
          >
            {ready ? s_hero(a, ahead.avg) : s('trNoData')}
          </motion.p>
        )}
      </div>
      <div style={{ marginTop: SP.sm, minHeight: SENT_H }}>
        {loading ? (
          <div aria-hidden="true" style={{ display: 'grid', rowGap: 0 }}>
            {skelBar('92%', LEDE_H - 5, 6)}
          </div>
        ) : sentence ? (
          <motion.p
            {...rise(2)}
            style={{
              ...bodyStyle(lang, TYPE.body),
              lineHeight: 1.4,
              color: ink,
              opacity: 0.7,
              margin: 0,
              textWrap: 'pretty',
            }}
          >
            {sentence}
          </motion.p>
        ) : null}
      </div>
      <div style={{ marginTop: SP.lg }}>
        <SeriesChart
          series={series}
          view={view}
          range={range}
          onRangeChange={onRange}
          detail
          height={232}
          lang={lang}
        />
      </div>
    </div>
  );
}

const s_hero = (a: (k: LedgerKey) => string, avg: number | null) =>
  a(heroKey(avg));

const BEST_FACTS = {
  avg: { en: 'Average AQI', hi: 'औसत AQI' },
  length: { en: 'Length', hi: 'अवधि' },
  hours: { en: '{n} hr', hi: '{n} घंटे' },
  edge: { en: 'Below the peak', hi: 'उच्चतम से कम' },
  edgeN: { en: '{n} points', hi: '{n} अंक' },
  tomorrow: { en: 'Tomorrow', hi: 'कल' },
} satisfies CopyTable<string>;

/** The cleanest two hours of tomorrow in the place's zone (both hours rated), or null. */
function tomorrowBest(
  series: AirSeriesState,
): { from: number; to: number; meanAqi: number; timeZone: string } | null {
  if (series.status !== 'available') return null;
  const { points, timeZone } = series.series;
  const key = shiftDateKey(localDateKey(Date.now(), timeZone), 1);
  const start = startOfLocalDay(key, timeZone);
  const end = startOfLocalDay(shiftDateKey(key, 1), timeZone);
  if (start == null || end == null) return null;
  const day = points.filter((p) => p.t >= start && p.t < end);
  let best: {
    from: number;
    to: number;
    meanAqi: number;
    timeZone: string;
  } | null = null;
  for (let i = 0; i < day.length - 1; i++) {
    const a = day[i].aqi;
    const b = day[i + 1].aqi;
    if (a == null || b == null || day[i + 1].t - day[i].t !== 3600000) continue;
    const m = (a + b) / 2;
    if (!best || m < best.meanAqi)
      best = {
        from: day[i].t,
        to: day[i + 1].t + 3600000,
        meanAqi: m,
        timeZone,
      };
  }
  return best;
}

/** The cleanest window left today: a time, its band, and one sentence under the title. No window: one plain sentence, never a made-up time. */
function BestTime({
  series,
  view,
}: {
  series: AirSeriesState;
  view: SeriesView | null;
}) {
  const { s, lang } = useI18n();
  const a = useCopy(LEDGER_COPY);
  const c = useCopy(BEST_COPY);
  const f = useCopy(BEST_FACTS);
  const best = useMemo(
    () => bestTimeOf(series, view, new Date()),
    [series, view],
  );
  const next = useMemo(() => tomorrowBest(series), [series]);
  const dayPeak = useMemo(
    () =>
      series.status === 'available'
        ? (buildSeriesView(series.series, 'day', new Date()).peak?.aqi ?? null)
        : null,
    [series],
  );
  if (best.kind === 'loading')
    return (
      <Section title={c('bestTitle')}>
        <div
          role="status"
          aria-busy="true"
          aria-label={s('loading')}
          style={{ height: NUM_H, display: 'flex', alignItems: 'center' }}
        >
          {skelBar(160, 28)}
        </div>
      </Section>
    );
  if (best.kind !== 'window')
    return (
      <Section
        title={c('bestTitle')}
        line={best.kind === 'error' ? s('trNoData') : a('bestEmpty')}
      >
        {null}
      </Section>
    );
  const when = best.fromNow
    ? s('now') + '–' + hourText(best.to, best.timeZone, lang)
    : rangeText(best.from, best.to, best.timeZone, lang);
  return (
    <Section
      title={c('bestTitle')}
      line={a('bestLine', { n: Math.round(best.meanAqi) })}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          flexWrap: 'wrap',
          columnGap: SP.md,
          minHeight: NUM_H,
        }}
      >
        <span
          style={{
            ...displayStyle(lang, 34, 600),
            lineHeight: 1.2,
            fontVariantNumeric: 'tabular-nums',
            whiteSpace: 'nowrap',
          }}
        >
          {when}
        </span>
        <span
          style={{
            ...bodyStyle(lang, TYPE.body),
            fontWeight: 500,
            display: 'inline-flex',
            alignItems: 'center',
            gap: SP.sm,
          }}
        >
          <BandFace band={bandIndex(best.meanAqi)} size={18} />
          {s(bandOf(best.meanAqi).label)}
        </span>
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          columnGap: SP.md,
          marginTop: SP.md,
        }}
      >
        {[
          { k: 'avg', v: String(Math.round(best.meanAqi)), c: f('avg') },
          {
            k: 'len',
            v: f('hours', {
              n: Math.max(1, Math.round((best.to - best.from) / 3600000)),
            }),
            c: f('length'),
          },
          ...(dayPeak != null && dayPeak > best.meanAqi
            ? [
                {
                  k: 'edge',
                  v: f('edgeN', { n: Math.round(dayPeak - best.meanAqi) }),
                  c: f('edge'),
                },
              ]
            : []),
        ].map((it) => (
          <div key={it.k} style={{ minWidth: 0 }}>
            <div
              style={{
                ...displayStyle(lang, 22, 600),
                lineHeight: 1.15,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {it.v}
            </div>
            <div
              style={{
                ...bodyStyle(lang, TYPE.caption),
                color: COLORS.ink2,
                marginTop: 2,
              }}
            >
              {it.c}
            </div>
          </div>
        ))}
      </div>
      {next && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: SP.sm,
            marginTop: SP.lg,
            paddingTop: SP.md,
            borderTop: `1px solid ${COLORS.hairline}`,
            ...bodyStyle(lang, TYPE.body),
          }}
        >
          <span style={{ color: COLORS.ink2, minWidth: 0 }}>
            {f('tomorrow')}
          </span>
          <span
            style={{
              fontWeight: 600,
              fontVariantNumeric: 'tabular-nums',
              whiteSpace: 'nowrap',
            }}
          >
            {rangeText(next.from, next.to, next.timeZone, lang)}
          </span>
          <span
            style={{
              marginLeft: 'auto',
              display: 'inline-flex',
              alignItems: 'center',
              gap: SP.xs,
              whiteSpace: 'nowrap',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <BandFace band={bandIndex(next.meanAqi)} size={16} />
            AQI {Math.round(next.meanAqi)}
          </span>
        </div>
      )}
    </Section>
  );
}

/** Every pollutant in the air now, with the one furthest over its guide value named in the sentence. */
function Air({ location }: { location: Loc }) {
  const { s, lang } = useI18n();
  const a = useCopy(LEDGER_COPY);
  const air = useAirQuality(location);
  // useAirQuality keeps the previous place's result while the next loads: never show it as this place's.
  const loc = air.result?.reading.location;
  const sameSpot =
    !!loc &&
    Math.abs(loc.latitude - location.latitude) < 1e-6 &&
    Math.abs(loc.longitude - location.longitude) < 1e-6;
  const pols = sameSpot ? (air.reading?.pollutants ?? null) : null;
  const top = pols ? driverId(pols) : null;
  const drv = pols?.find((p) => p.id === top);
  const line = !drv
    ? null
    : bandOfShare(
          drv.value != null && drv.guide > 0 ? drv.value / drv.guide : 0,
        ) === 0
      ? a('airLow')
      : a('airLine', { name: drv.label });
  return (
    <Section title={a('ledger')} line={line}>
      <Ledger
        pols={pols}
        lang={lang}
        s={s}
        heading={false}
        failed={Boolean(air.result?.error && !pols)}
      />
    </Section>
  );
}

function TrendsBody({
  location,
  placeName,
  onRetry,
}: {
  location: Loc;
  placeName: string;
  onRetry: () => void;
}) {
  const { s, lang } = useI18n();
  const a = useCopy(LEDGER_COPY);
  const [day, setDay] = useState<string | null>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- read again whenever the series is
  const now = useMemo(() => Date.now(), [location]);
  const history = useAirHistory(location);
  const data = history.status === 'available' ? history.history : null;
  const series = useAirSeries(location);
  const [range, setRange] = useState<SeriesRange>('3d');
  const view = useMemo(
    () =>
      series.status === 'available'
        ? buildSeriesView(series.series, range, new Date())
        : null,
    [series, range],
  );
  const stats = useMemo(() => (data ? weekStats(data.days) : null), [data]);
  const first = useRef(!staggerSeen).current;
  return (
    <ScreenScroll style={EDGE_SCROLL}>
      <div
        style={{
          ...EDGE_INNER,
          maxWidth: 'var(--vw-content-max, 520px)',
          marginInline: 'auto',
        }}
      >
        <Hero
          series={series}
          view={view}
          placeName={placeName}
          first={first}
          range={range}
          onRange={setRange}
        />
        <div
          style={{
            padding: `0 var(--vw-page-x, ${PAGE_X}px)`,
            display: 'grid',
            rowGap: SP.xxl,
            marginTop: SP.xxl,
            marginBottom: SP.xxl,
          }}
        >
          <BestTime series={series} view={view} />
          <Section
            title={s('trCaption')}
            line={stats ? weekLine(stats, lang, a) : null}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={history.status}
                initial={{ opacity: 0, y: 8 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.4, ease: EASE },
                }}
                exit={{
                  opacity: 0,
                  transition: { duration: 0.18, ease: EASE },
                }}
                style={{ display: 'grid', rowGap: SP.lg }}
              >
                {history.status === 'loading' && (
                  <Skeleton label={s('trLoading')} />
                )}
                {history.status === 'error' && (
                  <Notice
                    role="alert"
                    title={s('trErrT')}
                    body={s('trErrB')}
                    action={
                      <ActionButton
                        tone="primary"
                        onClick={onRetry}
                        style={{ flex: 'none' }}
                      >
                        <RefreshCw
                          size={15}
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />{' '}
                        {s('retry')}
                      </ActionButton>
                    }
                  />
                )}
                {data && <Week history={data} stats={stats} onDay={setDay} />}
              </motion.div>
            </AnimatePresence>
          </Section>
          {series.status === 'available' && (
            <LevelCard series={series.series} now={now} date={day} />
          )}
          <Air location={location} />
        </div>
      </div>
    </ScreenScroll>
  );
}

type WeekStats = {
  rated: AirDaySummary[];
  best: AirDaySummary;
  worst: AirDaySummary | null;
  over100: number;
};

function weekStats(days: readonly AirDaySummary[]): WeekStats | null {
  const rated = days.filter((d) => d.meanAqi != null);
  if (rated.length < 1) return null;
  const best = rated.reduce(
    (b, x) => ((x.meanAqi as number) < (b.meanAqi as number) ? x : b),
    rated[0],
  );
  const withMax = days.filter((x) => x.maxAqi != null);
  const worst = withMax.length
    ? withMax.reduce(
        (w, x) => ((x.maxAqi as number) > (w.maxAqi as number) ? x : w),
        withMax[0],
      )
    : null;
  return {
    rated,
    best,
    worst,
    over100: rated.filter((x) => (x.meanAqi as number) > 100).length,
  };
}

/** "Cleanest on Tue, highest on Fri. 2 of 7 days were over 100." Each half is left out when it has nothing to say. */
function weekLine(
  w: WeekStats,
  lang: Lang,
  a: (k: LedgerKey, v?: Record<string, string | number>) => string,
): string | null {
  const parts: string[] = [];
  if (w.worst && w.rated.length > 1 && w.worst.date !== w.best.date)
    parts.push(
      a('weekBest', {
        best: weekdayName(lang, w.best.date, 'short'),
        worst: weekdayName(lang, w.worst.date, 'short'),
      }),
    );
  if (w.over100 > 0)
    parts.push(
      a(w.over100 === 1 ? 'weekOver1' : 'weekOverN', {
        n: w.over100,
        total: w.rated.length,
      }),
    );
  return parts.length ? parts.join(' ') : null;
}

function Week({
  history,
  stats,
  onDay,
}: {
  history: AirHistory;
  /** The picked day's date, for the card that follows it. */
  onDay: (date: string) => void;
  stats: ReturnType<typeof weekStats>;
}) {
  const { s, lang } = useI18n();
  const a = useCopy(LEDGER_COPY);
  const reduce = useReducedMotion();
  const { days } = history;
  const [picked, setPicked] = useState<number | null>(null);
  const [src, setSrc] = useState(false);
  const today = localToday();
  const first = useRef(!staggerSeen).current;
  useEffect(() => {
    staggerSeen = true;
  }, []);

  if (!stats)
    return (
      <Notice role="status" title={s('trNoDailyT')} body={s('trNoDailyB')} />
    );

  const sel = Math.min(picked ?? days.length - 1, days.length - 1);
  const d = days[sel];
  const band = d.meanAqi != null ? bandOf(d.meanAqi) : null;
  const cached = history.source === 'cached';
  const saved = dateTimeName(lang, history.fetchedAt);
  const enter = (i: number) =>
    reduce || !first
      ? {}
      : {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: {
            duration: DUR.section,
            ease: EASE,
            delay: i * DUR.stagger,
          },
        };
  const small = { ...bodyStyle(lang, TYPE.caption), color: COLORS.ink2 };

  return (
    <>
      <motion.div {...enter(0)}>
        <Pebbles
          days={days}
          selected={sel}
          today={today}
          onSelect={(i) => {
            setPicked(i);
            onDay(days[i].date);
          }}
        />
      </motion.div>

      <motion.div
        aria-live="polite"
        {...enter(1)}
        style={{ display: 'grid', rowGap: SP.lg }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            flexWrap: 'wrap',
            columnGap: SP.sm,
            rowGap: SP.xs,
            minHeight: 32,
          }}
        >
          <SwapText
            id={d.date}
            style={{ ...displayStyle(lang, 22), color: COLORS.ink }}
          >
            {weekdayName(lang, d.date, 'long')}
          </SwapText>
          <AnimatePresence initial={false}>
            {d.date === today && (
              <motion.span
                key="today"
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
                  ...bodyStyle(lang, TYPE.body),
                  fontWeight: 500,
                  color: COLORS.ink2,
                }}
              >
                {s('trToday')}
              </motion.span>
            )}
          </AnimatePresence>
          <span
            style={{
              marginLeft: 'auto',
              ...bodyStyle(lang, TYPE.body),
              fontWeight: 500,
            }}
          >
            <span
              style={{
                display: 'inline-block',
                marginRight: SP.sm,
                verticalAlign: 'middle',
                lineHeight: 0,
              }}
            >
              <BandFace band={bandIndex(d.meanAqi)} size={18} />
            </span>
            <SwapText id={band ? band.label : 'none'}>
              {band ? s(band.label) : s('trNoData')}
            </SwapText>
          </span>
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            columnGap: SP.md,
            height: NUMS_H,
          }}
        >
          <div>
            <div style={small}>{s('trMean')}</div>
            <div
              style={{
                ...displayStyle(lang, 28, 600),
                lineHeight: 1.2,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              <Val value={d.meanAqi} size={28} />
            </div>
          </div>
          <div>
            <div style={small}>
              {s('trMax')}
              {d.maxAqi != null && d.peakHour != null
                ? ' · ' + hourName(lang, d.peakHour)
                : ''}
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                gap: SP.sm,
                whiteSpace: 'nowrap',
              }}
            >
              <span
                style={{
                  ...displayStyle(lang, 28, 600),
                  lineHeight: 1.2,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                <Val value={d.maxAqi} size={28} />
              </span>
            </div>
          </div>
        </div>
      </motion.div>

      <motion.div {...enter(2)}>
        <motion.button
          type="button"
          className="app-focus"
          aria-expanded={src}
          onClick={() => setSrc((v) => !v)}
          whileTap={{ scale: PRESS }}
          transition={PRESS_T}
          style={{
            ...bodyStyle(lang, TYPE.caption),
            width: '100%',
            minHeight: 48,
            padding: 0,
            border: 'none',
            background: 'none',
            color: COLORS.ink2,
            textAlign: 'left',
            cursor: 'pointer',
            touchAction: 'manipulation',
            WebkitTapHighlightColor: 'transparent',
            display: 'flex',
            alignItems: 'center',
            gap: SP.xs,
          }}
        >
          <span>{a('howMeasured')}</span>
          <motion.span
            aria-hidden="true"
            initial={false}
            animate={{ rotate: src ? 180 : 0 }}
            transition={
              reduce ? { duration: 0 } : { duration: 0.24, ease: EASE }
            }
            style={{ display: 'flex', flexShrink: 0 }}
          >
            <ChevronDown size={16} strokeWidth={2} color={COLORS.ink3} />
          </motion.span>
        </motion.button>
        <AnimatePresence initial={false}>
          {src && (
            <motion.p
              role="status"
              initial={{ opacity: 0, height: 0 }}
              animate={{
                opacity: 1,
                height: 'auto',
                transition: { duration: 0.35, ease: EASE },
              }}
              exit={{
                opacity: 0,
                height: 0,
                transition: { duration: 0.2, ease: EASE },
              }}
              style={{ ...small, margin: 0, overflow: 'hidden' }}
            >
              <span style={{ display: 'block', paddingBottom: SP.sm }}>
                {cached && saved ? s('trSavedCopy', { time: saved }) + ' ' : ''}
                {s('trSource')}
              </span>
            </motion.p>
          )}
        </AnimatePresence>
      </motion.div>
    </>
  );
}
