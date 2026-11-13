import { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../lib/air/connectivity';
import { EASE, FONT, SYS, TEXT, UI, rgba, useT } from '../../mobile/ui';

export interface ConnectivityBannerProps {
  className?: string;
  onReconnect?: () => void;
}

/** Glass pill shown only while the device is offline. Says plainly what data the screens fall back to. */
export function ConnectivityBanner({
  className = '',
  onReconnect,
}: ConnectivityBannerProps) {
  const isOnline = useOnlineStatus();
  const reduced = !!useReducedMotion();
  const { t } = useT();

  useEffect(() => {
    if (isOnline) onReconnect?.();
  }, [isOnline, onReconnect]);

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          role="status"
          aria-live="polite"
          className={className}
          initial={
            reduced ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.97 }
          }
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
          transition={{ duration: reduced ? 0.12 : 0.3, ease: EASE }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            maxWidth: '100%',
            padding: '8px 14px 8px 12px',
            borderRadius: 999,
            background: 'rgba(255,255,255,0.82)',
            backdropFilter: 'blur(18px) saturate(1.6)',
            WebkitBackdropFilter: 'blur(18px) saturate(1.6)',
            boxShadow: `0 6px 20px rgba(20,18,58,0.14), inset 0 0 0 1px ${rgba(SYS.orange, 0.4)}`,
            color: TEXT.orange,
            fontFamily: FONT.text,
            fontSize: 13,
            fontWeight: 600,
            lineHeight: 1.25,
          }}
        >
          <WifiOff
            size={16}
            strokeWidth={2.2}
            aria-hidden="true"
            style={{ flexShrink: 0 }}
          />
          <span>
            You’re offline. Showing saved or demo data.
            <span style={{ fontWeight: 500, color: UI.label2 }}>
              {' '}
              · {t('ऑफ़लाइन', 'ಆಫ್‌ಲೈನ್')}
            </span>
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
