/** PROTOTYPE (throwaway): the hours as a wheel, drawn over the hour dial while it is dragged. One hairline arc hangs over the dial with a dot on it for every hour and the hour written outside it, turned to follow the curve. The hour at the lowest point (over the white indicator) is the selected one: a solid dot and a large upright number. The wheel turns under that spot exactly as the dial turns: every dot and number is placed from `pos` (the dial's position in hours), so it is as quick as the finger. `veil` (0 to 1) is how present it is. */
import { memo, useMemo } from 'react';
import { motion, useTransform, type MotionValue } from 'motion/react';
import type { Lang } from '../../../i18n/useI18n';
import { bodyStyle, displayStyle } from './theme';
import { PITCH, emphasis, rimPath, spotOf, splitLabel, visibleHours, wheelOf, type Wheel, type WheelSpec } from './overview';

/** The box the wheel is drawn in, from the top of the dial (it reaches up into the gap above the dial, where the place row's text ends) and how the wheel is built. */
const BOX = { top: -30, height: 112 } as const;
const SPEC: WheelSpec = { radius: 620, pitch: PITCH, spotY: 54 };
/** The sky's own text colour, so the wheel reads on every sky. */
const INK = 'var(--arc-text, var(--sky-text, #fff))';
/** Dot diameters (px) at rest and when selected; the selected number's size (the others are drawn smaller, by scale) and the size of the rest. */
const DOT = 3.5;
const DOT_ON = 6;
const NUM = 26;
const NUM_REST = 12;
/** How far outside the rim the middle of a number is, at rest and when selected. */
const GAP = 14;
const GAP_ON = 20;
/** How much of its ink a dot or number that is not selected keeps. */
const REST = 0.45;
/** Ends fade out into the screen edges. */
const MASK = 'linear-gradient(90deg, transparent 0, #000 26%, #000 74%, transparent 100%)';

const Hour = memo(function Hour({ h, pos, wheel, text, lang }: { h: number; pos: MotionValue<number>; wheel: Wheel; text: string; lang: Lang }) {
  const { main, suffix } = splitLabel(text);
  const on = useTransform(pos, (p) => emphasis(h - p));
  const dot = useTransform(pos, (p) => {
    const d = h - p;
    const s = spotOf(wheel, d);
    const size = DOT + (DOT_ON - DOT) * emphasis(d);
    return `translate(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px) scale(${(size / DOT_ON).toFixed(3)})`;
  });
  const label = useTransform(pos, (p) => {
    const d = h - p;
    const v = emphasis(d);
    const s = spotOf(wheel, d, wheel.r + GAP + (GAP_ON - GAP) * v);
    const scale = NUM_REST / NUM + (1 - NUM_REST / NUM) * v;
    return `translate(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px) rotate(${s.deg.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
  });
  const ink = useTransform(on, (v) => REST + (1 - REST) * v);
  const weight = useTransform(on, (v) => (v > 0.5 ? 600 : 500));
  const suffixInk = useTransform(on, (v) => v * v);
  return (
    <>
      <motion.span style={{ position: 'absolute', left: 0, top: 0, width: DOT_ON, height: DOT_ON, marginLeft: -DOT_ON / 2, marginTop: -DOT_ON / 2, borderRadius: '50%', background: 'currentColor', transform: dot, opacity: ink }} />
      <motion.div style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, transform: label, opacity: ink }}>
        <motion.span style={{ ...displayStyle(lang, NUM, 500), position: 'absolute', left: 0, top: 0, transform: 'translate(-50%, -50%)', whiteSpace: 'nowrap', lineHeight: 1, color: 'inherit', fontWeight: weight, fontVariantNumeric: 'normal' }}>
          {main}
          {suffix && <motion.span style={{ ...bodyStyle(lang, 13), position: 'absolute', left: '50%', top: '100%', transform: 'translateX(-50%)', marginTop: 3, lineHeight: 1, fontWeight: 500, color: 'inherit', opacity: suffixInk, fontVariantNumeric: 'normal' }}>{suffix}</motion.span>}
        </motion.span>
      </motion.div>
    </>
  );
});

export const HourOverview = memo(function HourOverview({ pos, veil, width, center, labels, lang }: { pos: MotionValue<number>; veil: MotionValue<number>; width: number; center: number; labels: readonly string[]; lang: Lang }) {
  const wheel = useMemo(() => wheelOf(width, SPEC), [width]);
  const hours = useMemo(() => visibleHours(center, width, SPEC.pitch), [center, width]);
  const rim = useMemo(() => rimPath(wheel, width / 2 + 24), [wheel, width]);
  return (
    <motion.div
      aria-hidden="true"
      style={{ position: 'absolute', left: 0, right: 0, top: BOX.top, height: BOX.height, opacity: veil, color: INK, textShadow: 'var(--sky-shadow, none)', pointerEvents: 'none', maskImage: MASK, WebkitMaskImage: MASK }}
    >
      <svg width={width} height={BOX.height} viewBox={`0 0 ${width} ${BOX.height}`} style={{ position: 'absolute', left: 0, top: 0, display: 'block', overflow: 'visible' }}>
        <path d={rim} fill="none" stroke="currentColor" strokeOpacity={0.24} strokeWidth={1} />
      </svg>
      {hours.map((h) => (
        <Hour key={h} h={h} pos={pos} wheel={wheel} text={labels[h] ?? ''} lang={lang} />
      ))}
    </motion.div>
  );
});
