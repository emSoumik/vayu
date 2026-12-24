/** Pieces of the hours dial: `Cell` (one hour of the row: label, AQI number and a day-part icon where a new part of the day starts, morphing from the resting row into the analog wheel), `Pill` (the selected hour, fixed at the needle: the old white card at rest folds into the ruler's pill, whose concave neck and needle reach up to the rim; its label and number roll like an odometer) and `Wheel` (hairline rim with the ruler's ten-minute ticks in its lens, and a few sparkles). */
import {
  AnimatePresence,
  motion,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { memo, useEffect, useState, type ReactNode } from 'react';
import type { Lang } from '../../i18n/useI18n';
import { EASE, COLORS, bodyStyle, displayStyle } from '../theme';
import { glyphs } from './ruler';
import {
  EDGE_MASK,
  FACE,
  barOpacity,
  centreGap,
  glyphOffset,
  glyphOpacity,
  glyphScale,
  labelOffset,
  labelOpacity,
  labelScale,
  phaseOf,
  pushOut,
  pillLabelSize,
  pillLabelY,
  rimInk,
  rimPath,
  rimPose,
  shapeAt,
  shapePath,
  tickMask,
  tickPaths,
  twinkle,
  valueOpacity,
  valueScale,
  wheelOpacity,
  type Phase,
} from './face';

const GLYPH: Record<Phase, ReactNode> = {
  sunrise: (
    <>
      <path d="M6.5 18a5.5 5.5 0 0 1 11 0M3 18h18" />
      <path d="M12 3v6M9.5 5.5 12 3l2.5 2.5" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
    </>
  ),
  sunset: (
    <>
      <path d="M6.5 18a5.5 5.5 0 0 1 11 0M3 18h18" />
      <path d="M12 3v6M9.5 6.5 12 9l2.5-2.5" />
    </>
  ),
  moon: <path d="M20 14.2A8.2 8.2 0 0 1 9.8 4 8.2 8.2 0 1 0 20 14.2Z" />,
};
const GLYPH_PX = 18;

const SHADOW = '0 1px 2px rgba(10,25,60,0.35)';
export const INK = 'var(--arc-text, var(--sky-text, #fff))';
const LABEL_PX = 28;
export const VALUE_PX = 26;
const HEAD = 40;
/** The dial box's top padding (the row's origin is PAD above the rim's box). Must match HourDial's PAD. */
export const PAD = 10;
/** The rim climbs toward both edges: fade whatever climbs into the header (the place name, the Now button) above the tallest tick. */
const TOP_FADE = `linear-gradient(180deg, transparent ${HEAD + FACE.rimY - 30}px, #000 ${HEAD + FACE.rimY - 18}px)`;
const centred = {
  position: 'absolute',
  left: 0,
  top: 0,
  whiteSpace: 'nowrap',
  lineHeight: 1,
  color: 'inherit',
  fontVariantNumeric: 'tabular-nums',
} as const;

interface CellProps {
  h: number;
  pos: MotionValue<number>;
  focus: MotionValue<number>;
  width: number;
  label: string;
  value: string;
  lang: Lang;
}

/** One hour of the row, on the sky. The hour at the needle hands over to the `Pill` as it arrives (`centreGap`), so the two never overlap. */
export const Cell = memo(function Cell({
  h,
  pos,
  focus,
  width,
  label,
  value,
  lang,
}: CellProps) {
  const d = useTransform(pos, (p) => h - p);
  const frame = useTransform([d, focus], ([v, f]: number[]) => {
    const p = rimPose(pushOut(v, f), f, width);
    return `translate(${p.x.toFixed(2)}px, ${(p.y + PAD).toFixed(2)}px) rotate(${p.deg.toFixed(2)}deg)`;
  });
  const labelT = useTransform(
    [d, focus],
    ([v, f]: number[]) =>
      `translateY(${labelOffset(v, f).toFixed(2)}px) translate(-50%, -50%) scale(${((labelScale(v, f) * 13) / LABEL_PX).toFixed(3)})`,
  );
  const labelO = useTransform(
    [d, focus],
    ([v, f]: number[]) => labelOpacity(v, f) * centreGap(v, f),
  );
  const valueT = useTransform(
    d,
    (v) =>
      `translateY(${FACE.valueRest}px) translate(-50%, -50%) scale(${valueScale(v).toFixed(3)})`,
  );
  const valueO = useTransform(
    [d, focus],
    ([v, f]: number[]) => valueOpacity(v, f) * centreGap(v, f),
  );
  const glyphO = useTransform([d, focus], ([v, f]: number[]) =>
    glyphOpacity(v, true, f),
  );
  const glyphT = useTransform(
    [d, focus],
    ([v, f]: number[]) =>
      `translateY(${glyphOffset(v, f).toFixed(2)}px) translate(-50%, -50%) scale(${glyphScale(v, f).toFixed(3)})`,
  );
  return (
    <motion.div
      aria-hidden="true"
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: 0,
        height: 0,
        transform: frame,
        pointerEvents: 'none',
        color: INK,
        textShadow: 'var(--sky-shadow, ' + SHADOW + ')',
      }}
    >
      <motion.span
        style={{
          ...bodyStyle(lang, LABEL_PX),
          ...centred,
          fontWeight: 600,
          letterSpacing: '-0.02em',
          transform: labelT,
          opacity: labelO,
        }}
      >
        {label}
      </motion.span>
      <motion.span
        style={{
          ...displayStyle(lang, VALUE_PX, 600),
          ...centred,
          letterSpacing: '-0.03em',
          transform: valueT,
          opacity: valueO,
        }}
      >
        {value}
      </motion.span>
      <Icon phase={phaseOf(h)} style={{ transform: glyphT, opacity: glyphO }} />
    </motion.div>
  );
});

const Icon = ({ phase, style }: { phase: Phase; style: object }) => (
  <motion.svg
    width={GLYPH_PX}
    height={GLYPH_PX}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.7}
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{
      position: 'absolute',
      left: 0,
      top: 0,
      overflow: 'visible',
      ...style,
    }}
  >
    {GLYPH[phase]}
  </motion.svg>
);

const ROLL = { duration: 0.2, ease: EASE };
/** The leaving glyph is quicker than the arriving one, so a flick never piles digits up. */
const ROLL_OUT = { duration: 0.12, ease: EASE };

/** One rolling place: the old glyph leaves the way the hours travel while the new one arrives from the other side. Opacity and translateY only. */
const roll = {
  enter: (d: 1 | -1) => ({ y: `${62 * d}%`, opacity: 0 }),
  center: { y: '0%', opacity: 1 },
  exit: (d: 1 | -1) => ({ y: `${-62 * d}%`, opacity: 0, transition: ROLL_OUT }),
};

function Slot({
  text,
  dir,
  reduce,
}: {
  text: string;
  dir: 1 | -1;
  reduce: boolean;
}) {
  if (reduce) return <span style={{ display: 'inline-block' }}>{text}</span>;
  return (
    <span
      style={{
        position: 'relative',
        display: 'inline-flex',
        height: '1.2em',
        alignItems: 'center',
        clipPath: 'inset(-0.05em -0.4em)',
      }}
    >
      <AnimatePresence mode="popLayout" initial={false} custom={dir}>
        <motion.span
          key={text}
          custom={dir}
          variants={roll}
          initial="enter"
          animate="center"
          exit="exit"
          transition={ROLL}
          style={{ display: 'inline-block' }}
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** The word as a whole rolls when its structure changes (Now ↔ hour, 9 → 10 am, a dash ↔ a number); per-digit rolls stay when it does not. */
const Rolling = ({
  text,
  isNow,
  dir,
  reduce,
}: {
  text: string;
  isNow: boolean;
  dir: 1 | -1;
  reduce: boolean;
}) => {
  const parts = glyphs(text, isNow);
  const word = (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        whiteSpace: 'pre',
      }}
    >
      {parts.map((g) => (
        <Slot key={g.key} text={g.text} dir={dir} reduce={reduce} />
      ))}
    </span>
  );
  if (reduce) return word;
  return (
    <span
      style={{
        position: 'relative',
        display: 'inline-flex',
        height: '1.2em',
        alignItems: 'center',
        clipPath: 'inset(-0.05em -0.4em)',
      }}
    >
      <AnimatePresence mode="popLayout" initial={false} custom={dir}>
        <motion.span
          key={isNow ? 'now' : parts.map((g) => g.key).join()}
          custom={dir}
          variants={roll}
          initial="enter"
          animate="center"
          exit="exit"
          transition={ROLL}
          style={{ display: 'inline-block' }}
        >
          {word}
        </motion.span>
      </AnimatePresence>
    </span>
  );
};

const SLOT_Y = 31;
/** The number row is one face: the day-part glyph, and beside it the trend when the air is moving. Nothing cycles; the trend eases in (width, then opacity) and the glyph slides over to make room, on one curve. */
const swap = {
  enter: (reduce: boolean) => ({
    opacity: 0,
    y: reduce ? 0 : 9,
    scale: reduce ? 1 : 0.88,
  }),
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.55, ease: EASE },
  },
  leave: (reduce: boolean) => ({
    opacity: 0,
    y: reduce ? 0 : -9,
    scale: reduce ? 1 : 0.88,
    transition: { duration: 0.3, ease: EASE },
  }),
};
const TREND_AFTER = 2600;
/** One hand-over, never a loop: a new hour shows its day-part glyph; if the air is moving, the glyph gives way to the trend once, after a couple of seconds, and the trend stays. */
function useTrendFace(trend: boolean, hour: number, reduce: boolean): boolean {
  const [shown, setShown] = useState(-1);
  useEffect(() => {
    if (!trend || reduce) return;
    const id = window.setTimeout(() => setShown(hour), TREND_AFTER);
    return () => window.clearTimeout(id);
  }, [trend, hour, reduce]);
  return trend && !reduce && shown === hour;
}

interface PillProps {
  focus: MotionValue<number>;
  restW: MotionValue<number>;
  heldW: MotionValue<number>;
  scale: MotionValue<number>;
  width: number;
  ring: boolean;
  label: string;
  isNow: boolean;
  hour: number;
  /** AQI change over the next three hours, or null when there is no later hour. */
  delta: number | null;
  dir: 1 | -1;
  reduce: boolean;
  lang: Lang;
}

/**
 * The selected hour, fixed at the needle, as one silhouette: at rest the old white card (the time on a quiet chip; the hero below carries the AQI); swiped, the same white body shortens into the ruler's pill, and its concave neck and needle grow up through the rim's
 * ticks to the rim. The label stays the same element throughout, rising 13 → 17 px, its digits rolling in the direction of travel.
 */
export const Pill = memo(function Pill({
  focus,
  restW,
  heldW,
  scale,
  width,
  ring,
  label,
  isNow,
  hour,
  delta,
  dir,
  reduce,
  lang,
}: PillProps) {
  const shape = useTransform([focus, restW, heldW], ([f, a, b]: number[]) =>
    shapeAt(f, a, b),
  );
  const d = useTransform(shape, (s) => shapePath(s));
  const ringD = useTransform(shape, (s) => shapePath(s, 3.5));
  const barO = useTransform(focus, (f) => barOpacity(f));
  const trend = delta != null && Math.abs(delta) >= 3;
  const showTrend = useTrendFace(trend, hour, reduce);
  const labelT = useTransform(
    focus,
    (f) =>
      `translateY(${pillLabelY(f).toFixed(2)}px) translate(-50%, -50%) scale(${(pillLabelSize(f) / LABEL_PX).toFixed(3)})`,
  );
  return (
    <motion.div
      aria-hidden="true"
      style={{
        position: 'absolute',
        left: width / 2,
        top: PAD + FACE.rimY,
        width: 0,
        height: 0,
        pointerEvents: 'none',
        color: INK,
        scale,
        transformOrigin: `0 ${FACE.heldMid}px`,
      }}
    >
      <svg
        width={1}
        height={1}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          overflow: 'visible',
          filter: 'drop-shadow(0 4px 10px rgba(16,22,43,0.12))',
        }}
      >
        <motion.path d={d} fill="#fff" />
      </svg>
      {ring && (
        <svg
          width={1}
          height={1}
          style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}
        >
          <motion.path d={ringD} fill="none" stroke={INK} strokeWidth={2.5} />
        </svg>
      )}
      <div style={{ position: 'absolute', left: 0, top: 0, color: COLORS.ink }}>
        <motion.span
          style={{
            ...bodyStyle(lang, LABEL_PX),
            ...centred,
            fontWeight: 600,
            letterSpacing: '-0.02em',
            transform: labelT,
          }}
        >
          <Rolling text={label} isNow={isNow} dir={dir} reduce={reduce} />
        </motion.span>
        <motion.div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: 60,
            height: 26,
            transform: `translateY(${SLOT_Y}px) translate(-50%, -50%)`,
            opacity: barO,
          }}
        >
          <AnimatePresence initial={false}>
            {showTrend ? (
              <motion.span
                key="trend"
                variants={swap}
                initial="enter"
                animate="show"
                exit="leave"
                custom={reduce}
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 3,
                  ...bodyStyle(lang, 17),
                  lineHeight: 1,
                  fontWeight: 600,
                  fontVariantNumeric: 'tabular-nums',
                  whiteSpace: 'nowrap',
                }}
              >
                {(delta as number) > 0 ? (
                  <ArrowUpRight size={19} strokeWidth={2.1} />
                ) : (
                  <ArrowDownRight size={19} strokeWidth={2.1} />
                )}
                <span>{Math.abs(Math.round(delta as number))}</span>
              </motion.span>
            ) : (
              <motion.span
                key={'glyph' + phaseOf(hour)}
                variants={swap}
                initial="enter"
                animate="show"
                exit="leave"
                custom={reduce}
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg
                  width={22}
                  height={22}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.7}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ overflow: 'visible' }}
                >
                  {GLYPH[phaseOf(hour)]}
                </svg>
              </motion.span>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </motion.div>
  );
});

/** Sparkles float in the clear band above the rim, between the place name and the Now button (x as a share of the width, y px above the rim). */
const SPARKS = [
  { x: 0.46, y: -34, s: 4.5 },
  { x: 0.68, y: -44, s: 6 },
  { x: 0.58, y: -60, s: 4 },
] as const;
/** A four-point star of size `s`, drawn with curved sides. */
const star = (s: number) =>
  `M0 ${-s}Q0 0 ${s} 0Q0 0 0 ${s}Q0 0 ${-s} 0Q0 0 0 ${-s}Z`;

const Spark = memo(function Spark({
  i,
  pos,
  focus,
  width,
  night,
}: {
  night: boolean;
  i: number;
  pos: MotionValue<number>;
  focus: MotionValue<number>;
  width: number;
}) {
  const k = SPARKS[i];
  const tx = useTransform(
    pos,
    (p) =>
      `translate(${(k.x * width - (p - 11.5) * 2.2).toFixed(2)}px, ${FACE.rimY + k.y}px)`,
  );
  const o = useTransform(
    [pos, focus],
    ([p, f]: number[]) =>
      (night ? 1 : wheelOpacity(f)) * (0.28 + 0.5 * twinkle(p, i)),
  );
  return (
    <motion.path
      d={star(k.s)}
      fill="currentColor"
      style={{ transform: tx, opacity: o }}
    />
  );
});

/** The rim and its marks: hairline arc, the ruler's ten-minute ticks standing up from it in the lens and a few sparkles. The sparkles show while swiping, and stay at rest when the sky is dark. */
const EMPTY_TICKS = { minor: '', major: '' };
export const Wheel = memo(function Wheel({
  pos,
  focus,
  width,
  top,
  night,
}: {
  night: boolean;
  pos: MotionValue<number>;
  focus: MotionValue<number>;
  width: number;
  top: number;
}) {
  const rim = useTransform(focus, (f) => rimPath(f, width));
  const rimO = useTransform(focus, (f) => 0.28 * rimInk(f));
  const ticks = useTransform([pos, focus], ([p, f]: number[]) =>
    rimInk(f) <= 0.001 ? EMPTY_TICKS : tickPaths(p, f, width),
  );
  const minor = useTransform(ticks, (t) => t.minor);
  const major = useTransform(ticks, (t) => t.major);
  const minorO = useTransform(focus, (f) => 0.42 * rimInk(f));
  const majorO = useTransform(focus, (f) => 0.72 * rimInk(f));
  const h = HEAD + FACE.rimY + 34;
  const lens = tickMask(width);
  const box = {
    position: 'absolute',
    left: 0,
    right: 0,
    top: top - HEAD,
    height: h,
    color: INK,
    pointerEvents: 'none',
    maskComposite: 'intersect',
    WebkitMaskComposite: 'source-in',
  } as const;
  const both = (x: string) => `${x}, ${TOP_FADE}`;
  return (
    <>
      <div
        aria-hidden="true"
        style={{ ...box, maskImage: both(lens), WebkitMaskImage: both(lens) }}
      >
        <svg
          width={width}
          height={h}
          viewBox={`0 ${-HEAD} ${width} ${h}`}
          style={{ display: 'block', overflow: 'visible' }}
        >
          <motion.path
            d={minor}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.6}
            strokeLinecap="round"
            style={{ opacity: minorO }}
          />
          <motion.path
            d={major}
            fill="none"
            stroke="currentColor"
            strokeWidth={2.2}
            strokeLinecap="round"
            style={{ opacity: majorO }}
          />
        </svg>
      </div>
      <div
        aria-hidden="true"
        style={{
          ...box,
          maskImage: both(EDGE_MASK),
          WebkitMaskImage: both(EDGE_MASK),
        }}
      >
        <svg
          width={width}
          height={h}
          viewBox={`0 ${-HEAD} ${width} ${h}`}
          style={{ display: 'block', overflow: 'visible' }}
        >
          <motion.path
            d={rim}
            fill="none"
            stroke="currentColor"
            strokeWidth={1}
            style={{ opacity: rimO }}
          />
        </svg>
      </div>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: top - HEAD,
          height: h,
          color: INK,
          pointerEvents: 'none',
        }}
      >
        <svg
          width={width}
          height={h}
          viewBox={`0 ${-HEAD} ${width} ${h}`}
          style={{ display: 'block', overflow: 'visible' }}
        >
          {SPARKS.map((_, i) => (
            <Spark
              night={night}
              key={i}
              i={i}
              pos={pos}
              focus={focus}
              width={width}
            />
          ))}
        </svg>
      </div>
    </>
  );
});
