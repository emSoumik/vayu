import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Download, Share, X } from 'lucide-react';
import { EASE, FONT, SYS, TEXT, UI, rgba } from '../../mobile/ui';
import { readStorage, writeStorage } from '../../lib/storage';

export const INSTALL_DISMISSED_KEY = 'vayu.installDismissed';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface InstallPromptProps {
  className?: string;
  onInstalled?: () => void;
}

function isIosSafariNotStandalone(): boolean {
  if (typeof window === 'undefined') return false;

  const userAgent = window.navigator.userAgent;
  const isIos =
    /iPad|iPhone|iPod/.test(userAgent) ||
    (userAgent.includes('Macintosh') && window.navigator.maxTouchPoints > 1);
  const isSafari =
    /WebKit/.test(userAgent) &&
    /Safari/.test(userAgent) &&
    !/(CriOS|FxiOS|EdgiOS|OPiOS|GSA)/.test(userAgent);
  const navigatorWithStandalone = window.navigator as Navigator & {
    standalone?: boolean;
  };
  const isStandalone =
    navigatorWithStandalone.standalone === true ||
    window.matchMedia?.('(display-mode: standalone)').matches === true;

  return isIos && isSafari && !isStandalone;
}

/**
 * A reusable install control. It stays hidden unless this browser offers the
 * native install prompt (or this is iOS Safari, which needs manual steps), and
 * does not imply that installation succeeded. It can be dismissed for good.
 */
export function InstallPrompt({
  className = '',
  onInstalled,
}: InstallPromptProps) {
  const reduced = !!useReducedMotion();
  const [promptEvent, setPromptEvent] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isPrompting, setIsPrompting] = useState(false);
  const [showIosGuidance] = useState(isIosSafariNotStandalone);
  const [dismissed, setDismissed] = useState(() =>
    readStorage<boolean>(INSTALL_DISMISSED_KEY, false),
  );

  useEffect(() => {
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setPromptEvent(null);
      onInstalled?.();
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, [onInstalled]);

  const requestInstall = useCallback(async () => {
    if (!promptEvent || isPrompting) return;
    setIsPrompting(true);
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === 'accepted') setPromptEvent(null);
    } finally {
      setIsPrompting(false);
    }
  }, [isPrompting, promptEvent]);

  const dismiss = () => {
    writeStorage(INSTALL_DISMISSED_KEY, true);
    setDismissed(true);
  };

  const visible = !dismissed && (showIosGuidance || !!promptEvent);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="install"
          initial={
            reduced ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.97 }
          }
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
          transition={{ duration: reduced ? 0.12 : 0.35, ease: EASE }}
          className={`vayu-install-prompt ${className}`.trim()}
          style={cardStyle}
        >
          {showIosGuidance ? (
            <aside
              aria-label="Add Vayu to your Home Screen"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                minWidth: 0,
                flex: 1,
              }}
            >
              <span aria-hidden="true" style={iconStyle}>
                <Share size={18} strokeWidth={2.2} />
              </span>
              <span style={{ minWidth: 0 }}>
                <strong
                  style={{
                    display: 'block',
                    fontSize: 15,
                    fontWeight: 600,
                    color: UI.label,
                  }}
                >
                  Add Vayu to Home Screen
                </strong>
                <span
                  style={{
                    display: 'block',
                    marginTop: 2,
                    fontSize: 13,
                    color: UI.label2,
                    lineHeight: 1.3,
                  }}
                >
                  In Safari, tap Share, then Add to Home Screen.
                </span>
              </span>
            </aside>
          ) : (
            <>
              <span aria-hidden="true" style={iconStyle}>
                <Download size={18} strokeWidth={2.2} />
              </span>
              <span
                style={{
                  flex: 1,
                  minWidth: 0,
                  fontSize: 15,
                  fontWeight: 600,
                  color: UI.label,
                }}
              >
                Use Vayu like an app
              </span>
              <button
                type="button"
                onClick={() => void requestInstall()}
                disabled={isPrompting}
                className="vy-focus vy-press"
                style={{
                  minHeight: 40,
                  padding: '0 16px',
                  borderRadius: 999,
                  border: 'none',
                  background: SYS.mint,
                  color: '#fff',
                  fontFamily: FONT.text,
                  fontSize: 15,
                  fontWeight: 600,
                  cursor: isPrompting ? 'progress' : 'pointer',
                  flexShrink: 0,
                }}
              >
                {isPrompting ? 'Opening install…' : 'Install Vayu'}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss install tip"
            className="vy-focus vy-press"
            style={{
              width: 44,
              height: 44,
              margin: '-8px -10px -8px 0',
              borderRadius: 999,
              border: 'none',
              background: 'transparent',
              color: UI.label3,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <X size={18} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const cardStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  padding: '12px 14px',
  borderRadius: 22,
  background: 'rgba(255,255,255,0.86)',
  backdropFilter: 'blur(22px) saturate(1.7)',
  WebkitBackdropFilter: 'blur(22px) saturate(1.7)',
  boxShadow: `0 12px 30px rgba(20,18,58,0.16), inset 0 0 0 0.5px ${rgba(SYS.gold, 0.5)}`,
  fontFamily: FONT.text,
  color: UI.label,
} as const;

const iconStyle = {
  width: 36,
  height: 36,
  borderRadius: 10,
  flexShrink: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: rgba(SYS.mint, 0.14),
  color: TEXT.mint,
} as const;
