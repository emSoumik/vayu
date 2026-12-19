import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { KolamDots } from './motifs';
import { WatchApp } from './WatchApp';
import { PIGMENTS, SANS, rgba } from './tokens';

const STAGE_W = 640;
const STAGE_H = 620;

// Chuna paper ground with a neel glow and warm kesar/rani corners.
const CANVAS =
  'radial-gradient(55% 45% at 50% 48%, #DCE2FF 0%, rgba(220,226,255,0) 72%), radial-gradient(45% 38% at 90% 100%, #FFEBD6 0%, rgba(255,235,214,0) 72%), radial-gradient(40% 34% at 6% 98%, #FCE1EE 0%, rgba(252,225,238,0) 72%), linear-gradient(180deg, #FAF8FD 0%, #F6F3FA 100%)';

function useFit() {
  const read = () =>
    Math.min(
      1,
      (window.innerWidth - 24) / STAGE_W,
      (window.innerHeight - 140) / STAGE_H,
    );
  const [scale, setScale] = useState(read);
  useEffect(() => {
    const on = () => setScale(read());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return Math.max(0.4, scale);
}

/** Full-page watch companion preview with a way back to the phone app. */
export function WatchPage() {
  const scale = useFit();

  useEffect(() => {
    const previous = document.title;
    document.title = 'Watch companion · Vayu';
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <div
      style={{
        position: 'relative',
        minHeight: '100dvh',
        background: CANVAS,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        overflow: 'hidden',
        fontFamily: SANS,
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.6,
          pointerEvents: 'none',
        }}
      >
        <KolamDots color={rgba(PIGMENTS.neel, 0.12)} />
      </div>
      <header
        style={{
          position: 'relative',
          zIndex: 2,
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: 'calc(env(safe-area-inset-top, 0px) + 14px) 16px 0',
        }}
      >
        <a
          href="#/"
          className="vy-focus vy-press"
          style={{
            minHeight: 44,
            padding: '0 16px 0 12px',
            borderRadius: 999,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            background: 'rgba(255,255,255,0.8)',
            backdropFilter: 'blur(14px)',
            WebkitBackdropFilter: 'blur(14px)',
            boxShadow: `0 4px 14px rgba(20,18,58,0.1), inset 0 0 0 0.5px ${PIGMENTS.sona}`,
            color: '#14123A',
            fontSize: 15,
            fontWeight: 500,
            textDecoration: 'none',
          }}
        >
          <ArrowLeft size={18} strokeWidth={1.8} aria-hidden="true" />
          Phone app
        </a>
        <h1
          style={{
            margin: 0,
            fontSize: 13,
            fontWeight: 500,
            color: 'rgba(20,18,58,0.7)',
          }}
        >
          Watch companion preview
        </h1>
      </header>

      <div
        style={{
          position: 'relative',
          width: STAGE_W * scale,
          height: STAGE_H * scale,
          flexShrink: 0,
          margin: '12px 0 0',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: STAGE_W,
            height: STAGE_H,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          <WatchApp />
        </div>
      </div>

      <p
        style={{
          position: 'relative',
          zIndex: 2,
          maxWidth: 440,
          margin: '4px 16px calc(env(safe-area-inset-bottom, 0px) + 20px)',
          textAlign: 'center',
          fontSize: 12.5,
          lineHeight: 1.45,
          color: 'rgba(20,18,58,0.72)',
          textWrap: 'balance',
        }}
      >
        A browser preview, not a paired watch. Air is modelled for your active
        place. Breath and SpO₂ are labelled Sample: Vayu has no sensor for them.
      </p>
    </div>
  );
}
