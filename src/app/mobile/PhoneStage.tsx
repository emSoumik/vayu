import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { BatteryFull, Signal, Wifi } from 'lucide-react';
import { ConnectivityBanner } from '../components/shared/ConnectivityBanner';
import { InstallPrompt } from '../components/shared/InstallPrompt';
import { KolamDots } from '../watch/motifs';
import { Dock } from './Dock';
import { TAB_LABELS, panelId, tabFromQuery, tabId, type Tab } from './tabs';
import { Sheet } from './Sheet';
import { ProfileSheet } from './screens/ProfileSheet';
import { SummaryScreen } from './screens/SummaryScreen';
import { TrendsScreen } from './screens/TrendsScreen';
import { Skeleton, SkeletonRegion } from './components/Skeleton';
import { EASE, FONT, SYS, UI } from './ui';

const PHONE_W = 393;
const PHONE_H = 852;
const BEZEL = 12;
/** Below this width the app runs full-bleed, like a real phone. */
const FRAME_MIN_WIDTH = 520;

const loadRoutes = () =>
  import('./screens/RoutesScreen').then((m) => ({ default: m.RoutesScreen }));
const RoutesScreen = lazy(loadRoutes);

/** Matches the Routes screen layout (title, search card, map, route rows) so nothing shifts when it loads. */
function RoutesSkeleton() {
  return (
    <SkeletonRegion label="Loading routes">
      <div
        style={{
          position: 'absolute',
          inset: 0,
          padding: 'var(--vw-top, 56px) 16px 120px',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div style={{ padding: '6px 4px 8px' }}>
          <Skeleton width={150} height={36} radius={10} />
        </div>
        <Skeleton height={104} radius={22} />
        <Skeleton height={250} radius={22} />
        <Skeleton height={64} radius={22} />
        <Skeleton height={64} radius={22} />
      </div>
    </SkeletonRegion>
  );
}

function MobileApp({ framed }: { framed: boolean }) {
  const reduced = !!useReducedMotion();
  const [tab, setTab] = useState<Tab>(() =>
    typeof window === 'undefined'
      ? 'summary'
      : tabFromQuery(window.location.search),
  );
  const [profile, setProfile] = useState(false);
  const [routesVisited, setRoutesVisited] = useState(() => tab === 'routes');
  const appRef = useRef<HTMLDivElement>(null);

  const changeTab = useCallback((next: Tab) => {
    setTab(next);
    if (next === 'routes') setRoutesVisited(true);
  }, []);

  useEffect(() => {
    document.title = `${TAB_LABELS[tab]} · Vāyu`;
    const url = new URL(window.location.href);
    if (url.searchParams.get('tab') !== tab) {
      url.searchParams.set('tab', tab);
      window.history.replaceState(null, '', url);
    }
  }, [tab]);

  const closeProfile = useCallback(() => setProfile(false), []);
  const routesOn = tab === 'routes';
  const fade = {
    initial: { opacity: 0, y: reduced ? 0 : 10 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0 },
    transition: { duration: reduced ? 0.12 : 0.3, ease: EASE },
  };

  return (
    <div
      className="vy-root"
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: '#000',
        ['--vw-top' as string]: framed
          ? '58px'
          : 'calc(env(safe-area-inset-top, 0px) + 16px)',
      }}
    >
      <motion.div
        ref={appRef}
        animate={
          reduced
            ? undefined
            : {
                scale: profile ? 0.94 : 1,
                borderRadius: profile ? 30 : 0,
                y: profile ? 8 : 0,
              }
        }
        transition={{ type: 'spring', duration: 0.5, bounce: 0 }}
        style={{
          position: 'absolute',
          inset: 0,
          overflow: 'hidden',
          background: UI.bg,
          borderRadius: 0,
          willChange: profile ? 'transform' : undefined,
        }}
      >
        <AnimatePresence initial={false}>
          {tab === 'summary' && (
            <motion.div
              key="summary"
              role="tabpanel"
              id={panelId('summary')}
              aria-labelledby={tabId('summary')}
              {...fade}
              style={{ position: 'absolute', inset: 0 }}
            >
              <SummaryScreen
                onProfile={() => setProfile(true)}
                onTrends={() => changeTab('trends')}
              />
            </motion.div>
          )}
          {tab === 'trends' && (
            <motion.div
              key="trends"
              role="tabpanel"
              id={panelId('trends')}
              aria-labelledby={tabId('trends')}
              {...fade}
              style={{ position: 'absolute', inset: 0 }}
            >
              <TrendsScreen />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Routes stays mounted after its first visit so the map keeps its state; MapLibre only loads on demand. */}
        <div
          role="tabpanel"
          id={panelId('routes')}
          aria-labelledby={tabId('routes')}
          style={{
            position: 'absolute',
            inset: 0,
            opacity: routesOn ? 1 : 0,
            visibility: routesOn ? 'visible' : 'hidden',
            transition: `opacity 300ms cubic-bezier(0.32,0.72,0,1), visibility 0s linear ${routesOn ? '0s' : '0.3s'}`,
          }}
        >
          {routesVisited && (
            <Suspense fallback={<RoutesSkeleton />}>
              <RoutesScreen />
            </Suspense>
          )}
        </div>

        {framed && (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: 56,
              pointerEvents: 'none',
              zIndex: 15,
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              background: 'rgba(246,243,250,0.18)',
              maskImage: 'linear-gradient(#000 55%, transparent)',
              WebkitMaskImage: 'linear-gradient(#000 55%, transparent)',
            }}
          />
        )}

        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: framed ? 56 : 'calc(env(safe-area-inset-top, 0px) + 8px)',
            display: 'flex',
            justifyContent: 'center',
            padding: '0 16px',
            zIndex: 60,
            pointerEvents: 'none',
          }}
        >
          <ConnectivityBanner />
        </div>

        <div
          style={{
            position: 'absolute',
            left: 16,
            right: 16,
            bottom: framed
              ? 100
              : 'calc(env(safe-area-inset-bottom, 0px) + 92px)',
            zIndex: 55,
          }}
        >
          <InstallPrompt />
        </div>

        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: framed
              ? 26
              : 'calc(env(safe-area-inset-bottom, 0px) + 14px)',
            display: 'flex',
            justifyContent: 'center',
            padding: '0 24px',
            zIndex: 20,
          }}
        >
          <Dock
            active={tab}
            onChange={changeTab}
            onIntent={(t) => t === 'routes' && void loadRoutes()}
          />
        </div>
      </motion.div>

      <AnimatePresence>
        {profile && (
          <Sheet
            label="Profile"
            onClose={closeProfile}
            top={framed ? 54 : 12}
            backgroundRef={appRef}
          >
            <ProfileSheet onDone={closeProfile} />
          </Sheet>
        )}
      </AnimatePresence>
    </div>
  );
}

/** The iPhone status bar: time on the left, signal, Wi-Fi and battery on the right. Decorative only. */
function StatusBar() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(id);
  }, []);
  const time = `${now.getHours() % 12 || 12}:${String(now.getMinutes()).padStart(2, '0')}`;
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 54,
        zIndex: 90,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '4px 34px 0 40px',
        color: '#000',
        pointerEvents: 'none',
      }}
    >
      <span
        style={{
          fontFamily: FONT.text,
          fontSize: 17,
          fontWeight: 600,
          fontVariantNumeric: 'tabular-nums',
          letterSpacing: '-0.01em',
        }}
      >
        {time}
      </span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <Signal size={16} strokeWidth={2.4} />
        <Wifi size={16} strokeWidth={2.4} />
        <BatteryFull size={22} strokeWidth={1.8} />
      </span>
    </div>
  );
}

function useViewport() {
  const read = () => ({ w: window.innerWidth, h: window.innerHeight });
  const [vp, setVp] = useState(read);
  useEffect(() => {
    const on = () => setVp(read());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return vp;
}

/** An iPhone on a quiet studio backdrop on large screens; full-bleed on phones. */
export function PhoneStage() {
  const vp = useViewport();
  const framed = vp.w >= FRAME_MIN_WIDTH;
  const outerW = PHONE_W + BEZEL * 2;
  const outerH = PHONE_H + BEZEL * 2;
  const scale = Math.min(1, (vp.w - 24) / outerW, (vp.h - 24) / outerH);

  if (!framed) {
    return (
      <div style={{ position: 'fixed', inset: 0 }}>
        <MobileApp framed={false} />
      </div>
    );
  }

  return (
    <div
      style={{
        position: 'relative',
        minHeight: '100dvh',
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background:
          'radial-gradient(80% 70% at 50% 40%, #FFFFFF 0%, #ECE8F5 70%, #E0DBEE 100%)',
        overflow: 'hidden',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.7,
          pointerEvents: 'none',
        }}
      >
        <KolamDots color="rgba(47,63,191,0.12)" />
      </div>
      <a
        href="#/watch"
        className="vy-focus vy-press"
        style={{
          position: 'absolute',
          top: 20,
          right: 24,
          zIndex: 2,
          minHeight: 44,
          padding: '0 16px',
          borderRadius: 999,
          display: 'inline-flex',
          alignItems: 'center',
          background: 'rgba(255,255,255,0.8)',
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          boxShadow: `0 4px 14px rgba(20,18,58,0.1), inset 0 0 0 0.5px ${SYS.gold}`,
          color: UI.label,
          fontFamily: FONT.text,
          fontSize: 15,
          fontWeight: 500,
          textDecoration: 'none',
        }}
      >
        Watch companion
      </a>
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
            <MobileApp framed />
            <StatusBar />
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
