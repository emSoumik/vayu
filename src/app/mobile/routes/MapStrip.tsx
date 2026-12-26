/** The strip riding above the sheet's edge: who the map and the routes come from, and the recenter button. */
import { motion, type MotionValue } from 'motion/react';
import { Scan } from 'lucide-react';
import { useBasemapCredit } from '../../hooks/useBasemap';
import { useI18n } from '../../i18n/useI18n';
import { COLORS, PRESS, PRESS_T, SP, bodyStyle } from '../theme';
import type { T } from './Along';
import { CARD_SHADOW } from './colors';

export const ABOVE_H = 52;

export function MapStrip({
  attribution,
  hidden,
  opacity,
  onRecenter,
  t,
}: {
  attribution: string | null;
  hidden: boolean;
  opacity: MotionValue<number>;
  onRecenter: () => void;
  t: T;
}) {
  const { lang } = useI18n();
  const basemapCredit = useBasemapCredit();
  return (
    <motion.div
      aria-hidden={hidden || undefined}
      {...(hidden ? { inert: '' as unknown as boolean } : {})}
      onPointerDown={(e) => e.stopPropagation()}
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: -ABOVE_H,
        height: 44,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: SP.sm,
        paddingLeft: 'max(' + SP.md + 'px, var(--vw-safe-left, 0px))',
        paddingRight: 'max(' + SP.md + 'px, var(--vw-safe-right, 0px))',
        opacity,
        pointerEvents: hidden ? 'none' : 'auto',
      }}
    >
      {/* Opaque, so map labels never show through it; the route framing keeps lines clear of this strip. */}
      <span
        style={{
          ...bodyStyle(lang, 11),
          lineHeight: '14px',
          color: COLORS.ink2,
          padding: '3px 8px',
          borderRadius: 8,
          background: COLORS.white,
          boxShadow: '0 0 0 0.5px rgba(16,22,43,0.1)',
          minWidth: 0,
          textWrap: 'balance',
        }}
      >
        {basemapCredit +
          (attribution
            ? ' · ' +
              attribution
                .replace(/^Routes?:\s*/i, '')
                .split('|')[0]
                .trim()
            : '')}
      </span>
      <motion.button
        type="button"
        tabIndex={hidden ? -1 : undefined}
        aria-label={t('recenter')}
        onClick={onRecenter}
        whileTap={{ scale: PRESS }}
        transition={PRESS_T}
        className="app-focus"
        style={{
          width: 44,
          height: 44,
          borderRadius: 44,
          border: 'none',
          background: COLORS.white,
          boxShadow: CARD_SHADOW,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          touchAction: 'manipulation',
        }}
      >
        <Scan size={18} color={COLORS.ink} aria-hidden="true" />
      </motion.button>
    </motion.div>
  );
}
