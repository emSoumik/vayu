/** The air level under the AQI scale: a face and the level's name, both in the level's own colour. */
import { useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useI18n } from '../../i18n/useI18n';
import { BAND_PILL, EASE, TYPE, bodyStyle } from '../theme';
import { BandFace } from './BandFace';
import { SwapText } from './Ui';

export function BandPill({ band, label }: { band: number; label: string }) {
  const { lang } = useI18n();
  const reduce = useReducedMotion();
  const { tint, ink } = BAND_PILL[band];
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
        display: 'inline-flex',
        height: 36,
        maxWidth: '100%',
        borderRadius: 18,
        overflow: 'hidden',
        background: tint,
        color: ink,
        transition: reduce
          ? undefined
          : 'background-color 500ms ease, color 500ms ease',
      }}
    >
      <span
        ref={inner}
        style={{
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
