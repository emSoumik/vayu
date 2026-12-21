/** Trends parts. A week of flat bars (one per day, in its band colour: the picked day full, the rest lighter), the AQI 100 line, and a spring-morphing number. */
import { useEffect, type CSSProperties, type KeyboardEvent } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import type { AirDaySummary } from '../../lib/air';
import { useI18n } from '../../i18n/useI18n';
import { weekdayName } from '../format';
import {
  AQI_STRIP,
  DUR,
  EASE_INOUT,
  EASE,
  SPRING,
  SP,
  TYPE,
  COLORS,
  bandIndex,
  bodyStyle,
} from '../theme';

/** A number that glides to its new value (instant under reduced motion). */
export function Num({
  value,
  size,
  family,
  style,
}: {
  value: number;
  size: number;
  family?: string;
  style?: CSSProperties;
}) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => String(Math.round(v)));
  useEffect(() => {
    if (reduce) {
      mv.set(value);
      return;
    }
    const c = animate(mv, value, SPRING);
    return () => c.stop();
  }, [value, reduce, mv]);
  return (
    <motion.span
      style={{
        fontFamily: family,
        fontSize: size,
        fontVariantNumeric: 'tabular-nums',
        ...style,
      }}
    >
      {text}
    </motion.span>
  );
}

/** Column geometry (px), all in normal flow: a row of values, the plot (bars grow from its floor), a row of weekdays. The values sit in their own row, so the AQI 100 line never runs through a number. */
const NUM = 0;
const NUM_GAP = 0;
const PLOT = 120;
const DAY = 16;
const DAY_GAP = SP.sm;
const FOOT = DAY + DAY_GAP;
const COL = NUM + NUM_GAP + PLOT + FOOT;
const BAR_W = 28;
const MIN_BAR = 10;
/** The days that are not picked: the same colour, lighter. */
const REST = 0.45;
/** AQI 100: the line between fair and unhealthy air, drawn once across the week. */
const LIMIT = 100;
const FADE =
  'opacity 250ms cubic-bezier(0.23,1,0.32,1), color 250ms cubic-bezier(0.23,1,0.32,1)';

export function Pebbles({
  days,
  selected,
  today,
  onSelect,
}: {
  days: readonly AirDaySummary[];
  selected: number;
  today: string;
  onSelect: (i: number) => void;
}) {
  const { s, lang } = useI18n();
  const reduce = useReducedMotion();
  const top = Math.max(LIMIT * 1.1, ...days.map((d) => d.meanAqi ?? 0));
  const move = (e: KeyboardEvent, i: number) => {
    const next =
      e.key === 'ArrowRight' || e.key === 'ArrowDown'
        ? i + 1
        : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
          ? i - 1
          : null;
    if (next == null) return;
    e.preventDefault();
    const n = Math.max(0, Math.min(days.length - 1, next));
    const group = e.currentTarget.parentElement; // read now: React clears currentTarget once the handler returns
    onSelect(n);
    requestAnimationFrame(() =>
      (group?.children[n] as HTMLElement | undefined)?.focus(),
    );
  };
  return (
    <div>
      <div style={{ position: 'relative' }}>
        <div
          role="radiogroup"
          aria-label={s('v3TrPick')}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(' + days.length + ', minmax(0, 1fr))',
            gap: 4,
          }}
        >
          {days.map((d, i) => {
            const on = i === selected;
            const mean = d.meanAqi;
            const barH =
              mean == null
                ? 0
                : Math.max(
                    MIN_BAR,
                    Math.round((Math.min(mean, top) / top) * PLOT),
                  );
            const hue = mean == null ? COLORS.ink3 : AQI_STRIP[bandIndex(mean)];
            const day = weekdayName(lang, d.date, 'long');
            const isToday = d.date === today;
            const aria =
              mean == null
                ? s('trDayAriaNone', { day })
                : d.maxAqi != null
                  ? s('trDayAria', { day, mean, max: d.maxAqi })
                  : s('trDayAriaMean', { day, mean });
            const delay = i * DUR.stagger;
            return (
              <button
                key={d.date}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={(isToday ? s('v3TrToday') + ', ' : '') + aria}
                tabIndex={on ? 0 : -1}
                onClick={() => onSelect(i)}
                onKeyDown={(e) => move(e, i)}
                className="app-focus app-tap"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  height: COL,
                  minWidth: 0,
                  padding: 0,
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                  touchAction: 'manipulation',
                  WebkitTapHighlightColor: 'transparent',
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'center',
                    width: '100%',
                    height: PLOT,
                  }}
                >
                  {mean != null && (
                    <span
                      style={{
                        display: 'block',
                        width: BAR_W,
                        height: barH,
                        overflow: 'hidden',
                        borderRadius: '8px 8px 3px 3px',
                        opacity: on ? 1 : REST,
                        transition: FADE,
                      }}
                    >
                      <motion.span
                        initial={reduce ? false : { y: '100%' }}
                        animate={{ y: 0 }}
                        transition={
                          reduce
                            ? { duration: 0 }
                            : { duration: DUR.sky, ease: EASE, delay }
                        }
                        style={{
                          display: 'block',
                          width: '100%',
                          height: '100%',
                          background: hue,
                        }}
                      />
                    </span>
                  )}
                </span>
                <span
                  aria-hidden="true"
                  style={{
                    display: 'block',
                    height: DAY,
                    marginTop: DAY_GAP,
                    ...bodyStyle(lang, TYPE.caption),
                    fontWeight: 500,
                    lineHeight: DAY + 'px',
                    color: on ? COLORS.ink : COLORS.ink2,
                    transition: FADE,
                  }}
                >
                  {weekdayName(lang, d.date, 'short')}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** Same geometry as Pebbles (a value, a bar, a weekday) plus the AQI 100 legend line while the week loads. */
export function PebblesSkeleton({ label }: { label: string }) {
  const reduce = useReducedMotion();
  const fill = 'rgba(16,22,43,0.06)';
  return (
    <motion.div
      role="status"
      aria-busy="true"
      aria-label={label}
      animate={reduce ? undefined : { opacity: [0.55, 0.95, 0.55] }}
      transition={{ duration: 1.8, repeat: Infinity, ease: EASE_INOUT }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
          gap: 4,
        }}
      >
        {[70, 96, 58, 110, 84, 66, 90].map((h, i) => (
          <span
            key={i}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              height: COL,
            }}
          >
            <span
              style={{ display: 'flex', alignItems: 'flex-end', height: PLOT }}
            >
              <span
                style={{
                  display: 'block',
                  width: BAR_W,
                  height: Math.round(h * 0.9),
                  borderRadius: '8px 8px 3px 3px',
                  background: fill,
                }}
              />
            </span>
            <span
              style={{
                display: 'block',
                width: 22,
                height: 12,
                marginTop: DAY_GAP + 2,
                borderRadius: 6,
                background: fill,
              }}
            />
          </span>
        ))}
      </div>
    </motion.div>
  );
}
