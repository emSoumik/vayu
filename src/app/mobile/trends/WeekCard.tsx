/** The week, hour by hour: a row per day, each one track that rises where the air got worse. Above it the numbers that sum it up, below it the hours spent at each level. Drag anywhere to read an hour; tap a day to make the numbers about that day. */
import { useId, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { AirSeries } from '../../lib/air/airSeries';
import { useI18n } from '../../i18n/useI18n';
import { hourText, weekdayLong, weekdayShort } from '../chart/impl/format';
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
  type LevelRun,
} from './hourMap';

const COPY = {
  title: { en: 'Your week, hour by hour', hi: 'आपका हफ़्ता, घंटे दर घंटे' },
  hint: {
    en: 'Each line rises when the air gets worse.',
    hi: 'हवा खराब होने पर रेखा ऊपर उठती है।',
  },
  all: { en: 'All week', hi: 'पूरा हफ़्ता' },
  today: { en: 'Today', hi: 'आज' },
  hours: { en: '{n} h', hi: '{n} घंटे' },
  average: { en: 'Average AQI', hi: 'औसत AQI' },
  soFar: { en: 'Average so far', hi: 'अब तक औसत' },
  cleanest: { en: 'Usually cleanest', hi: 'आम तौर पर सबसे साफ़' },
  heaviest: { en: 'Usually heaviest', hi: 'आम तौर पर सबसे भारी' },
  over: { en: 'Over AQI 100', hi: 'AQI 100 से ऊपर' },
  peak: { en: 'Peak · {time}', hi: 'उच्चतम · {time}' },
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
const PAD = 7;
const HOUR = (W - PAD * 2) / 24;
/** The soft casing and the solid pieces inside it. */
const CASE = 13;
const CORE = 5.5;
const DAY_W = 42;
const AVG_W = 34;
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
      r.cells.flatMap((c) => (c?.aqi != null ? [bandIndex(c.aqi)] : [])),
    );
    return [Math.min(...seen), Math.max(...seen)];
  }, [rows]);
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
            c: t(day === last ? 'soFar' : 'average'),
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
                  c: t('than', { day: weekdayLong(before.t, tz, lang) }),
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
          ...(pattern
            ? [
                { v: hourLabel(pattern.best + 1, lang), c: t('cleanest') },
                { v: hourLabel(pattern.worst + 1, lang), c: t('heaviest') },
              ]
            : [{ v: t('hours', { n: week.over }), c: t('over') }]),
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
        aria-live="polite"
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${stats.length}, auto)`,
          justifyContent: 'space-between',
          gap: SP.sm,
          margin: `${SP.lg}px 0`,
        }}
      >
        {stats.map((it) => (
          <div key={it.c} style={{ minWidth: 0 }}>
            <div
              style={{
                ...displayStyle(lang, 26, 500),
                lineHeight: 1.2,
                color: it.tone ?? COLORS.ink,
                fontVariantNumeric: 'tabular-nums',
                whiteSpace: 'nowrap',
              }}
            >
              {it.v}
            </div>
            <div style={small}>{it.c}</div>
          </div>
        ))}
      </div>

      <div
        style={{
          margin: '0 -8px',
          padding: `${SP.sm}px 10px ${SP.md}px`,
          borderRadius: 20,
          background: '#F4F5F9',
        }}
      >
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
                minHeight: 40,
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
                runs={days[i].runs}
                low={low}
                high={high}
                now={now}
                at={at?.[0] === i ? at[1] : null}
                delay={i * 0.06}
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
            marginTop: SP.xs,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {at ? (
            <div style={{ textAlign: 'center', fontWeight: 600 }}>
              {read(at)}
            </div>
          ) : (
            <div
              style={{
                position: 'absolute',
                left: DAY_W,
                right: AVG_W,
                color: COLORS.ink2,
              }}
            >
              {[0, 6, 12, 18].map((h) => (
                <span
                  key={h}
                  style={{
                    position: 'absolute',
                    left: `${(x(h) / W) * 100}%`,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {hourLabel(h, lang)}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: `${SP.md}px ${SP.xl}px`,
          marginTop: SP.lg,
        }}
      >
        {time.map(({ level, hours }) => (
          <div key={level}>
            <div
              style={{
                ...small,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: 9,
                  background: AQI_STRIP[level],
                }}
              />
              {t(`l${level}` as LevelKey)}
            </div>
            <div
              style={{
                ...displayStyle(lang, 19, 500),
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {t('hours', { n: hours })}
            </div>
          </div>
        ))}
      </div>
      <p style={{ ...small, margin: `${SP.md}px 0 0` }}>
        {t('hint')}
        {rows[last].cells.some((c) => c && c.t > now) ? ` ${t('later')}` : ''}
      </p>
    </Panel>
  );
}

/** One day: a soft casing that steps between levels, with the solid pieces inside it. */
function Track({
  row,
  runs,
  low,
  high,
  now,
  at,
  delay,
}: {
  row: HourRow;
  runs: readonly LevelRun[];
  low: number;
  high: number;
  now: number;
  at: number | null;
  delay: number;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const reduce = useReducedMotion();
  const span = high - low;
  const step = span ? Math.min(13, 24 / span) : 0;
  const y = (level: number) => CASE / 2 + 3 + (high - level) * step;
  const H = y(low) + CASE / 2 + 3;
  const ahead = row.cells.findIndex((c) => c && c.t > now);
  const cell = at == null ? null : row.cells[at];
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      aria-hidden="true"
      style={{ display: 'block', flex: 1, minWidth: 0 }}
    >
      <defs>
        <linearGradient
          id={`l${uid}`}
          gradientUnits="userSpaceOnUse"
          x1="0"
          x2="0"
          y1={y(high)}
          y2={y(low) + 0.01}
        >
          {Array.from({ length: span + 1 }, (_, i) => (
            <stop
              key={i}
              offset={span ? i / span : 0}
              stopColor={AQI_STRIP[high - i]}
            />
          ))}
        </linearGradient>
        {ahead > 0 && (
          <mask
            id={`m${uid}`}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width={W}
            height={H}
          >
            <rect width={W} height={H} fill="#fff" fillOpacity="0.45" />
            <rect width={x(ahead)} height={H} fill="#fff" />
          </mask>
        )}
      </defs>
      <motion.g
        initial={reduce ? false : { clipPath: 'inset(0% 100% 0% 0%)' }}
        whileInView={{ clipPath: 'inset(0% 0% 0% 0%)' }}
        viewport={{ once: true }}
        transition={{ duration: 0.9, delay, ease: EASE }}
      >
        {/* Holds the group at full size, so the reveal runs across the whole day. */}
        <rect width={W} height={H} fill="none" />
        <g mask={ahead > 0 ? `url(#m${uid})` : undefined}>
          <path
            d={casing(runs, y)}
            fill="none"
            stroke={`url(#l${uid})`}
            strokeOpacity="0.32"
            strokeWidth={CASE}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {runs.map((r) => (
            <line
              key={r.from}
              x1={x(r.from) + HOUR / 2}
              // A single hour is a dot; round caps need a hair of length in Safari.
              x2={x(r.to) - HOUR / 2 + 0.01}
              y1={y(r.level)}
              y2={y(r.level)}
              stroke={AQI_STRIP[r.level]}
              strokeWidth={CORE}
              strokeLinecap="round"
            />
          ))}
        </g>
      </motion.g>
      {at != null && cell?.aqi != null && (
        <circle
          cx={x(at + 0.5)}
          cy={y(bandIndex(cell.aqi))}
          r="5"
          fill="#fff"
          stroke={COLORS.ink}
          strokeWidth="2"
        />
      )}
    </svg>
  );
}

/** One line through the runs: flat along each level, down or up at the hour it changes, corners rounded. A gap in the data breaks it. */
function casing(
  runs: readonly { from: number; to: number; level: number }[],
  y: (level: number) => number,
): string {
  let out = '';
  runs.forEach((r, i) => {
    const prev = runs[i - 1];
    const next = runs[i + 1];
    const joined = prev?.to === r.from;
    const Y = y(r.level);
    const half = ((r.to - r.from) * HOUR) / 2;
    if (!joined) out += `M${x(r.from) + HOUR / 2} ${Y}`;
    if (next?.from === r.to) {
      const X = x(r.to);
      const Y2 = y(next.level);
      const k = Math.min(
        5,
        half,
        Math.abs(Y2 - Y) / 2,
        ((next.to - next.from) * HOUR) / 2,
      );
      const dir = Math.sign(Y2 - Y);
      out += `L${X - k} ${Y}Q${X} ${Y} ${X} ${Y + dir * k}L${X} ${Y2 - dir * k}Q${X} ${Y2} ${X + k} ${Y2}`;
    } else out += `L${x(r.to) - HOUR / 2 + 0.01} ${Y}`;
  });
  return out;
}
