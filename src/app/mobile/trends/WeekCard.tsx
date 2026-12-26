/** The week, hour by hour: a curve per day on one shared scale, with the hours that are usually cleanest running through all of them. Above it one line that sums it up, below it the hours spent at each level. Drag anywhere to read an hour; tap a day to make the line about that day. */
import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { AirSeries } from '../../lib/air/airSeries';
import { useI18n, type Lang } from '../../i18n/useI18n';
import { hourText, weekdayLong, weekdayShort } from '../chart/impl/format';
import {
  areaPath,
  colourStops,
  compactStops,
  deepenStops,
  linePath,
  monotoneSegments,
  textWidth,
} from '../chart/impl/geometry';
import { Panel } from '../chrome/Panel';
import { SwapText } from '../chrome/Ui';
import { useCopy, type CopyTable } from '../copy';
import { hourLabel } from '../helpers';
import {
  AQI_STRIP,
  COLORS,
  EASE,
  SP,
  TYPE,
  bandIndex,
  bodyStyle,
  displayStyle,
} from '../theme';
import {
  dayLevels,
  hourPattern,
  hourRows,
  weekLevels,
  type HourRow,
} from './hourMap';

const COPY = {
  title: { en: 'Your week, hour by hour', hi: 'आपका हफ़्ता, घंटे दर घंटे' },
  all: { en: 'All week', hi: 'पूरा हफ़्ता' },
  today: { en: 'Today', hi: 'आज' },
  hours: { en: '{n} h', hi: '{n} घंटे' },
  average: { en: 'average AQI', hi: 'औसत AQI' },
  dayAverage: { en: 'average', hi: 'औसत' },
  soFar: { en: 'average so far', hi: 'अब तक औसत' },
  cleanest: {
    en: 'Usually cleanest {time}',
    hi: 'आम तौर पर सबसे साफ़ {time}',
  },
  heaviest: { en: 'Heaviest {time}', hi: 'सबसे भारी {time}' },
  over: { en: 'over AQI 100', hi: 'AQI 100 से ऊपर' },
  levels: { en: 'Hours at each level', hi: 'हर स्तर पर घंटे' },
  peak: { en: 'peak, {time}', hi: 'उच्चतम, {time}' },
  than: { en: 'than {day}', hi: '{day} से' },
  aria: { en: 'AQI by hour, last 7 days', hi: 'पिछले 7 दिन, हर घंटे का AQI' },
  forecast: { en: 'forecast', hi: 'पूर्वानुमान' },
  later: {
    en: 'The lighter part of today is forecast.',
    hi: 'आज का हल्का हिस्सा पूर्वानुमान है।',
  },
  l0: { en: 'Good', hi: 'अच्छी' },
  l1: { en: 'Moderate', hi: 'ठीक-ठाक' },
  l2: { en: 'Sensitive', hi: 'संवेदनशील' },
  l3: { en: 'Unhealthy', hi: 'खराब' },
  l4: { en: 'Very unhealthy', hi: 'बहुत खराब' },
  l5: { en: 'Hazardous', hi: 'खतरनाक' },
} satisfies CopyTable<string>;

type LevelKey = 'l0' | 'l1' | 'l2' | 'l3' | 'l4' | 'l5';

const W = 240;
const PAD = 4;
const HOUR = (W - PAD * 2) / 24;
/** One day's curve: its height, and the room kept above and below the line. */
const RIDGE_H = 46;
const RIDGE_PAD = 6;
/** A quiet week still spans this many points, so a small wobble stays small. */
const MIN_SPAN = 40;
const DAY_W = 46;
const AVG_W = 36;
const PILL_H = 26;
const x = (h: number) => PAD + h * HOUR;
const clampTo = (v: number, n: number) =>
  Math.max(0, Math.min(n - 1, Math.floor(v)));

export function WeekCard({ series, now }: { series: AirSeries; now: number }) {
  const { lang } = useI18n();
  const t = useCopy(COPY);
  const grid = useRef<HTMLDivElement>(null);
  const press = useRef<{ day: number; x: number; y: number } | null>(null);
  const [day, setDay] = useState<number | null>(null);
  const [at, setAt] = useState<[number, number] | null>(null);
  const tz = series.timeZone;
  const rows = useMemo(() => hourRows(series, now), [series, now]);
  const days = useMemo(
    () => rows.map((r, i) => dayLevels(r, rows[i - 1] ?? null, now)),
    [rows, now],
  );
  const week = useMemo(() => weekLevels(rows, now), [rows, now]);
  const pattern = useMemo(() => hourPattern(rows, now), [rows, now]);
  // Every day shares one scale, so the rows compare.
  const [low, high] = useMemo(() => {
    const seen = rows.flatMap((r) =>
      r.cells.flatMap((c) => (c?.aqi != null ? [c.aqi] : [])),
    );
    const lo = Math.min(...seen);
    const hi = Math.max(...seen);
    const spare = Math.max(0, MIN_SPAN - (hi - lo)) / 2;
    return [lo - spare, hi + spare];
  }, [rows]);
  /** The track's drawn width, for keeping the labels on it apart. */
  const [trackW, setTrackW] = useState(236);
  useLayoutEffect(() => {
    const el = grid.current;
    if (!el) return;
    const measure = () => {
      const w = el.offsetWidth - DAY_W - AVG_W;
      if (w > 0) setTrackW(w);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  if (!rows.length || !week) return null;

  const last = rows.length - 1;
  const d = day == null ? null : days[day];
  const row = day == null ? null : rows[day];
  const before = day ? rows[day - 1] : null;
  const top = row && d?.peak != null ? (row.cells[d.peak] ?? null) : null;
  const stats: { v: string; c: string; tone?: string }[] =
    d && row
      ? [
          {
            v: d.average == null ? '–' : String(d.average),
            c: t(day === last ? 'soFar' : 'dayAverage'),
          },
          ...(top?.aqi != null
            ? [
                {
                  v: String(Math.round(top.aqi)),
                  c: t('peak', { time: hourText(top.t, tz, lang) }),
                },
              ]
            : []),
          ...(d.change != null && before
            ? [
                {
                  v:
                    (d.change < 0 ? '↓ ' : d.change > 0 ? '↑ ' : '') +
                    `${Math.abs(d.change)}%`,
                  c: t('than', { day: weekdayShort(before.t, tz, lang) }),
                  tone:
                    d.change < 0
                      ? '#1F7F4F'
                      : d.change > 0
                        ? '#B4442F'
                        : undefined,
                },
              ]
            : [
                {
                  v: t('hours', { n: d.over }),
                  c: t('over'),
                },
              ]),
        ]
      : [
          { v: String(week.average), c: t('average') },
          { v: t('hours', { n: week.over }), c: t('over') },
        ];
  const time = d ? d.time : week.time;
  const read = ([r, h]: [number, number]) => {
    const c = rows[r]?.cells[h];
    if (!c || c.aqi == null) return '–';
    return `${weekdayShort(c.t, tz, lang)} ${hourText(c.t, tz, lang)} · AQI ${Math.round(c.aqi)}, ${t(`l${bandIndex(c.aqi)}` as LevelKey)}${c.t > now ? `, ${t('forecast')}` : ''}`;
  };
  const cellAt = (cx: number, cy: number): [number, number] | null => {
    const b = grid.current?.getBoundingClientRect();
    if (!b?.width) return null;
    const track = b.width - DAY_W - AVG_W;
    const u = ((cx - b.left - DAY_W) / track) * W;
    return [
      clampTo(((cy - b.top) / b.height) * rows.length, rows.length),
      clampTo((u - PAD) / HOUR, 24),
    ];
  };
  const pos = at ? at[0] * 24 + at[1] : (day ?? last) * 24;
  const small = { ...bodyStyle(lang, TYPE.caption), color: COLORS.ink2 };
  const lit = at ? at[0] : day;
  const pct = (h: number) => (x(h) / W) * 100;
  /** The two usual hours as a column through every day, in the colour they usually are. */
  const usual = (from: number) => {
    const seen = rows.flatMap((r) =>
      [from, from + 1].flatMap((h) => {
        const c = r.cells[h];
        return c?.aqi != null && c.t <= now ? [c.aqi] : [];
      }),
    );
    const mean = seen.reduce((n, v) => n + v, 0) / Math.max(1, seen.length);
    return {
      from,
      mid: pct(from + 1) / 100,
      colour: AQI_STRIP[bandIndex(mean)],
      time: hourLabel(from + 1, lang),
    };
  };
  const best = pattern && usual(pattern.best);
  const worst = pattern && usual(pattern.worst);
  /** Left edge of a label centred on a share of the track, kept inside it. */
  const seat = (mid: number, w: number) =>
    Math.max(0, Math.min(trackW - w, mid * trackW - w / 2));
  const worstText = worst ? t('heaviest', { time: worst.time }) : '';
  const worstW = textWidth(worstText, TYPE.caption, 600);
  const worstAt = worst ? seat(worst.mid, worstW) : 0;
  const ticks = [0, 6, 12, 18].flatMap((h) => {
    const text = hourLabel(h, lang);
    const w = textWidth(text, TYPE.caption, 400);
    const left = h === 0 ? 0 : seat(pct(h) / 100, w);
    return worst && left < worstAt + worstW + 10 && left + w > worstAt - 10
      ? []
      : [{ h, text, left, w }];
  });
  // On a narrow phone every other hour is enough.
  const crowded = ticks.some(
    (k, i) => i > 0 && k.left < ticks[i - 1].left + ticks[i - 1].w + 8,
  );
  const hours = time.reduce((n, l) => n + l.hours, 0);

  return (
    <Panel>
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: SP.md,
        }}
      >
        <h2 style={{ ...displayStyle(lang, 20), margin: 0 }}>
          <SwapText id={String(day)}>
            {row
              ? day === last
                ? t('today')
                : weekdayLong(row.t, tz, lang)
              : t('title')}
          </SwapText>
        </h2>
        {day != null && (
          <button
            type="button"
            className="app-focus"
            onClick={() => setDay(null)}
            style={{
              ...bodyStyle(lang, TYPE.body),
              margin: '-12px -8px',
              padding: '12px 8px',
              border: 'none',
              borderRadius: 12,
              background: 'transparent',
              color: COLORS.ink2,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              touchAction: 'manipulation',
              WebkitTapHighlightColor: 'transparent',
            }}
          >
            {t('all')}
          </button>
        )}
      </div>
      <div
        aria-live={at ? 'off' : 'polite'}
        style={{
          ...bodyStyle(lang, day == null || at ? TYPE.body : TYPE.caption),
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          columnGap: day == null ? SP.md : 10,
          minHeight: 24,
          margin: `${SP.xs}px 0 ${SP.lg}px`,
          color: COLORS.ink2,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {at ? (
          <span style={{ fontWeight: 600, color: COLORS.ink }}>{read(at)}</span>
        ) : (
          stats.map((it) => (
            <span key={it.c} style={{ whiteSpace: 'nowrap' }}>
              <span style={{ fontWeight: 600, color: it.tone ?? COLORS.ink }}>
                {it.v}
              </span>{' '}
              {it.c}
            </span>
          ))
        )}
      </div>

      <div style={{ position: 'relative', paddingTop: best ? PILL_H + 6 : 0 }}>
        {best && worst && (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: `0 ${AVG_W}px 0 ${DAY_W}px`,
              pointerEvents: 'none',
              opacity: day == null && !at ? 1 : 0.35,
              transition: 'opacity 260ms cubic-bezier(0.23,1,0.32,1)',
            }}
          >
            {[worst, best].map((u) => (
              <span
                key={u.from}
                style={{
                  position: 'absolute',
                  top: u === best ? PILL_H / 2 : PILL_H + 6,
                  bottom: 24,
                  left: `${pct(u.from)}%`,
                  width: `${((HOUR * 2) / W) * 100}%`,
                  borderRadius: 8,
                  background: u === best ? COLORS.ink : u.colour,
                  opacity: u === best ? 0.1 : 0.16,
                }}
              />
            ))}
            <Pill mid={best.mid} trackW={trackW} lang={lang}>
              {t('cleanest', { time: best.time })}
            </Pill>
          </div>
        )}
        <div
          ref={grid}
          role="slider"
          tabIndex={0}
          className="app-focus"
          aria-label={t('aria')}
          aria-valuemin={0}
          aria-valuemax={rows.length * 24 - 1}
          aria-valuenow={pos}
          aria-valuetext={read(at ?? [day ?? last, 0])}
          onPointerDown={(e) => {
            const c = cellAt(e.clientX, e.clientY);
            if (!c) return;
            press.current = { day: c[0], x: e.clientX, y: e.clientY };
            setAt(c);
          }}
          onPointerMove={(e) => {
            const p = press.current;
            if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 6)
              press.current = null;
            if (e.pointerType === 'mouse' || e.buttons)
              setAt(cellAt(e.clientX, e.clientY));
          }}
          onPointerUp={(e) => {
            const p = press.current;
            press.current = null;
            if (p) setDay((cur) => (cur === p.day ? null : p.day));
            if (e.pointerType !== 'mouse') setAt(null);
          }}
          onPointerCancel={() => {
            press.current = null;
            setAt(null);
          }}
          onPointerLeave={() => setAt(null)}
          onBlur={() => setAt(null)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              const r = Math.floor(pos / 24);
              setDay((cur) => (cur === r ? null : r));
              return;
            }
            const step = {
              ArrowRight: 1,
              ArrowLeft: -1,
              ArrowDown: 24,
              ArrowUp: -24,
            }[e.key];
            if (!step) return;
            e.preventDefault();
            const n = Math.max(0, Math.min(rows.length * 24 - 1, pos + step));
            setAt([Math.floor(n / 24), n % 24]);
          }}
          style={{
            position: 'relative',
            borderRadius: 14,
            cursor: 'pointer',
            touchAction: 'pan-y',
            userSelect: 'none',
            WebkitUserSelect: 'none',
            WebkitTouchCallout: 'none',
            WebkitTapHighlightColor: 'transparent',
          }}
        >
          {rows.map((r, i) => (
            <div
              key={r.key}
              style={{
                display: 'flex',
                alignItems: 'center',
                opacity: lit == null || lit === i ? 1 : 0.38,
                transition: 'opacity 260ms cubic-bezier(0.23,1,0.32,1)',
              }}
            >
              <span
                style={{
                  ...bodyStyle(lang, TYPE.caption),
                  width: DAY_W,
                  flexShrink: 0,
                  fontWeight: i === last || lit === i ? 600 : 400,
                }}
              >
                {i === last ? t('today') : weekdayShort(r.t, tz, lang)}
              </span>
              <Track
                row={r}
                low={low}
                high={high}
                now={now}
                at={at?.[0] === i ? at[1] : null}
                delay={i * 0.05}
              />
              <span
                style={{
                  ...bodyStyle(lang, TYPE.caption),
                  width: AVG_W,
                  flexShrink: 0,
                  textAlign: 'right',
                  fontWeight: 600,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {days[i].average ?? '–'}
              </span>
            </div>
          ))}
        </div>
        <div
          style={{
            ...bodyStyle(lang, TYPE.caption),
            position: 'relative',
            height: 20,
            marginTop: 4,
            marginLeft: DAY_W,
            color: COLORS.ink2,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {ticks
            .filter((k) => !crowded || k.h % 12 === 0)
            .map((k) => (
              <span
                key={k.h}
                style={{
                  position: 'absolute',
                  left: k.left,
                  whiteSpace: 'nowrap',
                }}
              >
                {k.text}
              </span>
            ))}
          {worst && (
            <span
              style={{
                position: 'absolute',
                left: worstAt,
                whiteSpace: 'nowrap',
                fontWeight: 600,
                color: COLORS.ink,
              }}
            >
              {worstText}
            </span>
          )}
        </div>
      </div>

      <div style={{ ...small, margin: `${SP.xl}px 0 ${SP.sm}px` }}>
        {t('levels')}
      </div>
      <div
        aria-hidden="true"
        style={{
          display: 'flex',
          gap: 2,
          height: 14,
          borderRadius: 14,
          overflow: 'hidden',
        }}
      >
        {time.map((l) => (
          <span
            key={l.level}
            style={{
              flex: `${l.hours / Math.max(1, hours)} 1 0`,
              minWidth: 5,
              background: AQI_STRIP[l.level],
            }}
          />
        ))}
      </div>
      <div
        style={{
          ...small,
          display: 'flex',
          flexWrap: 'wrap',
          gap: `${SP.xs}px ${SP.lg}px`,
          marginTop: SP.sm,
        }}
      >
        {time.map((l) => (
          <span
            key={l.level}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              whiteSpace: 'nowrap',
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: 8,
                height: 8,
                borderRadius: 8,
                background: AQI_STRIP[l.level],
              }}
            />
            {t(`l${l.level}` as LevelKey)}{' '}
            <span
              style={{
                fontWeight: 600,
                color: COLORS.ink,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {t('hours', { n: l.hours })}
            </span>
          </span>
        ))}
      </div>
      {rows[last].cells.some((c) => c && c.t > now) && (
        <p style={{ ...small, margin: `${SP.md}px 0 0` }}>{t('later')}</p>
      )}
    </Panel>
  );
}

/** The usual cleanest hours, named at the head of their column. */
function Pill({
  mid,
  trackW,
  lang,
  children,
}: {
  mid: number;
  trackW: number;
  lang: Lang;
  children: string;
}) {
  const w = textWidth(children, TYPE.caption, 600) + 24;
  // It may lean over the day names and the averages, never past the panel.
  const left = Math.max(
    -DAY_W,
    Math.min(trackW + AVG_W - w, mid * trackW - w / 2),
  );
  return (
    <span
      style={{
        ...bodyStyle(lang, TYPE.caption),
        position: 'absolute',
        top: 0,
        left,
        width: w,
        height: PILL_H,
        display: 'grid',
        placeItems: 'center',
        borderRadius: PILL_H,
        background: COLORS.ink,
        color: '#fff',
        fontWeight: 600,
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </span>
  );
}

/** One day as a curve on the week's scale, coloured by level; the hours still to come are lighter. */
function Track({
  row,
  low,
  high,
  now,
  at,
  delay,
}: {
  row: HourRow;
  low: number;
  high: number;
  now: number;
  at: number | null;
  delay: number;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const reduce = useReducedMotion();
  const y = (v: number) =>
    RIDGE_PAD +
    ((high - v) / Math.max(1, high - low)) * (RIDGE_H - RIDGE_PAD * 2);
  const { line, area, stops } = useMemo(() => {
    const xs = row.cells.map((_, h) => x(h + 0.5));
    const vs = row.cells.map((c) => c?.aqi ?? null);
    const segs = monotoneSegments(
      xs,
      vs.map((v) => (v == null ? null : y(v))),
    );
    return {
      line: linePath(segs),
      area: areaPath(segs, RIDGE_H),
      stops: compactStops(colourStops(xs, vs, 0, W)),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- y only depends on low and high
  }, [row, low, high]);
  const ahead = row.cells.findIndex((c) => c && c.t > now);
  const cell = at == null ? null : row.cells[at];
  const paint = (id: string, list: typeof stops) => (
    <linearGradient
      id={id + uid}
      gradientUnits="userSpaceOnUse"
      x1="0"
      x2={W}
      y1="0"
      y2="0"
    >
      {list.map((k, i) => (
        <stop key={i} offset={k.offset} stopColor={k.color} />
      ))}
    </linearGradient>
  );
  return (
    <svg
      viewBox={`0 0 ${W} ${RIDGE_H}`}
      aria-hidden="true"
      style={{ display: 'block', flex: 1, minWidth: 0, overflow: 'visible' }}
    >
      <defs>
        {paint('l', deepenStops(stops))}
        {paint('f', stops)}
        <linearGradient id={`v${uid}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.6" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.04" />
        </linearGradient>
        <mask
          id={`a${uid}`}
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width={W}
          height={RIDGE_H}
        >
          <rect width={W} height={RIDGE_H} fill={`url(#v${uid})`} />
        </mask>
        {ahead > 0 && (
          <mask
            id={`m${uid}`}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width={W}
            height={RIDGE_H}
          >
            <rect width={W} height={RIDGE_H} fill="#fff" fillOpacity="0.42" />
            <rect width={x(ahead)} height={RIDGE_H} fill="#fff" />
          </mask>
        )}
      </defs>
      <motion.g
        initial={reduce ? false : { clipPath: 'inset(0% 100% 0% 0%)' }}
        whileInView={{ clipPath: 'inset(0% 0% 0% 0%)' }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, delay, ease: EASE }}
      >
        {/* Holds the group at full size, so the reveal runs across the whole day. */}
        <rect width={W} height={RIDGE_H} fill="none" />
        <g mask={ahead > 0 ? `url(#m${uid})` : undefined}>
          <path d={area} fill={`url(#f${uid})`} mask={`url(#a${uid})`} />
          <path
            d={line}
            fill="none"
            stroke={`url(#l${uid})`}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </motion.g>
      {at != null && cell?.aqi != null && (
        <circle
          cx={x(at + 0.5)}
          cy={y(cell.aqi)}
          r="5"
          fill="#fff"
          stroke={COLORS.ink}
          strokeWidth="2"
        />
      )}
    </svg>
  );
}
