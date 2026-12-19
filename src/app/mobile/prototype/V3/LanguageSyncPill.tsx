/** Subtle frosted pill above the dock shown only while additional language detail strings download in the background. */
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Download } from 'lucide-react';
import { langInfo } from '../../../i18n/catalog';
import { useI18n } from '../../../i18n/useI18n';
import { useCopy } from './copy';
import { Glass } from './Glass';
import { Overlay } from './Tray';
import { DUR, EASE_V3, SP, TYPE, V3, bodyStyle } from './theme';
import { YOU_COPY } from './you/copy';

export function LanguageSyncPill() {
  const { lang, bgSync } = useI18n();
  const t = useCopy(YOU_COPY);
  const reduce = useReducedMotion();

  const entry = Object.entries(bgSync).find(([, st]) => !st.error);
  const code = entry?.[0];
  const state = entry?.[1];
  const info = code ? langInfo(code) : null;

  return (
    <Overlay>
      <AnimatePresence>
        {code && state && info && (
          <motion.div
            key={code}
            role="status"
            aria-live="polite"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0, transition: { duration: DUR.swapIn, ease: EASE_V3 } }}
            exit={{ opacity: 0, transition: { duration: DUR.swapOut, ease: EASE_V3 } }}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 104,
              zIndex: 110,
              display: 'flex',
              justifyContent: 'center',
              pointerEvents: 'none',
            }}
          >
            <Glass
              radius={999}
              style={{
                position: 'relative',
                overflow: 'hidden',
                display: 'inline-flex',
                alignItems: 'center',
                gap: SP.sm,
                minHeight: 40,
                padding: '0 16px',
                maxWidth: 'calc(100% - 40px)',
                ...bodyStyle(lang, TYPE.caption),
                fontWeight: 600,
                color: V3.ink,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              <Download size={14} color={V3.accent} aria-hidden="true" style={{ flexShrink: 0 }} />
              <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                <span lang={code}>{info.native}</span>
                {' · '}
                {t('langBgDetails', { pct: state.pct })}
              </span>
              <span
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  left: 16,
                  right: 16,
                  bottom: 0,
                  height: 2,
                  borderRadius: 1,
                  background: 'rgba(16,22,43,0.08)',
                  overflow: 'hidden',
                }}
              >
                <motion.span
                  initial={{ width: '5%' }}
                  animate={{ width: `${Math.max(8, state.pct)}%` }}
                  transition={{ duration: reduce ? 0 : 0.25, ease: EASE_V3 }}
                  style={{ display: 'block', height: '100%', background: V3.accent }}
                />
              </span>
            </Glass>
          </motion.div>
        )}
      </AnimatePresence>
    </Overlay>
  );
}
