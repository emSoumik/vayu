/** The day in a few lines under the paragraph, one per stretch. The one being described is dark and opens its advice; while it is not now, it also asks the sky for its air (onLook), so the whole screen turns with the day. Plays through the rest of the day once, then settles on now. A tap takes over for a while, and a tap on the open line opens the plan sheet. */
import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import type { Lang } from '../../../i18n/useI18n';
import {
  COLORS,
  INNER_FILL,
  SP,
  TYPE,
  bodyStyle,
  displayStyle,
} from '../../theme';
import { plainOf } from './marked';
import type { DayPlan } from './plan';
import { useStableHeight } from './useStableHeight';

const CALM = 'cubic-bezier(0.4,0,0.1,1)';
/** Long enough for the sky to turn and two short lines to be read. */
const DWELL_MS = 4200;
/** The first look at the page belongs to the number. */
const START_MS = 1800;
/** A tapped stretch gives the sky back to now after this. */
const HOLD_MS = 9000;
/** Under the paragraph, so a step smaller than it. */
const SIZE = 21;

/** Days already played in this session: coming back to Today does not replay them. */
const played = new Set<string>();

/** Where a line stands on screen (client px), for the sheet to grow out of. */
export interface LineBox {
  line: DOMRect;
  /** Its large words. */
  words: DOMRect;
}
function boxOf(el: HTMLElement): LineBox {
  const range = document.createRange();
  range.selectNodeContents(el.firstElementChild ?? el);
  const line = el.getBoundingClientRect();
  return {
    line,
    words: range.getClientRects?.()[0] ? range.getBoundingClientRect() : line,
  };
}
/** Type size of a line, which the sheet's heading starts at. */
export const LINE_SIZE = SIZE;

export interface StretchText {
  /** *What* is marked, when is not. */
  title: string;
  advice: string;
}

export function DayLines({
  plan,
  texts,
  only,
  lookHour,
  playKey,
  playable,
  lang,
  label,
  onOpen,
  onLook,
}: {
  plan: DayPlan;
  texts: StretchText[];
  /** Set when only now can be described: one line, and nothing plays. */
  only: StretchText | null;
  /** An hour chosen on the dial or the chart, or null. */
  lookHour: number | null;
  playKey: string;
  playable: boolean;
  lang: Lang;
  label: string;
  /** Opens the plan sheet for a stretch (null: for now). */
  onOpen: (index: number | null, from: LineBox) => void;
  /** The stretch the sky should show, or null for now. */
  onLook: (index: number | null) => void;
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
  const free = picked == null && lookHour == null;
  const selected = Math.min(
    stretches.length - 1,
    looked >= 0 ? looked : (picked ?? step ?? current),
  );
  const canPlay =
    playable && free && !only && !reduce && stretches.length - current > 1;

  // Start once, the first time the lines are really on screen.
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
      { threshold: 0.5 },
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

  // The number on screen is for now, so the sky never stays on another hour.
  useEffect(() => {
    if (picked == null || !playable) return;
    const timer = window.setTimeout(() => setPicked(null), HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [picked, playable]);

  const at = picked ?? step;
  const look = only || lookHour != null ? null : at;
  const away = look != null && (plan.tomorrow || look !== current);
  const lookAt = away ? Math.min(look, stretches.length - 1) : null;
  useEffect(() => {
    onLook(lookAt);
  }, [lookAt, onLook]);
  useEffect(() => () => onLook(null), [onLook]);

  // Playing by itself it takes its time; a tap is answered at once.
  const ms = picked == null ? 900 : 380;
  const lines = only ? [only] : texts;
  const lineH = Math.round(SIZE * (lang === 'en' ? 1.18 : 1.36));
  const { inner, minHeight } = useStableHeight(`${lang}:${playKey}`, lineH);

  return (
    <div ref={root} style={{ minHeight }}>
      <div ref={inner} role="group" aria-label={label}>
        {lines.map((w, i) => {
          const on = !!only || i === selected;
          return (
            <button
              key={only ? 'now' : stretches[i].from}
              type="button"
              className="app-focus"
              aria-pressed={only ? undefined : on}
              aria-haspopup={on ? 'dialog' : undefined}
              aria-label={`${plainOf(w.title)}. ${w.advice}`}
              onClick={(e) => {
                played.add(playKey);
                setStep(null);
                if (on) onOpen(only ? null : i, boxOf(e.currentTarget));
                else setPicked(i);
              }}
              style={{
                display: 'block',
                width: '100%',
                minHeight: 44,
                padding: '6px 0',
                border: 'none',
                borderRadius: 12,
                background: 'transparent',
                color: COLORS.ink,
                textAlign: 'center',
                cursor: 'pointer',
                opacity: on ? 1 : 0.55,
                transition: reduce ? undefined : `opacity ${ms}ms ${CALM}`,
                touchAction: 'manipulation',
                WebkitTapHighlightColor: 'transparent',
              }}
            >
              <span
                style={{
                  ...displayStyle(lang, SIZE),
                  display: 'block',
                  lineHeight: `${lineH}px`,
                  textWrap: 'balance',
                }}
              >
                {w.title.split('*').map((part, k) =>
                  k % 2 ? (
                    part
                  ) : (
                    <span key={k} style={{ opacity: 0.66 }}>
                      {/* The weight already parts the two, so the comma goes. */}
                      {part.replace(/^,/, '')}
                    </span>
                  ),
                )}
              </span>
              <span
                style={{
                  display: 'grid',
                  gridTemplateRows: on ? '1fr' : '0fr',
                  opacity: on ? 1 : 0,
                  transition: reduce
                    ? undefined
                    : `grid-template-rows ${ms}ms ${CALM}, opacity ${ms}ms ${CALM}`,
                }}
              >
                <span
                  style={{
                    ...bodyStyle(lang, 15),
                    textWrap: 'balance',
                    overflow: 'hidden',
                    minHeight: 0,
                  }}
                >
                  <span style={{ display: 'block', paddingTop: 3 }}>
                    {w.advice}
                    <ChevronRight
                      size={15}
                      strokeWidth={2}
                      aria-hidden="true"
                      style={{
                        display: 'inline',
                        verticalAlign: '-2px',
                        marginLeft: 2,
                        opacity: 0.6,
                      }}
                    />
                  </span>
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Room for the lines while the day loads. */
export function DayLinesSkeleton() {
  return (
    <div
      aria-hidden="true"
      style={{ display: 'grid', rowGap: SP.lg, justifyItems: 'center' }}
    >
      {['78%', '62%', '70%'].map((w) => (
        <span
          key={w}
          style={{
            width: w,
            height: TYPE.body + 7,
            borderRadius: 10,
            background: INNER_FILL,
          }}
        />
      ))}
    </div>
  );
}
