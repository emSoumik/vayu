/** Subtle frosted pill above the dock shown only while additional language detail strings download in the background. */
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Download } from 'lucide-react';
import { langInfo } from '../../i18n/catalog';
import { useI18n, useLanguageSync } from '../../i18n/useI18n';
import { Glass } from './Glass';
import { Overlay } from './Tray';
import { DUR, EASE, SP, TYPE, COLORS, Z, bodyStyle } from '../theme';

const BG_DETAILS_LABEL = {
  en: 'Finishing {pct}%',
  hi: 'पूरा हो रहा है {pct}%',
  kn: 'ಪೂರ್ಣಗೊಳ್ಳುತ್ತಿದೆ {pct}%',
} as const;

function bgLabel(lang: string, pct: number): string {
  const tpl =
    lang === 'hi'
      ? BG_DETAILS_LABEL.hi
      : lang === 'kn'
        ? BG_DETAILS_LABEL.kn
        : BG_DETAILS_LABEL.en;
  return tpl.replace('{pct}', String(pct));
}

export function LanguageSyncPill() {
  const { lang } = useI18n();
  const bgSync = useLanguageSync();
  const reduce = useReducedMotion();

  const entry = Object.entries(bgSync).find(([, st]) => !st.error);
  const code = entry?.[0];
  const state = entry?.[1];
  const info = code ? langInfo(code) : null;

  return (
    <Overlay>
      <div
        role="status"
        aria-live="polite"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom:
            'calc(var(--vw-dock-bottom, 24px) + var(--vw-dock-h, 62px) + 12px)',
          zIndex: Z.syncPill,
          display: 'flex',
          justifyContent: 'center',
          pointerEvents: 'none',
        }}
      >
        <AnimatePresence>
          {code && state && info && (
            <motion.div
              key={code}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={{
                opacity: 1,
                y: 0,
                transition: { duration: DUR.swapIn, ease: EASE },
              }}
              exit={{
                opacity: 0,
                transition: { duration: DUR.swapOut, ease: EASE },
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
                  color: COLORS.ink,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                <Download
                  size={14}
                  color={COLORS.accent}
                  aria-hidden="true"
                  style={{ flexShrink: 0 }}
                />
                <span
                  style={{
                    minWidth: 0,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <span lang={code}>{info.native}</span>
                  {' · '}
                  {bgLabel(lang, state.pct)}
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
                    initial={{ scaleX: 0.05 }}
                    animate={{
                      scaleX: Math.max(0.08, Math.min(1, state.pct / 100)),
                    }}
                    transition={{ duration: reduce ? 0 : 0.25, ease: EASE }}
                    style={{
                      display: 'block',
                      height: '100%',
                      width: '100%',
                      transformOrigin: '0% 50%',
                      background: COLORS.accent,
                    }}
                  />
                </span>
              </Glass>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Overlay>
  );
}
