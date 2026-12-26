/** The day as one fine line, cut where the advice changes. Ink fills it up to now, like time passing; the stretch being described is the thick one, with what to do then under it. It carries no level colours: the sky already wears them, and ink reads on every sky. Plays through the rest of the day once, then settles on now. A tap takes over. */
import { useEffect, useRef, useState } from 'react';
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
import { END_HOUR, FIRST_HOUR, tickHours, type DayPlan } from './plan';

/** Tall enough to tap; the line itself is thin. */
const HEIGHT = 44;
const THIN = 4;
const THICK = 10;
const KNOB = 18;
const TICK_GAP = 2;
const CALM = 'cubic-bezier(0.3,0.5,0.3,1)';
/** How long the light rests on a stretch: long enough to read two short lines. */
const DWELL_MS = 3200;
/** The first look at the page belongs to the number and the paragraph. */
const START_MS = 1600;
const REST_FILL = 'rgba(16,22,43,0.16)';
const LIT_FILL = 'rgba(16,22,43,0.3)';

const x = (hour: number) =>
  ((hour - FIRST_HOUR) / (END_HOUR - FIRST_HOUR)) * 100;

/** Days already played in this session: coming back to Today does not replay them. */
const played = new Set<string>();

export interface StretchText {
  title: string;
  advice: string;
}

export function DayLine({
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
  /** Set when only now can be described: the line is one piece and nothing plays. */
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
  const { stretches, current } = plan;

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

  const lit = stretches[selected];
  const dotAt = plan.tomorrow
    ? null
    : looked >= 0 && lookHour != null
      ? lookHour + 0.5
      : step != null && free
        ? stretches[step].to
        : nowHour;
  const text = only ?? texts[selected];
  const ticks = tickHours(plan);
  const captionH = Math.round(TYPE.caption * (lang === 'en' ? 1.5 : 1.65));
  const playing = step != null && free;
  const pieces = only ? [{ from: FIRST_HOUR, to: END_HOUR }] : stretches;
  /** Follows the day while it plays, and glides everywhere else. */
  const follow = (prop: string) =>
    reduce
      ? undefined
      : playing
        ? `${prop} ${DWELL_MS}ms linear`
        : `${prop} 900ms ${CALM}`;

  return (
    <div ref={root}>
      <div
        role="group"
        aria-label={label}
        style={{ position: 'relative', height: HEIGHT }}
      >
        <div aria-hidden="true">
          {pieces.map((p, i) => {
            const on = !only && i === selected;
            const filled =
              dotAt == null
                ? 0
                : Math.min(1, Math.max(0, (dotAt - p.from) / (p.to - p.from)));
            return (
              <span
                key={p.from}
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: `calc(${x(p.from)}% + ${i ? 2 : 0}px)`,
                  width: `calc(${x(p.to) - x(p.from)}% - ${(i ? 2 : 0) + (i < pieces.length - 1 ? 2 : 0)}px)`,
                  height: on ? THICK : THIN,
                  borderRadius: THICK / 2,
                  transform: 'translateY(-50%)',
                  overflow: 'hidden',
                  background: on ? LIT_FILL : REST_FILL,
                  transition: reduce
                    ? undefined
                    : `height 500ms ${CALM}, background-color 500ms ${CALM}`,
                }}
              >
                <span
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: `${filled * 100}%`,
                    background: COLORS.ink,
                    opacity: on || only ? 1 : 0.5,
                    transition: reduce
                      ? undefined
                      : `${follow('width')}, opacity 500ms ${CALM}`,
                  }}
                />
              </span>
            );
          })}
          {dotAt != null && dotAt >= FIRST_HOUR && (
            <span
              style={{
                position: 'absolute',
                top: '50%',
                left: `clamp(${KNOB / 2}px, ${x(dotAt)}%, calc(100% - ${KNOB / 2}px))`,
                width: KNOB,
                height: KNOB,
                margin: `-${KNOB / 2}px 0 0 -${KNOB / 2}px`,
                borderRadius: KNOB,
                background: COLORS.white,
                boxShadow:
                  '0 0 0 0.5px rgba(16,22,43,0.08), 0 2px 6px rgba(16,22,43,0.22)',
                transition: follow('left'),
              }}
            />
          )}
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
                bottom: -24,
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
      <div
        aria-hidden="true"
        style={{
          ...bodyStyle(lang, TYPE.caption),
          position: 'relative',
          height: captionH,
          marginTop: TICK_GAP,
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
              color: !only && h === lit.from ? COLORS.ink : undefined,
              fontWeight: !only && h === lit.from ? 600 : undefined,
              transition: reduce ? undefined : `color 500ms ${CALM}`,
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

/** Room for the line while the day loads, the same height as the real thing. */
export function DayLineSkeleton({ lang }: { lang: Lang }) {
  const captionH = Math.round(TYPE.caption * (lang === 'en' ? 1.5 : 1.65));
  return (
    <div aria-hidden="true">
      <div style={{ height: HEIGHT, display: 'grid', alignItems: 'center' }}>
        <span
          style={{ height: THIN, borderRadius: THIN, background: REST_FILL }}
        />
      </div>
      <div
        style={{
          height: TICK_GAP + captionH + SP.md + (lang === 'en' ? 51 : 56),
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
