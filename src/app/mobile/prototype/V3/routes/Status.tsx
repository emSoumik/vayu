/** PROTOTYPE (throwaway): no-route, error and offline words in the sheet. Title, one line, one action. No icon tile. */
import { motion } from 'motion/react';
import { useI18n } from '../../../../i18n/useI18n';
import { EASE_V3, PRESS, PRESS_T, SP, TYPE, V3, bodyStyle } from '../theme';

export function Status({ kind, title, body, actionLabel, onAction }: { kind: 'error' | 'empty' | 'offline'; title: string; body: string; actionLabel?: string; onAction?: () => void }) {
  const { lang } = useI18n();
  return (
    <motion.div role={kind === 'empty' ? 'status' : 'alert'} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.32, ease: EASE_V3 }} style={{ paddingTop: SP.xs, minHeight: 132 }}>
      <div style={{ ...bodyStyle(lang, 20), fontWeight: 600, lineHeight: 1.3, textWrap: 'balance' }}>{title}</div>
      <p style={{ ...bodyStyle(lang, TYPE.body), color: V3.ink2, margin: SP.xs + 'px 0 0', textWrap: 'pretty' }}>{body}</p>
      {onAction && actionLabel && (
        <motion.button type="button" onClick={onAction} whileTap={{ scale: PRESS }} transition={PRESS_T} className="v3-focus" style={{ ...bodyStyle(lang, TYPE.body), fontWeight: 600, marginTop: SP.md, height: 44, padding: '0 18px', borderRadius: 14, border: 'none', background: V3.ink, color: V3.white, cursor: 'pointer', touchAction: 'manipulation' }}>
          {actionLabel}
        </motion.button>
      )}
    </motion.div>
  );
}
