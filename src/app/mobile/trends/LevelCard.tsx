/** One day by level: how long the air was heavy, its cleanest hour, how it compares with the day before; the day as one track that steps between levels; and the time spent at each. Drag along the track to read an hour. The hours still to come are lighter. */
import { useId, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { AirSeries } from '../../lib/air/airSeries';
import { useI18n } from '../../i18n/useI18n';
import { hourText, weekdayLong } from '../chart/impl/format';
import { CARD_FILL } from '../chrome/metricSegments';
import { useCopy, type CopyTable } from '../copy';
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
import { dayLevels, hourRows } from './hourMap';

export const LEVEL_COPY = {
  title: { en: '{day} by level', hi: '{day}, स्तर के हिसाब से' },
  today: { en: 'Today', hi: 'आज' },
  hours: { en: '{n} h', hi: '{n} घंटे' },
  over: { en: 'Over AQI 100', hi: 'AQI 100 से ऊपर' },
  cleanest: { en: 'Cleanest hour', hi: 'सबसे साफ़ घंटा' },
  than: { en: 'than {day}', hi: '{day} से' },
  aria: { en: 'AQI through the day', hi: 'दिन भर का AQI' },
  forecast: { en: 'forecast', hi: 'पूर्वानुमान' },
  later: {
    en: 'The lighter part is forecast.',
    hi: 'हल्का हिस्सा पूर्वानुमान है।',
  },
  l0: { en: 'Good', hi: 'अच्छी' },
  l1: { en: 'Moderate', hi: 'ठीक-ठाक' },
  l2: { en: 'Sensitive', hi: 'संवेदनशील' },
  l3: { en: 'Unhealthy', hi: 'खराब' },
  l4: { en: 'Very unhealthy', hi: 'बहुत खराब' },
  l5: { en: 'Hazardous', hi: 'खतरनाक' },
} satisfies CopyTable<string>;

type LevelKey = 'l0' | 'l1' | 'l2' | 'l3' | 'l4' | 'l5';

const W = 300;
const PAD = 12;
const HOUR = (W - PAD * 2) / 24;
const STEP = 32;
/** The soft casing and the solid pieces inside it. */
const CASE = 20;
const CORE = 10;
const x = (h: number) => PAD + h * HOUR;

export function LevelCard({
  series,
  now,
  date,
}: {
  series: AirSeries;
  now: number;
  /** A local date key; null shows today. */
  date: string | null;
}) {
  const { lang } = useI18n();
  const t = useCopy(LEVEL_COPY);
  const reduce = useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<number | null>(null);
  const tz = series.timeZone;
  const rows = useMemo(() => hourRows(series, now), [series, now]);
  const found = date ? rows.findIndex((r) => r.key === date) : -1;
  const index = found >= 0 ? found : rows.length - 1;
  const row = rows[index];
  const d = useMemo(
    () => (row ? dayLevels(row, rows[index - 1] ?? null, now) : null),
    [row, rows, index, now],
  );
  // Every day shares one scale, so the card keeps its height and days compare.
  const [low, high] = useMemo(() => {
    const seen = rows.flatMap((r) =>
      r.cells.flatMap((c) => (c?.aqi != null ? [bandIndex(c.aqi)] : [])),
    );
    return [Math.min(...seen), Math.max(...seen)];
  }, [rows]);
  if (!row || !d || !d.runs.length) return null;

  const y = (level: number) => CASE / 2 + 8 + (high - level) * STEP;
  const H = y(low) + CASE / 2 + 8;
  const isToday = index === rows.length - 1;
  const ahead = isToday ? row.cells.findIndex((c) => c && c.t > now) : -1;
  const cell = at == null ? null : row.cells[at];
  const readAt = (h: number) => {
    const c = row.cells[h];
    if (!c || c.aqi == null) return '–';
    return `${hourText(c.t, tz, lang)} · AQI ${Math.round(c.aqi)}, ${t(`l${bandIndex(c.aqi)}` as LevelKey)}${c.t > now ? `, ${t('forecast')}` : ''}`;
  };
  const pick = (clientX: number) => {
    const b = box.current?.getBoundingClientRect();
    if (!b?.width) return;
    const h = Math.floor((((clientX - b.left) / b.width) * W - PAD) / HOUR);
    setAt(Math.max(0, Math.min(23, h)));
  };
  const path = casing(d.runs, y);
  const best = d.best == null ? null : row.cells[d.best];
  const before = rows[index - 1];
  const stats: { v: string; c: string; tone?: string }[] = [
    { v: t('hours', { n: d.over }), c: t('over') },
    ...(best ? [{ v: hourText(best.t, tz, lang), c: t('cleanest') }] : []),
    ...(d.change != null && before
      ? [
          {
            v: `${d.change < 0 ? '↓' : d.change > 0 ? '↑' : ''}${d.change ? ' ' : ''}${Math.abs(d.change)}%`,
            c: t('than', { day: weekdayLong(before.t, tz, lang) }),
            tone:
              d.change < 0 ? '#1F7F4F' : d.change > 0 ? '#B4442F' : undefined,
          },
        ]
      : []),
  ];
  const small = { ...bodyStyle(lang, TYPE.caption), color: COLORS.ink2 };

  return (
    <div
      style={{
        padding: SP.lg,
        borderRadius: 28,
        background: CARD_FILL,
        border: `1px solid ${COLORS.hairline}`,
      }}
    >
      <h3 style={{ ...displayStyle(lang, 19), margin: 0 }}>
        {t('title', {
          day: isToday ? t('today') : weekdayLong(row.t, tz, lang),
        })}
      </h3>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: SP.sm,
          margin: `${SP.lg}px 0`,
        }}
      >
        {stats.map((it) => (
          <div key={it.c} style={{ minWidth: 0 }}>
            <div
              style={{
                ...displayStyle(lang, 25, 500),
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
        ref={box}
        role="slider"
        tabIndex={0}
        className="app-focus"
        aria-label={t('aria')}
        aria-valuemin={0}
        aria-valuemax={23}
        aria-valuenow={at ?? 0}
        aria-valuetext={readAt(at ?? 0)}
        onPointerDown={(e) => pick(e.clientX)}
        onPointerMove={(e) => {
          if (e.pointerType === 'mouse' || e.buttons) pick(e.clientX);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === 'mouse') setAt(null);
        }}
        onBlur={() => setAt(null)}
        onKeyDown={(e) => {
          const step = {
            ArrowRight: 1,
            ArrowUp: 1,
            ArrowLeft: -1,
            ArrowDown: -1,
          }[e.key];
          if (!step) return;
          e.preventDefault();
          setAt(Math.max(0, Math.min(23, (at ?? 0) + (at == null ? 0 : step))));
        }}
        style={{
          padding: `${SP.sm}px 0 ${SP.md}px`,
          borderRadius: 18,
          background: '#F3F4F8',
          cursor: 'pointer',
          touchAction: 'pan-y',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          WebkitTapHighlightColor: 'transparent',
        }}
      >
        <svg
          viewBox={`0 0 ${W} ${H}`}
          width="100%"
          aria-hidden="true"
          style={{ display: 'block' }}
        >
          <defs>
            <linearGradient
              id={`lv${uid}`}
              gradientUnits="userSpaceOnUse"
              x1="0"
              x2="0"
              y1={y(high)}
              y2={y(low) + 0.01}
            >
              {Array.from({ length: high - low + 1 }, (_, i) => (
                <stop
                  key={i}
                  offset={high === low ? 0 : i / (high - low)}
                  stopColor={AQI_STRIP[high - i]}
                />
              ))}
            </linearGradient>
            {ahead > 0 && (
              <linearGradient id={`fc${uid}`}>
                <stop offset={x(ahead) / W} stopColor="#fff" />
                <stop
                  offset={x(ahead) / W}
                  stopColor="#fff"
                  stopOpacity="0.5"
                />
              </linearGradient>
            )}
            {ahead > 0 && (
              <mask
                id={`mk${uid}`}
                maskUnits="userSpaceOnUse"
                x="0"
                y="0"
                width={W}
                height={H}
              >
                <rect width={W} height={H} fill={`url(#fc${uid})`} />
              </mask>
            )}
          </defs>
          {Array.from({ length: high - low + 1 }, (_, i) => (
            <line
              key={i}
              x1={PAD}
              x2={W - PAD}
              y1={y(low + i)}
              y2={y(low + i)}
              stroke={COLORS.ink}
              strokeOpacity="0.07"
              strokeDasharray="1 5"
              strokeLinecap="round"
            />
          ))}
          <motion.g
            key={row.key}
            initial={reduce ? false : { clipPath: 'inset(0% 100% 0% 0%)' }}
            animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
            transition={{ duration: 0.9, ease: EASE }}
          >
            {/* Holds the group at full size, so the reveal runs across the whole day. */}
            <rect width={W} height={H} fill="none" />
            <g mask={ahead > 0 ? `url(#mk${uid})` : undefined}>
              <path
                d={path}
                fill="none"
                stroke={`url(#lv${uid})`}
                strokeOpacity="0.36"
                strokeWidth={CASE}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {d.runs.map((r) => (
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
            <>
              <line
                x1={x(at + 0.5)}
                x2={x(at + 0.5)}
                y1="0"
                y2={H}
                stroke={COLORS.ink}
                strokeOpacity="0.35"
              />
              <circle
                cx={x(at + 0.5)}
                cy={y(bandIndex(cell.aqi))}
                r="5"
                fill="#fff"
                stroke={COLORS.ink}
                strokeWidth="2"
              />
            </>
          )}
        </svg>
        <div
          style={{
            ...bodyStyle(lang, TYPE.caption),
            display: 'flex',
            justifyContent: at == null ? 'space-between' : 'center',
            minHeight: 20,
            padding: `0 ${SP.md}px`,
            marginTop: SP.xs,
            color: at == null ? COLORS.ink2 : COLORS.ink,
            fontWeight: at == null ? 400 : 600,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {at == null
            ? [0, 6, 12, 18, 23].map((h) => {
                const c = row.cells[h];
                return <span key={h}>{c ? hourText(c.t, tz, lang) : ''}</span>;
              })
            : readAt(at)}
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          gap: `${SP.md}px ${SP.lg}px`,
          marginTop: SP.lg,
        }}
      >
        {d.time.map(({ level, hours }) => (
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
      {ahead > 0 && (
        <div style={{ ...small, marginTop: SP.md }}>{t('later')}</div>
      )}
    </div>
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
      const k = Math.min(9, half, ((next.to - next.from) * HOUR) / 2);
      const dir = Math.sign(Y2 - Y);
      out += `L${X - k} ${Y}Q${X} ${Y} ${X} ${Y + dir * k}L${X} ${Y2 - dir * k}Q${X} ${Y2} ${X + k} ${Y2}`;
    } else out += `L${x(r.to) - HOUR / 2 + 0.01} ${Y}`;
  });
  return out;
}
