/** The week as seven pills: each runs from the day's lowest AQI to its highest on one shared scale, split at the average: full colour above it, pale below. The averages stand in one row below, so the days compare at a glance. One headline sums it up; tapping a day makes the headline about that day. */
import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { AirSeries } from '../../lib/air/airSeries';
import { useI18n } from '../../i18n/useI18n';
import { hourText, weekdayLong, weekdayShort } from '../chart/impl/format';
import { useCopy, type CopyTable } from '../copy';
import {
  COLORS,
  EASE,
  PRESS,
  PRESS_T,
  SP,
  TYPE,
  bodyStyle,
  displayStyle,
} from '../theme';
import { plainOf } from '../today/day/marked';
import { SettleWords, StillWords } from '../today/day/SettleWords';
import {
  airColour,
  dayRange,
  hourRows,
  rangeFill,
  weekEnds,
  type DayRange,
} from './weekDays';

const COPY = {
  ends: {
    en: '*{best} was your cleanest day.* {worst} was the heaviest.',
    hi: '*{best} सबसे साफ़ दिन रहा।* {worst} सबसे भारी।',
  },
  steady: {
    en: '*A steady week,* with little between the days.',
    hi: '*पूरे हफ़्ते हवा एक जैसी रही,* दिनों में ज़्यादा फ़र्क नहीं।',
  },
  day: {
    en: '*{day} averaged {avg}.* Heaviest at {highAt}, lightest at {lowAt}.',
    hi: '*{day} का औसत {avg} रहा।* {highAt} पर सबसे भारी, {lowAt} पर सबसे हल्की।',
  },
  flat: {
    en: '*{day} averaged {avg},* steady all day.',
    hi: '*{day} का औसत {avg} रहा,* दिन भर एक जैसा।',
  },
  open: {
    en: '*Today averages {avg} so far.* From {low} to {high} with the hours ahead.',
    hi: '*आज अब तक का औसत {avg} है।* आने वाले घंटे मिलाकर {low} से {high}।',
  },
  ahead: {
    en: '*Today looks set to run from {low} to {high}.*',
    hi: '*आज {low} से {high} तक रहने का अनुमान है।*',
  },
  today: { en: 'Today', hi: 'आज' },
  group: {
    en: 'AQI for each of the last 7 days',
    hi: 'पिछले 7 दिनों का AQI',
  },
  dayAria: {
    en: '{day}: average {avg}, lowest {low}, highest {high}',
    hi: '{day}: औसत {avg}, सबसे कम {low}, सबसे ज़्यादा {high}',
  },
  key: {
    en: 'Average below, marked by the gap.',
    hi: 'नीचे औसत है, पिल में खाली जगह पर।',
  },
  later: { en: 'Outline is forecast.', hi: 'रेखा पूर्वानुमान है।' },
} satisfies CopyTable<string>;

/** From the top of the highest pill to the foot of the lowest. */
const PLOT_H = 236;
const PILL_W = 28;
/** The shortest pill is a circle. */
const MIN_H = PILL_W;
/** The gap at the average. */
const GAP = 3;
/** Room for the number above and below a pill. */
const NUM = 22;
/** A quiet week still spans this many points, so a small wobble stays small. */
const MIN_SPAN = 24;
const FADE = 'opacity 260ms cubic-bezier(0.23,1,0.32,1)';

export function Week({ series, now }: { series: AirSeries; now: number }) {
  const { lang } = useI18n();
  const t = useCopy(COPY);
  const tz = series.timeZone;
  const [picked, setPicked] = useState<string | null>(null);
  const days = useMemo(
    () => hourRows(series, now).flatMap((r) => dayRange(r, now) ?? []),
    [series, now],
  );
  const lineH = Math.round(24 * (lang === 'en' ? 1.24 : 1.4));
  if (!days.length) return null;

  const lows = Math.min(...days.map((d) => d.low.aqi));
  const highs = Math.max(...days.map((d) => d.high.aqi));
  const spare = Math.max(0, MIN_SPAN - (highs - lows)) / 2;
  const ceiling = highs + spare;
  const perPoint =
    (PLOT_H - MIN_H) / Math.max(MIN_SPAN, highs - lows + spare * 2);
  const y = (aqi: number) => (ceiling - aqi) * perPoint;

  const day = days.find((d) => d.key === picked);
  const ends = weekEnds(days);
  const long = (d: DayRange) => weekdayLong(d.t, tz, lang);
  const n = Math.round;
  const nb = (time: string) => time.replace(/\s/g, '\u00a0');
  const about = (d: DayRange) => {
    const low = n(d.low.aqi);
    const high = n(d.high.aqi);
    if (!d.past) return t('ahead', { low, high });
    const avg = d.past.average;
    if (d.open) return t('open', { avg, low, high });
    if (low === high) return t('flat', { day: long(d), avg });
    return t('day', {
      day: long(d),
      avg,
      highAt: nb(hourText(d.high.t, tz, lang)),
      lowAt: nb(hourText(d.low.t, tz, lang)),
    });
  };
  const whole = ends
    ? t('ends', { best: long(ends.best), worst: long(ends.worst) })
    : t('steady');
  const text = day ? about(day) : whole;

  return (
    <div>
      <h2
        aria-live="polite"
        aria-label={plainOf(text)}
        style={{
          ...displayStyle(lang, 24),
          display: 'grid',
          lineHeight: `${lineH}px`,
          // The words carry their own side space.
          margin: '0 -3px',
          textWrap: 'balance',
        }}
      >
        {/* Every day's words hold their room, so the pills never move. */}
        {[whole, ...days.map(about)].map((x, k) => (
          <span
            key={k}
            aria-hidden="true"
            style={{ gridArea: '1 / 1', visibility: 'hidden' }}
          >
            <StillWords text={x} />
          </span>
        ))}
        <span style={{ gridArea: '1 / 1', position: 'relative' }}>
          <SettleWords text={text} first={false} />
        </span>
      </h2>
      <div
        role="group"
        aria-label={t('group')}
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`,
          marginTop: SP.lg,
        }}
      >
        {days.map((d, i) => {
          const last = i === days.length - 1;
          const name = last ? t('today') : weekdayShort(d.t, tz, lang);
          return (
            <motion.button
              key={d.key}
              type="button"
              className="app-focus"
              aria-pressed={d.key === picked}
              aria-label={t('dayAria', {
                day: last ? name : long(d),
                avg: d.past?.average ?? '–',
                low: n(d.low.aqi),
                high: n(d.high.aqi),
              })}
              onClick={() => setPicked(d.key === picked ? null : d.key)}
              whileTap={{ scale: PRESS }}
              transition={PRESS_T}
              style={{
                display: 'block',
                minWidth: 0,
                padding: 0,
                border: 'none',
                borderRadius: 16,
                background: 'transparent',
                color: COLORS.ink,
                cursor: 'pointer',
                touchAction: 'manipulation',
                WebkitTapHighlightColor: 'transparent',
              }}
            >
              <span
                style={{
                  display: 'block',
                  opacity: day && day !== d ? 0.32 : 1,
                  transition: FADE,
                }}
              >
                <DayPill day={d} y={y} delay={i * 0.04} />
                <span
                  style={{
                    ...displayStyle(lang, 19),
                    display: 'block',
                    marginTop: SP.md,
                    lineHeight: '24px',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {d.past?.average ?? '–'}
                </span>
                <span
                  style={{
                    ...bodyStyle(lang, TYPE.caption),
                    display: 'block',
                    marginTop: 2,
                    whiteSpace: 'nowrap',
                    fontWeight: last || d === day ? 600 : 400,
                    color: last || d === day ? COLORS.ink : COLORS.ink2,
                  }}
                >
                  {name}
                </span>
              </span>
            </motion.button>
          );
        })}
      </div>
      <p
        style={{
          ...bodyStyle(lang, TYPE.caption),
          margin: `${SP.lg}px 0 0`,
          color: COLORS.ink2,
        }}
      >
        {t('key')}
        {reachesAhead(days[days.length - 1]) && ` ${t('later')}`}
      </p>
    </div>
  );
}

/** Whether the hours still to come go beyond what today has been. */
const reachesAhead = ({ past, low, high }: DayRange) =>
  !past || low.aqi < past.low || high.aqi > past.high;

function DayPill({
  day,
  y,
  delay,
}: {
  day: DayRange;
  y: (aqi: number) => number;
  delay: number;
}) {
  const reduce = useReducedMotion();
  const top = y(day.high.aqi);
  const height = y(day.low.aqi) - top + MIN_H;
  const { past } = day;
  const pastTop = past ? y(past.high) - top : 0;
  const pastH = past ? y(past.low) - y(past.high) + MIN_H : 0;
  /** Where the average falls, from the top of the past part. */
  const split = past ? y(past.average) - y(past.high) + MIN_H / 2 : 0;
  const number = {
    position: 'absolute',
    left: 0,
    right: 0,
    fontSize: 12,
    lineHeight: `${NUM}px`,
    color: COLORS.ink2,
    fontVariantNumeric: 'tabular-nums',
  } as const;
  return (
    <span
      aria-hidden="true"
      style={{
        display: 'block',
        position: 'relative',
        height: PLOT_H + NUM * 2,
      }}
    >
      <span style={{ ...number, top }}>{Math.round(day.high.aqi)}</span>
      <motion.span
        initial={
          reduce
            ? false
            : { clipPath: `inset(50% 0% 50% 0% round ${PILL_W / 2}px)` }
        }
        whileInView={{
          clipPath: `inset(0% 0% 0% 0% round ${PILL_W / 2}px)`,
        }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, delay, ease: EASE }}
        style={{
          position: 'absolute',
          top: top + NUM,
          left: '50%',
          x: '-50%',
          width: `min(${PILL_W}px, calc(100% - 4px))`,
          height,
        }}
      >
        {reachesAhead(day) && (
          <span
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: PILL_W / 2,
              border: `1.5px solid ${airColour(past?.average ?? day.high.aqi)}`,
              opacity: 0.6,
            }}
          />
        )}
        {past && (
          <span
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: pastTop,
              height: pastH,
              borderRadius: PILL_W / 2,
              overflow: 'hidden',
            }}
          >
            <span
              style={{
                position: 'absolute',
                inset: `0 0 ${pastH - split + GAP / 2}px`,
                background: rangeFill(past.high, past.average),
              }}
            />
            <span
              style={{
                position: 'absolute',
                inset: `${split + GAP / 2}px 0 0`,
                background: rangeFill(past.average, past.low),
                opacity: 0.45,
              }}
            />
          </span>
        )}
      </motion.span>
      <span style={{ ...number, top: top + NUM + height }}>
        {Math.round(day.low.aqi)}
      </span>
    </span>
  );
}
