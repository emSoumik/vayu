/** The words under the number: a large centred paragraph and one line beneath it, telling the day together. It opens on what matters most, turns the sky to each part of the day still to come, then goes on with what is true now. Both change at the same moment, and shared words glide to their new place while the others dissolve and settle in. A tap on the paragraph brings the next beat; a tap on the line opens the plan sheet. */
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import type { Vars } from '../../../i18n/translate';
import { isBuiltInLang } from '../../../i18n/catalog';
import { useI18n } from '../../../i18n/useI18n';
import { COLORS, INNER_FILL, SP, bodyStyle, displayStyle } from '../../theme';
import { srOnly } from '../../chrome/srOnly';
import { useCopy } from '../../copy';
import { hourLabel } from '../../helpers';
import { beatsOf } from './beats';
import { DAY_COPY, type DayKey } from './copy';
import { LINE_SIZE, boxOf, type LineBox } from './lineBox';
import { plainOf, wordsOf } from './marked';
import { PLAN_COPY } from './planCopy';
import type { DayPlan } from './plan';
import { PlanSheet } from './PlanSheet';
import { SettleWords, StillWords, WORD } from './SettleWords';
import { storyAdvice } from './storyCopy';
import { useOnScreen } from './useOnScreen';
import { useStableHeight } from './useStableHeight';
import { nowLines, stretchText, unbrokenHour } from './words';

const SIZE = 26;
/** The line under the paragraph, with room for a finger. */
const LINE_H = 44;
/** Time for the words to settle, then to be read without hurry: an easy pace on a phone, and a breath before the next. */
const readMs = (text: string) =>
  Math.max(6500, 3000 + plainOf(text).split(' ').length * 420);
/** With nothing playing, another part of the day gives the sky back to now after this. */
const HOLD_MS = 9000;

/** Days whose parts were already shown in this session: the sky turns through them once, then the story stays on now. */
const told = new Set<string>();

export function DayStory({
  text,
  more,
  aside,
  plan,
  quiet,
  aqi,
  nowHour,
  scrub,
  place,
  playKey,
  active,
  airOut,
  onLook,
}: {
  /** The paragraph, for now or for the hour being looked at. Null while loading. */
  text: string | null;
  /** What else is true now, in order. */
  more: readonly string[];
  /** What the air does next. */
  aside: string | null;
  plan: DayPlan | null;
  /** The station and the forecast disagree: describe only now. */
  quiet: boolean;
  /** The number for now. */
  aqi: number | null;
  nowHour: number;
  scrub: number | null;
  place: string;
  /** The place and day being told. */
  playKey: string;
  active: boolean;
  /** Label of the cleanest hour worth airing the room in, or null. */
  airOut: string | null;
  /** The part of the day the sky should show, or null for now. */
  onLook: (index: number | null) => void;
}) {
  const { lang, s } = useI18n();
  const reduce = useReducedMotion();
  const d = useCopy(DAY_COPY);
  const t = useCopy(PLAN_COPY);
  const root = useRef<HTMLDivElement>(null);
  const seen = useOnScreen(root);
  const [open, setOpen] = useState(false);
  const [startHour, setStartHour] = useState<number | null>(null);
  const [from, setFrom] = useState<LineBox | null>(null);

  const stretches = useMemo(() => {
    if (!plan || quiet) return [];
    const label = (h: number) => hourLabel(h, lang);
    return plan.stretches.map((stretch, i) => {
      // Marks what to do, so it can be set darker than when.
      const marked = (key: DayKey, vars?: Vars) =>
        (isBuiltInLang(lang)
          ? storyAdvice(key, lang, place, {
              time: unbrokenHour(label, stretch.from),
              tomorrow: plan.tomorrow,
            })
          : null) ??
        d(key, vars?.what ? { ...vars, what: `*${vars.what}*` } : vars);
      return stretchText(plan, i, marked, label);
    });
  }, [plan, quiet, d, lang, place]);
  const only = useMemo(
    () => (quiet && aqi != null ? nowLines(aqi, nowHour, d, t) : null),
    [quiet, aqi, nowHour, d, t],
  );
  const beats = useMemo(() => {
    if (text == null) return [];
    if (scrub != null)
      return [
        {
          text,
          line: d(scrub < nowHour ? 'earlierAt' : 'forecastAt', {
            time: hourLabel(scrub, lang),
          }),
          look: null,
        },
      ];
    return beatsOf({ text, plan, stretches, only, more, aside });
  }, [text, scrub, nowHour, d, lang, plan, stretches, only, more, aside]);

  // New words at the start begin the story again.
  const start = `${playKey}:${text}`;
  const [at, setAt] = useState({ start, i: 0 });
  const i = at.start === start && at.i < beats.length ? at.i : 0;
  const beat = beats[i];
  const tells = beats.length > 1;
  const go = useCallback((n: number) => setAt({ start, i: n }), [start]);
  const next = (i + 1) % Math.max(1, beats.length);

  const playing = active && seen && !open && !reduce && tells;
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      let n = next;
      if (told.has(playKey)) while (beats[n]?.look != null) n += 1;
      // Parts of the day come together, so leaving the last one means all were shown.
      if (beat.look != null && beats[n]?.look == null) told.add(playKey);
      go(n % beats.length);
    }, readMs(beat.text));
    return () => window.clearTimeout(timer);
  }, [playing, next, playKey, beats, beat, go]);

  const look = beat?.look ?? null;
  useEffect(() => {
    if (look == null || playing || open) return;
    const timer = window.setTimeout(() => go(0), HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [look, playing, open, go]);
  // Coming back to Today starts with what matters most.
  useEffect(() => {
    if (!active) go(0);
  }, [active, go]);
  useEffect(() => onLook(look), [look, onLook]);
  useEffect(() => () => onLook(null), [onLook]);

  const lineH = Math.round(SIZE * (lang === 'en' ? 1.3 : 1.45));
  const { inner, minHeight } = useStableHeight(`${lang}:${playKey}`, lineH * 3);
  const type: CSSProperties = {
    ...displayStyle(lang, SIZE),
    lineHeight: `${lineH}px`,
    textAlign: 'center',
    textWrap: 'balance',
    overflowWrap: 'break-word',
  };
  const small: CSSProperties = {
    ...bodyStyle(lang, LINE_SIZE),
    fontWeight: 500,
    textAlign: 'center',
    textWrap: 'balance',
  };
  const tap: CSSProperties = {
    display: 'grid',
    width: '100%',
    border: 'none',
    borderRadius: 12,
    background: 'transparent',
    cursor: 'pointer',
    touchAction: 'manipulation',
    WebkitTapHighlightColor: 'transparent',
  };
  const chevron = (
    <ChevronRight
      size={16}
      strokeWidth={2}
      color={COLORS.ink2}
      aria-hidden="true"
      style={{ display: 'inline', verticalAlign: '-3px', marginLeft: 1 }}
    />
  );
  const lines = beats.flatMap((b) => (b.line ? [b.line] : []));

  return (
    <div ref={root} style={{ minHeight, minWidth: 0 }}>
      <div ref={inner} style={{ position: 'relative', minWidth: 0 }}>
        {!beat ? (
          <div role="status" aria-busy="true" aria-label={s('loading')}>
            {['88%', '96%', '56%'].map((w) => (
              <div
                key={w}
                aria-hidden="true"
                style={{ height: lineH, display: 'grid', placeItems: 'center' }}
              >
                <div
                  style={{
                    height: 20,
                    width: w,
                    borderRadius: 10,
                    background: INNER_FILL,
                  }}
                />
              </div>
            ))}
            {/* The room of the line underneath, so the page does not move when the words arrive. */}
            <div style={{ height: SP.sm + LINE_H }} />
          </div>
        ) : (
          <>
            {/* The whole story at once, so nothing changes under a screen reader. */}
            <p style={srOnly}>
              {beats
                .map((b) =>
                  b.look == null
                    ? plainOf(b.text)
                    : `${plainOf(b.line ?? '')}. ${plainOf(b.text)}`,
                )
                .join(' ')}
            </p>
            <button
              type="button"
              className="app-focus"
              disabled={!tells}
              aria-hidden={!tells}
              aria-label={d('storyNext')}
              onClick={() => go(next)}
              style={{
                ...tap,
                padding: 0,
                alignItems: 'center',
                cursor: tells ? 'pointer' : 'default',
              }}
            >
              {/* Every beat holds its room from the start, so nothing below moves as they change. */}
              {beats.map((b, k) => (
                <span
                  key={k}
                  aria-hidden="true"
                  style={{ ...type, gridArea: '1 / 1', visibility: 'hidden' }}
                >
                  <StillWords text={b.text} />
                </span>
              ))}
              <span
                aria-hidden="true"
                data-story={i}
                style={{ ...type, gridArea: '1 / 1', position: 'relative' }}
              >
                <SettleWords text={beat.text} />
              </span>
            </button>
            {beat.line && (
              <button
                type="button"
                className="app-focus"
                disabled={!plan}
                aria-haspopup="dialog"
                aria-label={plainOf(beat.line)}
                onClick={(e) => {
                  setFrom(boxOf(e.currentTarget));
                  setStartHour(
                    scrub ??
                      (look != null
                        ? (plan?.stretches[look].from ?? null)
                        : null),
                  );
                  setOpen(true);
                }}
                style={{
                  ...tap,
                  minHeight: LINE_H,
                  marginTop: SP.sm,
                  padding: '8px 0',
                  alignItems: 'start',
                  color: COLORS.ink,
                }}
              >
                {/* The line only fades, so the paragraph is the one thing that moves. */}
                <AnimatePresence initial={false}>
                  <motion.span
                    key={beat.line}
                    data-story-line=""
                    initial={{ opacity: 0 }}
                    animate={{
                      opacity: 1,
                      transition: {
                        duration: 0.6,
                        delay: 0.35,
                        ease: 'easeOut',
                      },
                    }}
                    exit={{
                      opacity: 0,
                      transition: { duration: 0.35, ease: 'easeOut' },
                    }}
                    style={{ ...small, gridArea: '1 / 1' }}
                  >
                    {wordsOf(beat.line).map((parts, k) => (
                      <span key={k} style={WORD}>
                        {parts.map((x, j) => (
                          <span
                            key={j}
                            style={{
                              color: x.strong ? COLORS.ink : COLORS.ink2,
                            }}
                          >
                            {x.text}
                          </span>
                        ))}
                      </span>
                    ))}
                    {plan && chevron}
                  </motion.span>
                </AnimatePresence>
                {lines.map((x, k) => (
                  <span
                    key={k}
                    aria-hidden="true"
                    style={{
                      ...small,
                      gridArea: '1 / 1',
                      visibility: 'hidden',
                    }}
                  >
                    <StillWords text={x} />
                    {plan && chevron}
                  </span>
                ))}
              </button>
            )}
          </>
        )}
      </div>
      {plan && (
        <PlanSheet
          open={open}
          onClose={() => setOpen(false)}
          plan={plan}
          quiet={quiet}
          aqi={aqi}
          nowHour={nowHour}
          startHour={startHour}
          airOut={airOut}
          from={from}
        />
      )}
    </div>
  );
}
