/** The way back to now, while another hour is being looked at. */
import { AnimatePresence, useReducedMotion } from 'motion/react';
import { useI18n } from '../../i18n/useI18n';
import { GlassPill } from '../chrome/Glass';
import { DUR, EASE, TYPE, bodyStyle } from '../theme';

export function NowPill({
  show,
  onClick,
}: {
  show: boolean;
  onClick: () => void;
}) {
  const { s, lang } = useI18n();
  const reduce = useReducedMotion();
  return (
    <AnimatePresence>
      {show && (
        <GlassPill
          onClick={onClick}
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
          animate={{
            opacity: 1,
            scale: 1,
            transition: { duration: DUR.swapIn, ease: EASE },
          }}
          exit={
            reduce
              ? {
                  opacity: 0,
                  transition: { duration: DUR.swapOut, ease: EASE },
                }
              : {
                  opacity: 0,
                  scale: 0.94,
                  transition: { duration: DUR.swapOut, ease: EASE },
                }
          }
          style={{
            flexShrink: 0,
            padding: '0 14px',
            ...bodyStyle(lang, TYPE.body),
            fontWeight: 600,
          }}
        >
          {s('now')}
        </GlassPill>
      )}
    </AnimatePresence>
  );
}
