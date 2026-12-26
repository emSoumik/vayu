/** The air level under the AQI scale: a face and the level's name, both in the level's own colour, which flows out of the face and lightens across the pill. */
import { useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useI18n } from '../../i18n/useI18n';
import { BAND_PILL, EASE, TYPE, bodyStyle } from '../theme';
import { BandFace } from './BandFace';
import { SwapText } from './Ui';

export function BandPill({ band, label }: { band: number; label: string }) {
  const { lang } = useI18n();
  const reduce = useReducedMotion();
  const { ink } = BAND_PILL[band];
  const inner = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState<number | null>(null);
  // The pill eases to the new name's width instead of jumping. Observed, because the webfont can land after the first paint.
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    const measure = () => setWidth(el.offsetWidth || null);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [label]);
  return (
    <motion.span
      initial={false}
      animate={{ width: width ?? 'auto' }}
      transition={{ duration: reduce ? 0 : 0.5, ease: EASE }}
      style={{
        position: 'relative',
        display: 'inline-flex',
        height: 36,
        maxWidth: '100%',
        borderRadius: 18,
        overflow: 'hidden',
        color: ink,
        transition: reduce ? undefined : 'color 500ms ease',
      }}
    >
      {/* One layer per level, so a change of air melts from one gradient into the next (a gradient itself cannot transition). */}
      {BAND_PILL.map(({ tint, light }, i) => (
        <span
          key={tint}
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 'inherit',
            background: `linear-gradient(90deg, ${light} 0, ${light} 10px, ${tint} 100%)`,
            opacity: i === band ? 1 : 0,
            transition: reduce ? undefined : 'opacity 600ms ease',
          }}
        />
      ))}
      <span
        ref={inner}
        style={{
          position: 'relative',
          display: 'inline-flex',
          flexShrink: 0,
          alignItems: 'center',
          gap: 8,
          height: 36,
          padding: '0 15px 0 4px',
          boxSizing: 'border-box',
          ...bodyStyle(lang, TYPE.caption),
          color: 'inherit',
          fontSize: 15,
          fontWeight: 600,
          whiteSpace: 'nowrap',
        }}
      >
        <BandFace band={band} size={28} />
        <SwapText id={label}>{label}</SwapText>
      </span>
    </motion.span>
  );
}
