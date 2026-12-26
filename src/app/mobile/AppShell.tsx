/** The app shell ("Sky"): one sky, visited tabs stay mounted, floating glass dock, overlay root. First run shows the Onboarding flow on the same sky. */
import {
  Suspense,
  createElement,
  startTransition,
  lazy,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useI18n, type StringKey } from '../i18n/useI18n';
import { OverlayCtx } from './chrome/overlayContext';
import { Sky, TodayTopFade } from './chrome/Sky';
import { useSkyLook } from './chrome/skyClock';
import { Dock } from './chrome/Dock';
import { DOCK_H_CSS, TABS, dockBottom, type Tab } from './chrome/dockConfig';
import { resetDockScroll } from './chrome/dockScroll';
import { EdgeChrome } from './chrome/EdgeChrome';
import { ThemePickerCtx, useThemePicker } from './themes/picker';
import { ToastHost } from './chrome/Toast';
import { GlassStyles } from './chrome/Glass';
import { ONBOARDED_KEY } from './onboardingKey';
import { Safe } from './chrome/Safe';
import { Today } from './today/Today';
import { LanguageSyncPill } from './chrome/LanguageSyncPill';
import { UNDER } from './chrome/under';
import {
  DUR,
  EASE,
  INNER_FILL,
  PAGE_X,
  SP,
  COLORS,
  Z,
  ensureFonts,
} from './theme';
// Lazy + boundary: a half-edited file in one of these must not blank the whole app.
const Onboarding = lazy(() =>
  import('./onboarding/Onboarding').then((m) => ({ default: m.Onboarding })),
);
const loadPreviewBar = () =>
  import('./themes/PreviewBar').then((m) => ({ default: m.PreviewBar }));
const PreviewBar = lazy(loadPreviewBar);
const MemoToday = memo(Today);

const TAB_TITLE_KEYS: Record<Tab, StringKey> = {
  today: 'tabToday',
  routes: 'tabRoutes',
  trends: 'tabTrends',
  you: 'tabYou',
};

const EN_TAB_TITLES: Record<Tab, string> = {
  today: 'Air right now',
  routes: 'Cleaner routes',
  trends: 'Air trends',
  you: 'Your space',
};

function formatTabTitle(
  onboarding: boolean,
  tab: Tab,
  lang: string,
  aqi: number | null,
  s: (key: StringKey) => string,
): string {
  if (onboarding) return 'Vayu · Clear AQI readings, hours ahead';
  const label = lang === 'en' ? EN_TAB_TITLES[tab] : s(TAB_TITLE_KEYS[tab]);
  if (tab === 'today' && aqi != null)
    return `${Math.round(aqi)} AQI · ${label} · Vayu`;
  return `${label} · Vayu`;
}

/**
 * A tab that loads on demand. The first load is only the shell and Today: Routes (and MapLibre with it), Trends and You arrive
 * when idle or the moment a finger lands on their dock button, so switching still feels instant. Once the module is in, the
 * tab renders it directly instead of through React.lazy, so a prefetched tab never flashes its fallback.
 */
function lazyTab<P extends object = Record<string, never>>(
  load: () => Promise<ComponentType<P>>,
) {
  let pending: Promise<ComponentType<P>> | null = null;
  let ready: ComponentType<P> | null = null;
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
  const Slot = memo(function Slot(props: P) {
    const [{ C }] = useState(() => ({ C: ready ?? Lazy }));
    return createElement(C as ComponentType<P>, props);
  });
  return { fetch, Slot };
}
const ROUTES = lazyTab<{ active?: boolean }>(() =>
  import('./routes/Routes').then((m) => m.RoutesTab),
);
const TRENDS = lazyTab(() =>
  import('./trends/Trends').then((m) => m.TrendsTab),
);
const YOU = lazyTab(() => import('./you/You').then((m) => m.YouTab));
const LAZY_TABS: Partial<Record<Tab, { fetch: () => Promise<unknown> }>> = {
  routes: ROUTES,
  trends: TRENDS,
  you: YOU,
};
const prefetchTab = (t: Tab) => void LAZY_TABS[t]?.fetch().catch(() => {});

/** Shown only if a tab is opened before its chunk lands: the shape of the screen, never a spinner. */
function RoutesFallback() {
  return (
    <div
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0, background: '#EEF0F3' }}
    />
  );
}
function ListFallback() {
  const bar = (h: number, w: number | string = '100%') => (
    <div
      style={{ height: h, width: w, borderRadius: 20, background: INNER_FILL }}
    />
  );
  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        padding: `0 ${PAGE_X}px`,
        paddingTop: 'calc(var(--vw-top) + 8px)',
        display: 'grid',
        alignContent: 'start',
        gap: SP.md,
      }}
    >
      {bar(34, '44%')}
      {bar(320)}
      {bar(180)}
    </div>
  );
}

const SLIDE = 24;

const readTab = (): Tab => {
  const t = new URLSearchParams(window.location.search).get('tab');
  return (TABS as readonly string[]).includes(t ?? '') ? (t as Tab) : 'today';
};
const shouldOnboard = () => {
  if (
    import.meta.env.DEV &&
    new URLSearchParams(window.location.search).get('onboard') === '1'
  )
    return true;
  try {
    return window.localStorage.getItem(ONBOARDED_KEY) !== '1';
  } catch {
    return false;
  }
};

/** `framed`: true inside the desktop phone bezel (status bar + island overlay the top 54px), false when full-bleed on a phone. */
export default function AppShell({ framed }: { framed: boolean }) {
  const { lang, s } = useI18n();
  const [tab, setTabState] = useState<Tab>(readTab);
  const [visited, setVisited] = useState<Tab[]>(() => [readTab()]);
  const [onboarding, setOnboarding] = useState(shouldOnboard);
  const [aqi, setAqi] = useState<number | null>(null);
  // While Today tells another part of the day, the sky takes that part's air.
  const skyAqi = useSkyLook() ?? aqi;
  const [overlay, setOverlay] = useState<HTMLElement | null>(null);
  const [landing, setLanding] = useState(false);
  const prev = useRef<Tab>(readTab());
  const tabNow = useRef(tab);
  useEffect(() => {
    tabNow.current = tab;
  }, [tab]);
  const first = useRef<Tab>(readTab());

  const landTimer = useRef(0);
  const landUntil = useRef(0);
  useEffect(ensureFonts, []);
  useEffect(() => () => window.clearTimeout(landTimer.current), []);
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = formatTabTitle(onboarding, tab, lang, aqi, s);
  }, [onboarding, tab, lang, aqi, s]);
  useEffect(() => {
    if (tab === 'you') void loadPreviewBar().catch(() => {});
  }, [tab]);
  // Warm the other tabs once the first screen has settled, off the critical path (and not at all on Save-Data).
  useEffect(() => {
    if (
      (navigator as Navigator & { connection?: { saveData?: boolean } })
        .connection?.saveData
    )
      return;
    let idle = 0;
    let timer = 0;
    let gone = false;
    const run = () => {
      (['routes', 'trends', 'you'] as const).forEach(prefetchTab);
      // Trends and You also mount now, parked (hidden, no layout or paint): building a tab is what stalled the first tap on it (about five
      // frames on a 4x-slowed CPU) before its slide could start. Routes waits for its tap: the map is heavy and owns the GPU.
      void Promise.all([TRENDS.fetch(), YOU.fetch()]).then(
        () => {
          if (gone) return;
          startTransition(() => {
            setVisited((v) => [
              ...v,
              ...(['trends', 'you'] as const).filter((t) => !v.includes(t)),
            ]);
            setParked((p) => [
              ...p,
              ...(['trends', 'you'] as const).filter(
                (t) => !p.includes(t) && t !== tabNow.current,
              ),
            ]);
          });
        },
        () => {},
      );
    };
    const schedule = () => {
      timer = window.setTimeout(() => {
        if ('requestIdleCallback' in window)
          idle = window.requestIdleCallback(run, { timeout: 4000 });
        else run();
      }, 1500);
    };
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });
    return () => {
      gone = true;
      window.removeEventListener('load', schedule);
      window.clearTimeout(timer);
      if (idle && 'cancelIdleCallback' in window)
        window.cancelIdleCallback(idle);
    };
  }, []);
  // Hidden tabs stay mounted (scroll, state) but skip style, layout and paint once their exit has finished.
  const [parked, setParked] = useState<Tab[]>([]);

  const setTab = useCallback((next: Tab) => {
    prefetchTab(next);
    resetDockScroll();
    setParked((p) => (p.includes(next) ? p.filter((x) => x !== next) : p));
    setTabState((cur) => {
      prev.current = cur;
      return next;
    });
    setVisited((v) => (v.includes(next) ? v : [...v, next]));
    const p = new URLSearchParams(window.location.search);
    p.set('tab', next);
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}?${p.toString()}${window.location.hash}`,
    );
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
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${q ? '?' + q : ''}${window.location.hash}`,
    );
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
      <Safe name="Today">
        <MemoToday
          onAqi={onTodayAqi}
          onOpenTrends={openTrends}
          active={!onboarding && tab === 'today'}
        />
      </Safe>
    ) : t === 'routes' ? (
      <Safe name="Routes">
        <Suspense fallback={<RoutesFallback />}>
          <ROUTES.Slot active={!onboarding && tab === 'routes'} />
        </Suspense>
      </Safe>
    ) : t === 'trends' ? (
      <Safe name="Trends">
        <Suspense fallback={<ListFallback />}>
          <TRENDS.Slot />
        </Suspense>
      </Safe>
    ) : (
      <Safe name="You">
        <Suspense fallback={<ListFallback />}>
          <YOU.Slot />
        </Suspense>
      </Safe>
    );
  const at = TABS.indexOf(tab);
  // Home theme picker: You opens a live preview on Today; Choose saves it and raises the Undo toast.
  const picker = useThemePicker({ tab, setTab });
  const pickerCtx = useMemo(
    () => ({ aqi, start: picker.start }),
    [aqi, picker.start],
  );
  const under = framed ? 0 : UNDER;
  // A layer that reaches under Safari's toolbar re-declares the bottom offsets, so what it pins above the dock (toasts, notices, sheet
  // padding) stays where it is on screen instead of dropping by the extra reach.
  const reachUnder = {
    ['--vw-edge-bottom' as string]: framed
      ? '0px'
      : `calc(max(12px, env(safe-area-inset-bottom, 0px)) + ${under}px)`,
    ['--vw-dock-bottom' as string]: dockBottom(framed),
    ['--vw-dock-inset' as string]:
      'calc(var(--vw-dock-bottom) + var(--vw-dock-h) + 20px)',
  };

  return (
    <Safe name="Vayu">
      <MotionConfig reducedMotion="user">
        <OverlayCtx.Provider value={overlay}>
          <ThemePickerCtx.Provider value={pickerCtx}>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                // Clipped sideways only on a phone: the panes and sheets reach on below the screen, under Safari's toolbar.
                ...(framed ? { overflow: 'hidden' } : { overflowX: 'clip' }),
                isolation: 'isolate',
                ['--vy-under' as string]: `${under}px`,
                containerType: 'size',
                ['--sky-text' as string]: COLORS.ink,
                background: COLORS.ground,
                color: COLORS.ink,
                ['--vw-safe-top' as string]: framed
                  ? '0px'
                  : 'env(safe-area-inset-top, 0px)',
                ['--vw-safe-bottom' as string]: framed
                  ? '0px'
                  : 'env(safe-area-inset-bottom, 0px)',
                ['--vw-safe-left' as string]: framed
                  ? '0px'
                  : 'env(safe-area-inset-left, 0px)',
                ['--vw-safe-right' as string]: framed
                  ? '0px'
                  : 'env(safe-area-inset-right, 0px)',
                ['--vw-edge-top' as string]: framed
                  ? '0px'
                  : 'max(12px, env(safe-area-inset-top, 0px))',
                ['--vw-edge-bottom' as string]: framed
                  ? '0px'
                  : 'max(12px, env(safe-area-inset-bottom, 0px))',
                ['--vw-top' as string]: framed
                  ? '52px'
                  : 'calc(var(--vw-edge-top) + 12px)',
                ['--vw-page-x' as string]: 'clamp(16px, 5cqi, 24px)',
                ['--vw-content-max' as string]: '520px',
                ['--vw-r-sheet' as string]: 'clamp(22px, 6.6cqi, 32px)',
                ['--vw-r-card' as string]: 'clamp(18px, 5.6cqi, 24px)',
                ['--vw-r-control' as string]: 'clamp(14px, 4.5cqi, 20px)',
                ['--vw-dock-h' as string]: DOCK_H_CSS,
                ['--vw-dock-bottom' as string]: dockBottom(framed),
                ['--vw-dock-inset' as string]: `calc(var(--vw-dock-bottom) + var(--vw-dock-h) + 20px)`,
              }}
            >
              <EdgeChrome
                active={!framed}
                aqi={skyAqi}
                tab={tab}
                onboarding={onboarding}
              />
              <GlassStyles />
              {/* The ground under Safari's toolbar: the panes run on below the screen (chrome/under.ts), and between their content this shows,
                in the same bottom colour the page has above it. */}
              {under > 0 && (
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: '100%',
                    height: under,
                    background: 'var(--edge-bottom-background)',
                    pointerEvents: 'none',
                  }}
                />
              )}
              <Sky
                aqi={skyAqi}
                tab={onboarding ? 0 : at}
                follow={followToday}
              />
              {!onboarding &&
                visited.map((t) => {
                  const on = t === tab;
                  const off = TABS.indexOf(t) < at ? -SLIDE : SLIDE;
                  const from = TABS.indexOf(prev.current) < at ? SLIDE : -SLIDE;
                  return (
                    <motion.div
                      key={t}
                      data-app-content=""
                      aria-hidden={!on}
                      {...(picker.preview
                        ? { inert: '' as unknown as boolean }
                        : {})}
                      initial={
                        t === first.current
                          ? landing
                            ? { opacity: 0 }
                            : false
                          : { opacity: 0, x: from }
                      }
                      animate={
                        on
                          ? {
                              opacity: 1,
                              x: 0,
                              visibility: 'visible',
                              transition: {
                                duration: DUR.tabIn,
                                ease: EASE,
                                delay: landing && t === first.current ? 0.2 : 0,
                              },
                            }
                          : {
                              opacity: 0,
                              x: off,
                              transitionEnd: { visibility: 'hidden' },
                              transition: { duration: DUR.tabOut, ease: EASE },
                            }
                      }
                      onAnimationComplete={() => {
                        if (!on)
                          setParked((p) => (p.includes(t) ? p : [...p, t]));
                      }}
                      style={{
                        position: 'absolute',
                        ...(t === 'routes'
                          ? { inset: 0 }
                          : { top: 0, left: 0, right: 0, bottom: -under }),
                        ...(t === 'routes' ? null : reachUnder),
                        zIndex: Z.content,
                        pointerEvents: on ? 'auto' : 'none',
                        contentVisibility:
                          !on && parked.includes(t) ? 'hidden' : undefined,
                      }}
                    >
                      {render(t)}
                    </motion.div>
                  );
                })}
              {!onboarding && <TodayTopFade follow={followToday} />}
              <AnimatePresence>
                {onboarding && (
                  <Safe key="onboarding" name="Onboarding">
                    <Suspense fallback={null}>
                      <Onboarding onDone={finish} onAqi={setAqi} />
                    </Suspense>
                  </Safe>
                )}
              </AnimatePresence>
              {!onboarding && (
                <motion.div
                  initial={landing ? { opacity: 0 } : false}
                  animate={
                    picker.preview
                      ? { opacity: 0, transitionEnd: { visibility: 'hidden' } }
                      : { opacity: 1, visibility: 'visible' }
                  }
                  transition={{
                    duration: picker.preview ? 0.16 : 0.28,
                    ease: EASE,
                    delay: landing && !picker.preview ? 0.25 : 0,
                  }}
                  data-app-content=""
                  {...(picker.preview
                    ? { inert: '' as unknown as boolean }
                    : {})}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: Z.dock,
                    pointerEvents: 'none',
                  }}
                >
                  <Dock
                    tab={tab}
                    onTab={setTab}
                    onIntent={prefetchTab}
                    framed={framed}
                  />
                </motion.div>
              )}
              <LanguageSyncPill />
              <AnimatePresence>
                {!onboarding && picker.preview && (
                  <Suspense key="theme-preview" fallback={null}>
                    <PreviewBar
                      theme={picker.preview}
                      onPick={picker.pick}
                      onChoose={picker.choose}
                      onCancel={picker.cancel}
                      framed={framed}
                    />
                  </Suspense>
                )}
              </AnimatePresence>
              {!onboarding && (
                <ToastHost
                  toast={picker.toast}
                  onDismiss={picker.dismissToast}
                  framed={framed}
                />
              )}
              <div
                ref={setOverlay}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: -under,
                  zIndex: Z.tray,
                  pointerEvents: 'none',
                  ...reachUnder,
                }}
              />
            </div>
          </ThemePickerCtx.Provider>
        </OverlayCtx.Provider>
      </MotionConfig>
    </Safe>
  );
}
