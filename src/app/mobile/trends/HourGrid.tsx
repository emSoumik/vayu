/** The last seven days hour by hour: a row per day, a cell per hour in that hour's colour. Touch or drag to read one; the hours still to come are lighter. */
import { useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { AirSeries } from '../../lib/air/airSeries';
import { useI18n } from '../../i18n/useI18n';
import { hourText, weekdayShort } from '../chart/impl/format';
import { useCopy, type CopyTable } from '../copy';
import { bandOf, hourLabel } from '../helpers';
import { COLORS, EASE, INNER_FILL, SP, TYPE, bodyStyle } from '../theme';
import { hourColour } from '../today/day/plan';
import { hourPattern, hourRows } from './hourMap';

export const HOUR_COPY = {
  title: { en: 'Hour by hour', hi: 'घंटे दर घंटे' },
  pattern: {
    en: 'Usually cleanest around {best}, heaviest around {worst}.',
    hi: 'आम तौर पर {best} के आसपास सबसे साफ़, {worst} के आसपास सबसे भारी।',
  },
  flat: {
    en: 'No hour stands out this week.',
    hi: 'इस हफ़्ते कोई घंटा अलग नहीं दिखता।',
  },
  aria: { en: 'AQI by hour, last 7 days', hi: 'पिछले 7 दिन, हर घंटे का AQI' },
  forecast: { en: 'forecast', hi: 'पूर्वानुमान' },
} satisfies CopyTable<string>;

const ROW = 20;
const GAP = 3;
const DAY_W = 38;
const TICKS = [0, 6, 12, 18];

export function HourMap({ series, now }: { series: AirSeries; now: number }) {
  const { s, lang } = useI18n();
  const t = useCopy(HOUR_COPY);
  const reduce = useReducedMotion();
  const grid = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<[number, number] | null>(null);
  const tz = series.timeZone;
  const rows = useMemo(() => hourRows(series, now), [series, now]);
  const pattern = useMemo(() => hourPattern(rows, now), [rows, now]);
  if (!rows.length) return null;

  const cell = at ? (rows[at[0]]?.cells[at[1]] ?? null) : null;
  const read = (r: number, h: number) => {
    const c = rows[r]?.cells[h];
    if (!c || c.aqi == null) return '–';
    return `${weekdayShort(c.t, tz, lang)} ${hourText(c.t, tz, lang)} · AQI ${Math.round(c.aqi)}, ${s(bandOf(c.aqi).label)}${c.t > now ? `, ${t('forecast')}` : ''}`;
  };
  const line = at
    ? read(at[0], at[1])
    : pattern
      ? t('pattern', {
          best: hourLabel(pattern.best + 1, lang),
          worst: hourLabel(pattern.worst + 1, lang),
        })
      : t('flat');
  const pick = (x: number, y: number) => {
    const b = grid.current?.getBoundingClientRect();
    if (!b || !b.width) return;
    const clampTo = (v: number, n: number) =>
      Math.max(0, Math.min(n - 1, Math.floor(v)));
    setAt([
      clampTo(((y - b.top) / b.height) * rows.length, rows.length),
      clampTo(((x - b.left) / b.width) * 24, 24),
    ]);
  };
  const pos = at ? at[0] * 24 + at[1] : rows.length * 24 - 1;

  return (
    <div>
      <p
        aria-live="polite"
        style={{
          ...bodyStyle(lang, TYPE.body),
          display: 'flex',
          alignItems: 'center',
          gap: SP.sm,
          lineHeight: 1.4,
          minHeight: 42,
          margin: `0 0 ${SP.sm}px`,
          color: at ? COLORS.ink : COLORS.ink2,
          fontWeight: at ? 600 : 400,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {cell?.aqi != null && (
          <span
            aria-hidden="true"
            style={{
              width: 10,
              height: 10,
              flexShrink: 0,
              borderRadius: 3,
              background: `rgb(${hourColour(cell.aqi).join(',')})`,
            }}
          />
        )}
        {line}
      </p>
      <div style={{ display: 'flex' }}>
        <div aria-hidden="true" style={{ width: DAY_W, flexShrink: 0 }}>
          {rows.map((r, i) => (
            <div
              key={r.key}
              style={{
                ...bodyStyle(lang, 12),
                height: ROW + GAP,
                lineHeight: `${ROW}px`,
                color:
                  (at ? at[0] : rows.length - 1) === i
                    ? COLORS.ink
                    : COLORS.ink2,
                fontWeight: i === rows.length - 1 ? 600 : 400,
              }}
            >
              {weekdayShort(r.t, tz, lang)}
            </div>
          ))}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            ref={grid}
            role="slider"
            tabIndex={0}
            className="app-focus"
            aria-label={t('aria')}
            aria-valuemin={0}
            aria-valuemax={rows.length * 24 - 1}
            aria-valuenow={pos}
            aria-valuetext={at ? read(at[0], at[1]) : line}
            onPointerDown={(e) => pick(e.clientX, e.clientY)}
            onPointerMove={(e) => {
              if (e.pointerType === 'mouse' || e.buttons)
                pick(e.clientX, e.clientY);
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse') setAt(null);
            }}
            onBlur={() => setAt(null)}
            onKeyDown={(e) => {
              const d = {
                ArrowRight: 1,
                ArrowLeft: -1,
                ArrowDown: 24,
                ArrowUp: -24,
              }[e.key];
              if (!d) return;
              e.preventDefault();
              const n = Math.max(0, Math.min(rows.length * 24 - 1, pos + d));
              setAt([Math.floor(n / 24), n % 24]);
            }}
            style={{
              borderRadius: 6,
              touchAction: 'pan-y',
              cursor: 'crosshair',
              userSelect: 'none',
              WebkitUserSelect: 'none',
              WebkitTapHighlightColor: 'transparent',
            }}
          >
            {rows.map((r, i) => (
              <motion.div
                key={r.key}
                initial={reduce ? false : { opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, ease: EASE, delay: i * 0.05 }}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(24, minmax(0, 1fr))',
                  columnGap: 2,
                  height: ROW,
                  marginBottom: GAP,
                }}
              >
                {r.cells.map((c, h) => (
                  <span
                    key={h}
                    style={{
                      borderRadius: 3,
                      background:
                        c?.aqi != null
                          ? `rgb(${hourColour(c.aqi).join(',')})`
                          : INNER_FILL,
                      opacity: c && c.t > now ? 0.4 : 1,
                      boxShadow:
                        at && at[0] === i && at[1] === h
                          ? `0 0 0 2px ${COLORS.ink}`
                          : undefined,
                    }}
                  />
                ))}
              </motion.div>
            ))}
          </div>
          <div
            aria-hidden="true"
            style={{
              ...bodyStyle(lang, 12),
              position: 'relative',
              height: 18,
              marginTop: 2,
              color: COLORS.ink2,
            }}
          >
            {TICKS.map((h) => (
              <span
                key={h}
                style={{ position: 'absolute', left: `${(h / 24) * 100}%` }}
              >
                {hourLabel(h, lang)}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
