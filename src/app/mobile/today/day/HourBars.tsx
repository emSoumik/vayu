/** The day as slim bars, one per hour: taller when the air is worse, each in its own hour's colour and melting away at the foot. One stretch glows at a time while the rest rests; under it, what to do then. Plays through the rest of the day once, then settles on now. A tap takes over. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { Lang } from '../../../i18n/useI18n';
import {
  COLORS,
  INNER_FILL,
  PRESS,
  PRESS_T,
  SP,
  TYPE,
  bodyStyle,
  displayStyle,
} from '../../theme';
import {
  END_HOUR,
  FIRST_HOUR,
  barScale,
  hourColour,
  tickHours,
  type DayPlan,
} from './plan';

const HEIGHT = 84;
const LOW = 30;
const BAR_W = 12;
const CALM = 'cubic-bezier(0.3,0.5,0.3,1)';
/** How long the light rests on a stretch: long enough to read two short lines. */
const DWELL_MS = 3200;
/** The first look at the page belongs to the number and the paragraph. */
const START_MS = 1600;
/** Bars this near to the lit stretch catch some of its light, so it has no edge. */
const SPILL = [1, 0.42, 0.12];
const REST = 0.38;

const x = (hour: number) =>
  ((hour - FIRST_HOUR) / (END_HOUR - FIRST_HOUR)) * 100;

function barFill(aqi: number): string {
  const c = hourColour(aqi).join(',');
  const g = `linear-gradient(180deg, rgb(${c}) 0%, rgba(${c},0.95) 35%, rgba(${c},0.68) 75%, rgba(${c},0.36) 100%)`;
  return g;
}

/** Days already played in this session: coming back to Today does not replay them. */
const played = new Set<string>();

export interface StretchText {
  title: string;
  advice: string;
}

export function HourBars({
  plan,
  texts,
  only,
  nowHour,
  lookHour,
  playKey,
  playable,
  lang,
  label,
  hourLabel,
  onOpen,
}: {
  plan: DayPlan;
  texts: StretchText[];
  /** Set when only now can be described: every bar is lit evenly and nothing plays. */
  only: StretchText | null;
  /** The current time as a local hour with its minutes (14.5). */
  nowHour: number;
  /** An hour chosen on the dial or the chart, or null. */
  lookHour: number | null;
  playKey: string;
  playable: boolean;
  lang: Lang;
  label: string;
  hourLabel: (hour: number) => string;
  /** Opens the full guide for a stretch (null: for now). */
  onOpen: (index: number | null) => void;
}) {
  const reduce = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [step, setStep] = useState<number | null>(null);
  const { stretches, hours, current } = plan;

  // Another day or place starts afresh.
  const [shownKey, setShownKey] = useState(playKey);
  if (shownKey !== playKey) {
    setShownKey(playKey);
    setPicked(null);
    setStep(null);
  }

  // Choosing an hour elsewhere lets go of a tapped stretch, so "Now" really returns to now.
  if (lookHour != null && picked != null) setPicked(null);

  const looked =
    lookHour == null || plan.tomorrow
      ? -1
      : stretches.findIndex((s) => lookHour >= s.from && lookHour < s.to);
  const free = picked == null && looked < 0;
  const selected = Math.min(
    stretches.length - 1,
    looked >= 0 ? looked : (picked ?? step ?? current),
  );
  const canPlay =
    playable && free && !only && !reduce && stretches.length - current > 1;

  // Start once, the first time the bars are really on screen.
  useEffect(() => {
    const el = root.current;
    if (!el || !canPlay || played.has(playKey)) return;
    if (typeof IntersectionObserver === 'undefined') return;
    let timer = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        window.clearTimeout(timer);
        if (!entry.isIntersecting) return;
        timer = window.setTimeout(() => {
          played.add(playKey);
          setStep(current);
        }, START_MS);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      window.clearTimeout(timer);
      io.disconnect();
    };
  }, [canPlay, playKey, current]);

  useEffect(() => {
    if (step == null) return;
    if (!canPlay) {
      setStep(null);
      return;
    }
    const timer = window.setTimeout(
      () => setStep(step + 1 < stretches.length ? step + 1 : null),
      DWELL_MS,
    );
    return () => window.clearTimeout(timer);
  }, [step, canPlay, stretches.length]);

  const scale = useMemo(() => barScale(hours), [hours]);
  const lit = stretches[selected];
  const dotAt = plan.tomorrow
    ? null
    : looked >= 0 && lookHour != null
      ? lookHour + 0.5
      : step != null && free
        ? stretches[step].to - (stretches[step].to === END_HOUR ? 0.3 : 0)
        : nowHour;
  const text = only ?? texts[selected];
  const ticks = tickHours(plan);
  const captionH = Math.round(TYPE.caption * (lang === 'en' ? 1.5 : 1.65));

  return (
    <div ref={root}>
      <div
        role="group"
        aria-label={label}
        style={{ position: 'relative', height: HEIGHT }}
      >
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            gridTemplateColumns: `repeat(${END_HOUR - FIRST_HOUR}, 1fr)`,
            alignItems: 'end',
            justifyItems: 'center',
          }}
        >
          {hours.map((h, i) => {
            const away =
              h.hour < lit.from
                ? lit.from - h.hour
                : h.hour >= lit.to
                  ? h.hour - lit.to + 1
                  : 0;
            const glow = only ? 0.6 : (SPILL[away] ?? 0);
            return (
              <motion.span
                key={h.t}
                initial={reduce ? false : { scaleY: 0.2, opacity: 0 }}
                animate={{ scaleY: 1, opacity: 1 }}
                transition={{
                  duration: 1,
                  delay: i * 0.028,
                  ease: [0.3, 0.5, 0.3, 1],
                }}
                style={{
                  gridColumn: h.hour - FIRST_HOUR + 1,
                  gridRow: 1,
                  width: `min(${BAR_W}px, 72%)`,
                  height:
                    h.aqi == null ? 4 : LOW + scale(h.aqi) * (HEIGHT - LOW),
                  transformOrigin: '50% 100%',
                }}
              >
                <span
                  style={{
                    display: 'block',
                    height: '100%',
                    borderRadius: BAR_W / 2,
                    background: h.aqi == null ? INNER_FILL : barFill(h.aqi),
                    opacity: REST + (1 - REST) * glow,
                    transition: reduce ? undefined : `opacity 1.1s ${CALM}`,
                  }}
                />
              </motion.span>
            );
          })}
        </div>
        {!only &&
          stretches.map((s, i) => (
            <button
              key={s.from}
              type="button"
              className="app-focus"
              aria-pressed={i === selected}
              aria-label={`${texts[i].title}. ${texts[i].advice}`}
              onClick={() => {
                played.add(playKey);
                setStep(null);
                setPicked(i);
              }}
              style={{
                position: 'absolute',
                top: 0,
                bottom: -34,
                left: `${x(s.from)}%`,
                width: `${x(s.to) - x(s.from)}%`,
                padding: 0,
                border: 'none',
                borderRadius: 12,
                background: 'transparent',
                cursor: 'pointer',
                touchAction: 'manipulation',
                WebkitTapHighlightColor: 'transparent',
              }}
            />
          ))}
      </div>
      <div aria-hidden="true" style={{ position: 'relative', height: 14 }}>
        {dotAt != null && dotAt >= FIRST_HOUR && (
          <span
            style={{
              position: 'absolute',
              top: 6,
              left: `${x(dotAt)}%`,
              width: 5,
              height: 5,
              marginLeft: -2.5,
              borderRadius: 3,
              background: COLORS.ink,
              transition: reduce
                ? undefined
                : step != null && free
                  ? `left ${DWELL_MS}ms linear`
                  : `left 1s ${CALM}`,
            }}
          />
        )}
      </div>
      <div
        aria-hidden="true"
        style={{
          ...bodyStyle(lang, TYPE.caption),
          position: 'relative',
          height: captionH,
          color: COLORS.ink2,
          pointerEvents: 'none',
        }}
      >
        {ticks.map((h) => (
          <span
            key={h}
            style={{
              position: 'absolute',
              left: `${x(h)}%`,
              transform: `translateX(${h === FIRST_HOUR ? 0 : -50}%)`,
              whiteSpace: 'nowrap',
            }}
          >
            {hourLabel(h)}
          </span>
        ))}
      </div>

      <motion.button
        type="button"
        className="app-focus"
        aria-haspopup="dialog"
        onClick={() => onOpen(only ? null : selected)}
        whileTap={{ scale: PRESS }}
        transition={PRESS_T}
        style={{
          display: 'grid',
          width: '100%',
          marginTop: SP.md,
          padding: 0,
          border: 'none',
          borderRadius: 12,
          background: 'transparent',
          color: COLORS.ink,
          textAlign: 'center',
          cursor: 'pointer',
          touchAction: 'manipulation',
          WebkitTapHighlightColor: 'transparent',
        }}
      >
        {/* Every stretch's words share one cell, so the block is always as tall as the tallest and nothing below moves. */}
        {(only ? [only] : texts).map((w, i) => {
          const on = w === text;
          return (
            <span
              key={i}
              aria-hidden={!on}
              style={{
                gridArea: '1 / 1',
                opacity: on ? 1 : 0,
                filter: on || reduce ? 'none' : 'blur(7px)',
                transition: reduce
                  ? undefined
                  : on
                    ? `opacity 750ms ${CALM} 160ms, filter 750ms ${CALM} 160ms`
                    : `opacity 320ms ${CALM}, filter 320ms ${CALM}`,
              }}
            >
              <span
                style={{
                  ...displayStyle(lang, 19),
                  display: 'block',
                  lineHeight: lang === 'en' ? '26px' : '29px',
                  textWrap: 'balance',
                }}
              >
                {w.title}
              </span>
              <span
                style={{
                  ...bodyStyle(lang, TYPE.body),
                  display: 'block',
                  marginTop: 2,
                  color: COLORS.ink2,
                  textWrap: 'balance',
                }}
              >
                {w.advice}
              </span>
            </span>
          );
        })}
      </motion.button>
    </div>
  );
}

/** Room for the bars while the day loads, the same height as the real thing. */
export function HourBarsSkeleton({ lang }: { lang: Lang }) {
  const captionH = Math.round(TYPE.caption * (lang === 'en' ? 1.5 : 1.65));
  return (
    <div aria-hidden="true">
      <div
        style={{
          height: HEIGHT,
          display: 'grid',
          gridTemplateColumns: `repeat(${END_HOUR - FIRST_HOUR}, 1fr)`,
          alignItems: 'end',
          justifyItems: 'center',
        }}
      >
        {Array.from({ length: END_HOUR - FIRST_HOUR }, (_, i) => (
          <span
            key={i}
            style={{
              width: `min(${BAR_W}px, 72%)`,
              height: 52,
              borderRadius: BAR_W / 2,
              background: INNER_FILL,
            }}
          />
        ))}
      </div>
      <div
        style={{
          height: 14 + captionH + SP.md + (lang === 'en' ? 51 : 56),
          display: 'grid',
          placeItems: 'end center',
        }}
      >
        <span
          style={{
            width: '58%',
            height: 16,
            marginBottom: 18,
            borderRadius: 8,
            background: INNER_FILL,
          }}
        />
      </div>
    </div>
  );
}
