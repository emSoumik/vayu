import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AlertOverlay } from './AlertOverlay';
import { WatchContext, type DeviceShape, type WatchCtx } from './context';
import { ALERTS, type ActiveAlert } from './data';
import { PREVIEW_ALERTS, useWatchData } from './useWatchData';
import { RoundFrame, SquareFrame } from './Frames';
import { AirScreen } from './screens/Air';
import { BreatheScreen } from './screens/Breathe';
import { NavigateScreen } from './screens/Navigate';
import { RoutesScreen } from './screens/Routes';
import { VitalsScreen } from './screens/Vitals';
import {
  BellButton,
  Brand,
  DeviceSwitch,
  Dock,
  SCREENS,
  ThemeToggle,
} from './Studio';
import {
  EASE,
  EASE_CSS,
  MONO,
  SAFE,
  SIZES,
  THEMES,
  rgba,
  type ThemeName,
} from './tokens';

const SWIPE_PX = 48;

function useClock() {
  const fmt = () => {
    const d = new Date();
    return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  };
  const [now, setNow] = useState(fmt);
  useEffect(() => {
    const id = window.setInterval(() => setNow(fmt()), 10_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

export function WatchApp() {
  const reduced = !!useReducedMotion();
  const [device, setDevice] = useState<DeviceShape>('square');
  const [theme, setTheme] = useState<ThemeName>('day');
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const [alertStep, setAlertStep] = useState(-1);
  const [preview, setPreview] = useState<ActiveAlert | null>(null);
  const data = useWatchData();
  const alert = preview ?? data.liveAlert;
  const { dismissLiveAlert } = data;
  const clearAlert = useCallback(() => {
    setPreview(null);
    dismissLiveAlert();
  }, [dismissLiveAlert]);
  const clock = useClock();

  const go = useCallback((next: number) => {
    setIndex((cur) => {
      const n = (next + SCREENS.length) % SCREENS.length;
      setDir(next > cur ? 1 : -1);
      return n;
    });
  }, []);
  const goTo = (i: number) => go(i);
  const next = useCallback(
    () =>
      setIndex((c) => {
        setDir(1);
        return (c + 1) % SCREENS.length;
      }),
    [],
  );
  const prev = useCallback(
    () =>
      setIndex((c) => {
        setDir(-1);
        return (c - 1 + SCREENS.length) % SCREENS.length;
      }),
    [],
  );
  const side = useCallback(
    () => (alert ? clearAlert() : prev()),
    [alert, prev, clearAlert],
  );
  const crown = useCallback(
    () => (alert ? clearAlert() : next()),
    [alert, next, clearAlert],
  );

  const stepAlert = () => {
    const n = (alertStep + 1) % ALERTS.length;
    setAlertStep(n);
    const kind = ALERTS[n];
    setPreview({ kind, origin: 'preview', detail: PREVIEW_ALERTS[kind] });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'Escape') clearAlert();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, clearAlert]);

  const start = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    start.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const s = start.current;
    start.current = null;
    if (!s || alert) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.5)
      (dx < 0 ? next : prev)();
  };

  const size = SIZES[device];
  const round = device === 'round';
  const ctx: WatchCtx = useMemo(
    () => ({
      theme,
      t: THEMES[theme],
      device,
      round,
      w: size.w,
      h: size.h,
      inner: size.w - SAFE.x * 2,
      reduced,
    }),
    [theme, device, round, size.w, size.h, reduced],
  );
  const t = ctx.t;

  const screen = (() => {
    switch (SCREENS[index].id) {
      case 'vitals':
        return <VitalsScreen data={data} />;
      case 'air':
        return <AirScreen data={data} />;
      case 'routes':
        return <RoutesScreen data={data} />;
      case 'breathe':
        return <BreatheScreen data={data} />;
      default:
        return <NavigateScreen data={data} />;
    }
  })();

  const slide = reduced ? 0 : 28;
  const face = (
    <div
      role="tabpanel"
      id="vw-panel"
      aria-labelledby={`vw-tab-${SCREENS[index].id}`}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (start.current = null)}
      style={{
        position: 'absolute',
        inset: 0,
        background: t.bg,
        color: t.fg,
        overflow: 'hidden',
        userSelect: 'none',
        transition: `background-color 700ms ${EASE_CSS}`,
      }}
    >
      {/* ambient glows */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background:
            theme === 'day'
              ? `radial-gradient(120% 70% at 0% 0%, ${rgba('#2F3FBF', 0.15)}, transparent 60%), radial-gradient(100% 60% at 100% 100%, ${rgba('#FF8A00', 0.15)}, transparent 62%)`
              : `radial-gradient(120% 70% at 50% 0%, ${rgba('#2F3FBF', 0.3)}, transparent 62%)`,
        }}
      />
      <AnimatePresence initial={false} custom={dir}>
        <motion.div
          key={SCREENS[index].id}
          custom={dir}
          variants={{
            enter: (d: number) => ({ x: d * slide, opacity: 0 }),
            center: { x: 0, opacity: 1 },
            exit: (d: number) => ({ x: -d * slide, opacity: 0 }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: reduced ? 0.12 : 0.5, ease: EASE }}
          style={{ position: 'absolute', inset: 0 }}
        >
          {screen}
        </motion.div>
      </AnimatePresence>

      {/* status clock */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: round ? 18 : 15,
          left: round ? 0 : undefined,
          right: round ? 0 : 22,
          textAlign: round ? 'center' : 'right',
          fontFamily: MONO,
          fontSize: 11,
          fontWeight: 500,
          color: t.fg2,
          fontVariantNumeric: 'tabular-nums',
          zIndex: 10,
          pointerEvents: 'none',
        }}
      >
        {clock}
      </div>

      <AnimatePresence>
        {alert && (
          <AlertOverlay
            key={`${alert.origin}-${alert.kind}`}
            alert={alert}
            onDismiss={clearAlert}
          />
        )}
      </AnimatePresence>
    </div>
  );

  const Frame = round ? RoundFrame : SquareFrame;

  return (
    <WatchContext.Provider value={ctx}>
      <div className="vw-root" style={{ position: 'absolute', inset: 0 }}>
        {/* top bar */}
        <div
          style={{
            position: 'absolute',
            top: 22,
            left: 24,
            right: 24,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            zIndex: 5,
          }}
        >
          <Brand />
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <DeviceSwitch device={device} onChange={setDevice} />
            <ThemeToggle
              theme={theme}
              onToggle={() => setTheme((x) => (x === 'day' ? 'night' : 'day'))}
            />
            <BellButton onClick={stepAlert} />
          </div>
        </div>

        {/* watch */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 84,
            bottom: 92,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={device}
              initial={
                reduced
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 1.06, filter: 'blur(8px)' }
              }
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={
                reduced
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.94, filter: 'blur(8px)' }
              }
              transition={{ duration: reduced ? 0.12 : 0.45, ease: EASE }}
              style={{ transform: 'scale(1.14)' }}
            >
              <Frame onCrown={crown} onSide={side}>
                {face}
              </Frame>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* dock */}
        <div
          style={{
            position: 'absolute',
            bottom: 22,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            zIndex: 5,
          }}
        >
          <Dock active={index} onChange={goTo} />
        </div>
      </div>
    </WatchContext.Provider>
  );
}
