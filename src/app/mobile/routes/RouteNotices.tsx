/** What floats over the map for a moment: no connection, or a position that can't be used. */
import { AnimatePresence, motion } from 'motion/react';
import { WifiOff } from 'lucide-react';
import type { useRoutePlanner } from '../../hooks/useRoutePlanner';
import { useI18n } from '../../i18n/useI18n';
import { COLORS, SP, TYPE, bodyStyle } from '../theme';
import type { T } from './Along';
import { CARD_SHADOW } from './colors';

export function RouteNotices({
  online,
  notice,
  t,
}: {
  online: boolean;
  notice: ReturnType<typeof useRoutePlanner>['notice'];
  t: T;
}) {
  const { s, lang } = useI18n();
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 'calc(var(--vw-top) + ' + SP.sm + 'px)',
        zIndex: 40,
        pointerEvents: 'none',
        paddingLeft: 'max(' + SP.md + 'px, var(--vw-safe-left, 0px))',
        paddingRight: 'max(' + SP.md + 'px, var(--vw-safe-right, 0px))',
        display: 'flex',
        flexDirection: 'column',
        gap: SP.sm,
      }}
    >
      <AnimatePresence>
        {!online && (
          <motion.span
            key="offline"
            role="status"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{
              ...bodyStyle(lang, TYPE.caption),
              fontWeight: 600,
              alignSelf: 'flex-start',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              borderRadius: 12,
              background: COLORS.white,
              boxShadow: CARD_SHADOW,
            }}
          >
            <WifiOff size={14} aria-hidden="true" /> {s('rtOffline')}
          </motion.span>
        )}
      </AnimatePresence>
      <div aria-live="polite">
        <AnimatePresence>
          {notice && (
            <motion.div
              key={notice.id}
              role="alert"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
              style={{
                ...bodyStyle(lang, TYPE.caption),
                padding: '10px 14px',
                borderRadius: 12,
                background: COLORS.white,
                boxShadow: CARD_SHADOW,
              }}
            >
              {notice.kind === 'outside' ? t('outside') : s('rtLocateFail')}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
