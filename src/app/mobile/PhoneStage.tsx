import { useSyncExternalStore, type CSSProperties } from 'react';
import { UNDER } from './chrome/under';
import AppShell from './AppShell';

const PHONE_W = 393;
const PHONE_H = 852;
const BEZEL = 12;
/** A phone, or any screen under this on its short side, runs full-bleed. */
const FRAME_MIN_SHORT_SIDE = 520;
const TOUCH_ONLY = '(pointer: coarse) and (hover: none)';

interface Stage {
  framed: boolean;
  w: number;
  h: number;
}

let cache: Stage = { framed: true, w: 0, h: 0 };

/** Read the viewport; keeps one object identity until something actually changes. */
function readStage(): Stage {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const framed =
    !window.matchMedia(TOUCH_ONLY).matches &&
    Math.min(w, h) >= FRAME_MIN_SHORT_SIDE;
  // Full-bleed never needs the size, so a rotating phone doesn't re-render the app.
  const next: Stage = framed ? { framed, w, h } : { framed, w: 0, h: 0 };
  if (next.framed === cache.framed && next.w === cache.w && next.h === cache.h)
    return cache;
  cache = next;
  return cache;
}

function subscribeStage(notify: () => void) {
  const touch = window.matchMedia(TOUCH_ONLY);
  window.addEventListener('resize', notify);
  touch.addEventListener('change', notify);
  return () => {
    window.removeEventListener('resize', notify);
    touch.removeEventListener('change', notify);
  };
}

const serverStage: Stage = { framed: false, w: 0, h: 0 };

/**
 * Framed or full-bleed is not decided by width alone: a phone in landscape (844 x 390) is still a phone.
 * Full-bleed on touch-only devices or when the short side is under 520px; framed otherwise.
 */
function useStage(): Stage {
  return useSyncExternalStore(subscribeStage, readStage, () => serverStage);
}

/** A quiet dot grid on the studio backdrop, fading out toward the middle. */
const DOTS: CSSProperties = {
  position: 'absolute',
  inset: 0,
  opacity: 0.7,
  pointerEvents: 'none',
  backgroundImage:
    'radial-gradient(circle at 12px 12px, rgba(47,63,191,0.12) 1.15px, transparent 1.6px)',
  backgroundSize: '24px 24px',
  WebkitMaskImage:
    'radial-gradient(72% 72% at 50% 50%, transparent 25%, #000 100%)',
  maskImage: 'radial-gradient(72% 72% at 50% 50%, transparent 25%, #000 100%)',
};

/** An iPhone on a quiet studio backdrop on large screens; full-bleed on phones. */
export function PhoneStage() {
  const { framed, w, h } = useStage();
  const outerW = PHONE_W + BEZEL * 2;
  const outerH = PHONE_H + BEZEL * 2;
  const scale = Math.min(1, (w - 24) / outerW, (h - 24) / outerH);

  if (!framed) {
    return (
      <div
        style={{
          // iOS Safari: absolute, so the page flows on under its glass toolbar (a fixed box is clipped at the toolbar and Safari paints a
          // solid block below it; see chrome/under.ts). Clipped sideways only, for the tab slides.
          // Everywhere else fixed: Chrome on Android sizes an absolute root to its full layout height, which runs under its own bottom
          // toolbar and hid the dock there, while a fixed box is kept inside the visible area as Chrome's bars come and go.
          ...(UNDER > 0
            ? { position: 'absolute', overflowX: 'clip' }
            : { position: 'fixed', overflow: 'hidden' }),
          inset: 0,
          overscrollBehavior: 'none',
        }}
      >
        <AppShell framed={false} />
      </div>
    );
  }

  return (
    <div
      style={{
        position: 'relative',
        minHeight: '100svh',
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background:
          'radial-gradient(80% 70% at 50% 40%, #FFFFFF 0%, #ECE8F5 70%, #E0DBEE 100%)',
        overflow: 'hidden',
      }}
    >
      <div aria-hidden="true" style={DOTS} />
      <div
        style={{
          width: outerW * scale,
          height: outerH * scale,
          flexShrink: 0,
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: outerW,
            height: outerH,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            borderRadius: 68,
            padding: BEZEL,
            background:
              'linear-gradient(145deg, #2c2c30, #0b0b0d 45%, #1d1d21)',
            boxShadow:
              '0 50px 80px -30px rgba(20,18,58,0.4), 0 20px 30px -20px rgba(20,18,58,0.3), inset 0 0 0 1.5px rgba(255,255,255,0.16), inset 0 0 0 5px #050507',
          }}
        >
          <div
            style={{
              position: 'relative',
              width: PHONE_W,
              height: PHONE_H,
              borderRadius: 56,
              overflow: 'hidden',
              isolation: 'isolate',
              background: '#000',
            }}
          >
            <AppShell framed />
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: 11,
                left: '50%',
                marginLeft: -62,
                width: 124,
                height: 36,
                borderRadius: 999,
                background: '#000',
                zIndex: 95,
                pointerEvents: 'none',
              }}
            />
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                bottom: 8,
                left: '50%',
                marginLeft: -68,
                width: 136,
                height: 5,
                borderRadius: 999,
                background: '#000',
                zIndex: 95,
                pointerEvents: 'none',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
