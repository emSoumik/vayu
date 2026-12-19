/** The app shell ("Sky"): one sky, visited tabs stay mounted, floating glass dock, overlay root. First run shows the Onboarding flow on the same sky. */
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { OverlayCtx } from './Tray';
import { Sky, TodayTopFade, skyText } from './Sky';
import { Dock, TABS, type Tab } from './Dock';
import { ThemePickerCtx, useThemePicker } from './themes/picker';
import { PreviewBar } from './themes/PreviewBar';
import { useHomeTheme } from './themes/store';
import { ToastHost } from './Toast';
import { GlassStyles } from './Glass';
import { ONBOARDED_KEY } from './onboardingKey';
import { Safe } from './Safe';
import { Today } from './Today';
import { LanguageSyncPill } from './LanguageSyncPill';
import { DUR, EASE_V3, INNER_FILL, PAGE_X, SP, V3, ensureFonts } from './theme';
// Lazy + boundary: a half-edited file in one of these must not blank the whole app.
const Onboarding = lazy(() => import('./Onboarding').then((m) => ({ default: m.Onboarding })));

/**
 * A tab that loads on demand. The first load is only the shell and Today: Routes (and MapLibre with it), Trends and You arrive
 * when idle or the moment a finger lands on their dock button, so switching still feels instant. Once the module is in, the
 * tab renders it directly instead of through React.lazy, so a prefetched tab never flashes its fallback.
 */
function lazyTab(load: () => Promise<ComponentType>) {
  let pending: Promise<ComponentType> | null = null;
  let ready: ComponentType | null = null;
  const fetch = () =>
    (pending ??= load().then(
      (c) => (ready = c),
      (e: unknown) => {
        pending = null; // A failed chunk (offline, new deploy) may be retried on the next intent.
        throw e;
      },
    ));
  const Lazy = lazy(() => fetch().then((c) => ({ default: c })));
  // Fixed per mount: swapping from the lazy wrapper to the loaded component later would remount the tab and lose its state.
  const Slot = () => {
    const [C] = useState<ComponentType>(() => ready ?? Lazy);
    return <C />;
  };
  return { fetch, Slot };
}
const ROUTES = lazyTab(() => import('./Routes').then((m) => m.RoutesTab));
const TRENDS = lazyTab(() => import('./Trends').then((m) => m.TrendsTab));
const YOU = lazyTab(() => import('./You').then((m) => m.YouTab));
const LAZY_TABS: Partial<Record<Tab, ReturnType<typeof lazyTab>>> = { routes: ROUTES, trends: TRENDS, you: YOU };
const prefetchTab = (t: Tab) => void LAZY_TABS[t]?.fetch().catch(() => {});

/** Shown only if a tab is opened before its chunk lands: the shape of the screen, never a spinner. */
function RoutesFallback() {
  return <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: '#EEF0F3' }} />;
}
function ListFallback() {
  const bar = (h: number, w: number | string = '100%') => <div style={{ height: h, width: w, borderRadius: 20, background: INNER_FILL }} />;
  return (
    <div aria-hidden="true" style={{ position: 'absolute', inset: 0, padding: `0 ${PAGE_X}px`, paddingTop: 'calc(var(--vw-top) + 8px)', display: 'grid', alignContent: 'start', gap: SP.md }}>
      {bar(34, '44%')}
      {bar(320)}
      {bar(180)}
    </div>
  );
}

/** Pointer-events-none fade so scrolling content dissolves under the dock instead of colliding with it. */
function DockScrim() {
  return (
    <div
      aria-hidden="true"
      style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 140, zIndex: 1, pointerEvents: 'none', background: 'linear-gradient(to bottom, rgba(243,245,249,0), rgba(243,245,249,0.9))' }}
    />
  );
}

const SLIDE = 24;

const readTab = (): Tab => {
  const t = new URLSearchParams(window.location.search).get('tab');
  return (TABS as readonly string[]).includes(t ?? '') ? (t as Tab) : 'today';
};
const shouldOnboard = () => {
  if (new URLSearchParams(window.location.search).get('onboard') === '1') return true;
  try {
    return window.localStorage.getItem(ONBOARDED_KEY) !== '1';
  } catch {
    return false;
  }
};

/** `framed`: true inside the desktop phone bezel (status bar + island overlay the top 54px), false when full-bleed on a phone. */
export default function AppV3({ framed }: { framed: boolean }) {
  const [tab, setTabState] = useState<Tab>(readTab);
  const [visited, setVisited] = useState<Tab[]>(() => [readTab()]);
  const [onboarding, setOnboarding] = useState(shouldOnboard);
  const [aqi, setAqi] = useState<number | null>(null);
  const homeTheme = useHomeTheme();
  const [overlay, setOverlay] = useState<HTMLElement | null>(null);
  const [landing, setLanding] = useState(false);
  const prev = useRef<Tab>(readTab());
  const first = useRef<Tab>(readTab());

  const landTimer = useRef(0);
  const landUntil = useRef(0);
  useEffect(ensureFonts, []);
  useEffect(() => () => window.clearTimeout(landTimer.current), []);
  // Warm the other tabs once the first screen has settled, off the critical path (and not at all on Save-Data).
  useEffect(() => {
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    let idle = 0;
    let timer = 0;
    const run = () => (['routes', 'trends', 'you'] as const).forEach(prefetchTab);
    const schedule = () => {
      timer = window.setTimeout(() => {
        if ('requestIdleCallback' in window) idle = window.requestIdleCallback(run, { timeout: 4000 });
        else run();
      }, 1500);
    };
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });
    return () => {
      window.removeEventListener('load', schedule);
      window.clearTimeout(timer);
      if (idle && 'cancelIdleCallback' in window) window.cancelIdleCallback(idle);
    };
  }, []);
  // Hidden tabs stay mounted (scroll, state) but skip style, layout and paint once their exit has finished.
  const [parked, setParked] = useState<Tab[]>([]);

  const setTab = useCallback((next: Tab) => {
    prefetchTab(next);
    setParked((p) => (p.includes(next) ? p.filter((x) => x !== next) : p));
    setTabState((cur) => {
      prev.current = cur;
      return next;
    });
    setVisited((v) => (v.includes(next) ? v : [...v, next]));
    const p = new URLSearchParams(window.location.search);
    p.set('tab', next);
    window.history.replaceState(null, '', `${window.location.pathname}?${p.toString()}${window.location.hash}`);
  }, []);

  const finish = useCallback(() => {
    setLanding(true);
    landUntil.current = Date.now() + 2200;
    window.clearTimeout(landTimer.current);
    landTimer.current = window.setTimeout(() => setLanding(false), 2000);
    setOnboarding(false);
    const p = new URLSearchParams(window.location.search);
    p.delete('onboard');
    const q = p.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${q ? '?' + q : ''}${window.location.hash}`);
  }, []);

  // Today reports null until its first reading lands. Right after onboarding that would fade the picked place's sky to neutral and back, so those early nulls are ignored.
  const onTodayAqi = useCallback((v: number | null) => {
    if (v == null && Date.now() < landUntil.current) return;
    setAqi(v);
  }, []);

  const openTrends = useCallback(() => setTab('trends'), [setTab]);
  const followToday = !onboarding && tab === 'today';
  const render = (t: Tab) =>
    t === 'today' ? (
      <Today onAqi={onTodayAqi} onOpenTrends={openTrends} />
    ) : t === 'routes' ? (
      <Safe name="Routes"><Suspense fallback={<RoutesFallback />}><ROUTES.Slot /></Suspense></Safe>
    ) : t === 'trends' ? (
      <Safe name="Trends"><Suspense fallback={<ListFallback />}><TRENDS.Slot /></Suspense></Safe>
    ) : (
      <Safe name="You"><Suspense fallback={<ListFallback />}><YOU.Slot /></Suspense></Safe>
    );
  const at = TABS.indexOf(tab);
  // Home theme picker: You opens a live preview on Today; Choose saves it and raises the Undo toast.
  const picker = useThemePicker({ tab, setTab });
  const pickerCtx = useMemo(() => ({ aqi, start: picker.start }), [aqi, picker.start]);

  return (
    <MotionConfig reducedMotion="user">
      <OverlayCtx.Provider value={overlay}>
        <ThemePickerCtx.Provider value={pickerCtx}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            overflow: 'hidden',
            isolation: 'isolate',
            containerType: 'size',
            ['--sky-text' as string]: skyText(aqi, homeTheme),
            background: V3.ground,
            color: V3.ink,
            ['--vw-top' as string]: framed ? '52px' : 'calc(env(safe-area-inset-top, 0px) + 16px)',
          }}
        >
          <GlassStyles />
          <Sky aqi={aqi} tab={onboarding ? 0 : at} follow={followToday} />
          {!onboarding &&
            visited.map((t) => {
              const on = t === tab;
              const off = TABS.indexOf(t) < at ? -SLIDE : SLIDE;
              const from = TABS.indexOf(prev.current) < at ? SLIDE : -SLIDE;
              return (
                <motion.div
                  key={t}
                  data-v3-content=""
                  aria-hidden={!on}
                  {...(picker.preview ? { inert: '' as unknown as boolean } : {})}
                  initial={t === first.current ? (landing ? { opacity: 0 } : false) : { opacity: 0, x: from }}
                  animate={on ? { opacity: 1, x: 0, visibility: 'visible', transition: { duration: DUR.tabIn, ease: EASE_V3, delay: landing && t === first.current ? 0.2 : 0 } } : { opacity: 0, x: off, transitionEnd: { visibility: 'hidden' }, transition: { duration: DUR.tabOut, ease: EASE_V3 } }}
                  onAnimationComplete={() => {
                    if (!on) setParked((p) => (p.includes(t) ? p : [...p, t]));
                  }}
                  style={{ position: 'absolute', inset: 0, zIndex: 2, pointerEvents: on ? 'auto' : 'none', contentVisibility: !on && parked.includes(t) ? 'hidden' : undefined }}
                >
                  {render(t)}
                </motion.div>
              );
            })}
          {!onboarding && <TodayTopFade follow={followToday} />}
          <AnimatePresence>{onboarding && (
            <Safe key="onboarding" name="Onboarding">
              <Suspense fallback={null}>
                <Onboarding onDone={finish} onAqi={setAqi} />
              </Suspense>
            </Safe>
          )}</AnimatePresence>
          {!onboarding && (
            <motion.div initial={landing ? { opacity: 0 } : false} animate={{ opacity: picker.preview ? 0 : 1 }} transition={{ duration: picker.preview ? 0.2 : 0.4, ease: EASE_V3, delay: landing && !picker.preview ? 0.4 : 0 }} data-v3-content="" {...(picker.preview ? { inert: '' as unknown as boolean } : {})} style={{ position: 'absolute', inset: 0, zIndex: 40, pointerEvents: 'none' }}>
              <DockScrim />
              <Dock tab={tab} onTab={setTab} onIntent={prefetchTab} framed={framed} />
            </motion.div>
          )}
          <LanguageSyncPill />
          <AnimatePresence>
            {!onboarding && picker.preview && <PreviewBar key="theme-preview" theme={picker.preview} onPick={picker.pick} onChoose={picker.choose} onCancel={picker.cancel} framed={framed} />}
          </AnimatePresence>
          {!onboarding && <ToastHost toast={picker.toast} onDismiss={picker.dismissToast} framed={framed} />}
          <div ref={setOverlay} style={{ position: 'absolute', inset: 0, zIndex: 60, pointerEvents: 'none' }} />
        </div>
        </ThemePickerCtx.Provider>
      </OverlayCtx.Provider>
    </MotionConfig>
  );
}
