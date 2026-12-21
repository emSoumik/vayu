/** First-run flow. Welcome, language, place, sky (home theme), alerts.
 * Same skeleton as Today: the calm sky behind (the shell paints it; it takes the picked place's AQI band), content at PAGE_X, one ink pill where the dock sits.
 * Gated by ONBOARDED_KEY; ?onboard=1 replays. */
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from 'motion/react';
import { useI18n } from '../../i18n/useI18n';
import type { SavedPlace } from '../../data/profile';
import { useCopy } from '../copy';
import { ONBOARDED_KEY } from '../onboardingKey';
import { AlertsStep } from './AlertsStep';
import { ONB } from './copy';
import { useBox, useOverflows, useScrollHint, useVisibleHeight } from './hooks';
import { LanguageStep } from './LanguageStep';
import { LiveAir, type LiveReading } from './LiveAir';
import { BackButton, Cta, ProgressSegments, SkipButton } from './parts';
import { useTone } from './tone';
import { PlaceStep } from './PlaceStep';
import { ThemeStep } from './ThemeStep';
import { Welcome } from './Welcome';
import { DUR, EASE, PAGE_X, SP } from '../theme';

export { ONBOARDED_KEY };
const STEPS = 5;
/** Welcome only: the sky walks through the cleaner bands while the scale's marker follows, so 'the sky is the air' is shown before it is said. No number, never a reading. */
const DEMO = [32, 78, 128, 172, 78];
const DEMO_MS = 3200;
const SLIDE = 24;
const MASK = 'linear-gradient(to bottom, #000 calc(100% - 28px), transparent)';

/** Shared-axis slide between steps (the same 24px + fade the tabs use). `custom` is the direction, 0 under reduced motion (opacity only). */
const PAGE: Variants = {
  enter: (d: number) => ({ opacity: 0, x: d * SLIDE }),
  center: { opacity: 1, x: 0, transition: { duration: DUR.tabIn, ease: EASE } },
  exit: (d: number) => ({
    opacity: 0,
    x: -d * SLIDE,
    transition: { duration: DUR.tabOut, ease: EASE },
  }),
};

/** Dev only: ?aqi=N previews the sky bands (same override Today honours). */
function useDevAqi(): number | null {
  return useMemo(() => {
    if (!import.meta.env.DEV) return null;
    const q = new URLSearchParams(window.location.search);
    const n = Number(q.get('aqi'));
    return q.has('aqi') && Number.isFinite(n) ? n : null;
  }, []);
}

/** One step's scroll area: padded to PAGE_X, scrolls only vertically, fades at the bottom edge while there is more. */
function PageScroll({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const more = useScrollHint(ref, []);
  const scrolls = useOverflows(ref);
  return (
    <div
      ref={ref}
      className="app-scroll"
      data-scrolls={scrolls ? 'true' : 'false'}
      onScroll={(e) => {
        if (e.currentTarget.scrollLeft !== 0) e.currentTarget.scrollLeft = 0;
      }}
      style={{
        height: '100%',
        overflowX: 'hidden',
        overflowY: scrolls ? 'auto' : 'hidden',
        overscrollBehaviorX: 'none',
        overscrollBehaviorY: 'contain',
        touchAction: 'pan-y pinch-zoom',
        WebkitOverflowScrolling: 'touch',
        padding: `${SP.xl}px var(--vw-page-x, ${PAGE_X}px) ${SP.lg}px`,
        boxSizing: 'border-box',
        WebkitMaskImage: more ? MASK : undefined,
        maskImage: more ? MASK : undefined,
      }}
    >
      {children}
    </div>
  );
}

/** Non-scrolling step wrapper for steps whose inner card owns the scroll container (no nested vertical scrollers). */
function StepFrame({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        padding: `${SP.xl}px var(--vw-page-x, ${PAGE_X}px) ${SP.sm}px`,
        boxSizing: 'border-box',
      }}
    >
      {children}
    </div>
  );
}

export function Onboarding({
  onDone,
  onAqi,
}: {
  onDone: () => void;
  onAqi: (aqi: number | null) => void;
}) {
  const { s } = useI18n();
  const t = useCopy(ONB);
  const reduce = !!useReducedMotion();
  const [nav, setNav] = useState({ step: 0, dir: 1 });
  const { step, dir } = nav;
  const [picked, setPicked] = useState<SavedPlace | null>(null);
  const [live, setLive] = useState<LiveReading | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const region = useRef<HTMLDivElement>(null);
  const { h, keyboard } = useVisibleHeight(root);
  const box = useBox(region);
  const intro = useRef(true);
  const heading = useRef<HTMLHeadingElement | null>(null);
  const setHeading = useCallback((el: HTMLHeadingElement | null) => {
    if (el) heading.current = el;
  }, []);
  const dev = useDevAqi();

  const [demo, setDemo] = useState(0);
  useEffect(() => {
    if (step !== 0 || reduce) return;
    const id = window.setInterval(
      () => setDemo((d) => (d + 1) % DEMO.length),
      DEMO_MS,
    );
    return () => window.clearInterval(id);
  }, [step, reduce]);
  const placeAqi =
    dev ?? (picked && live && live.placeId === picked.id ? live.aqi : null);
  // Welcome shows the demo walk (still under reduced motion); later steps take the picked place's real band (dev ?aqi=N overrides).
  const skyAqi = step === 0 ? (reduce ? null : DEMO[demo]) : placeAqi;
  useEffect(() => onAqi(skyAqi), [skyAqi, onAqi]);
  const tone = useTone(skyAqi);

  useEffect(() => {
    intro.current = false;
  }, []);
  const seen = useRef(false);
  useEffect(() => {
    // Move focus to the new step's title so keyboard and screen-reader users start at the top.
    if (seen.current) heading.current?.focus({ preventScroll: true });
    seen.current = true;
  }, [step]);

  const go = useCallback(
    (d: 1 | -1) =>
      setNav((c) =>
        c.step + d < 0 || c.step + d >= STEPS
          ? c
          : { step: c.step + d, dir: d },
      ),
    [],
  );
  const finish = useCallback(() => {
    try {
      window.localStorage.setItem(ONBOARDED_KEY, '1');
    } catch {
      /* private mode */
    }
    onDone();
  }, [onDone]);
  const last = step === STEPS - 1;
  const next = () => (last ? finish() : go(1));

  const body = (n: number): ReactNode => {
    if (n === 0)
      return (
        <Welcome
          intro={intro.current}
          tone={tone}
          boxH={box.h}
          headingRef={setHeading}
          demoAqi={skyAqi}
        />
      );
    if (n === 1) return <LanguageStep tone={tone} headingRef={setHeading} />;
    if (n === 2)
      return (
        <PlaceStep
          tone={tone}
          headingRef={setHeading}
          compact={keyboard}
          boxH={box.h}
          picked={picked}
          live={live}
          onPicked={setPicked}
        />
      );
    if (n === 3)
      return <ThemeStep tone={tone} headingRef={setHeading} aqi={placeAqi} />;
    return <AlertsStep tone={tone} headingRef={setHeading} />;
  };

  const rise = {
    initial: intro.current ? { opacity: 0 } : false,
    animate: { opacity: 1 },
    transition: { duration: 0.5, ease: EASE, delay: 0.1 },
  } as const;
  return (
    <motion.div
      ref={root}
      className="vy-onboarding"
      data-app-content=""
      initial={false}
      exit={{ opacity: 0, transition: { duration: 0.3, ease: EASE } }}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: h ?? '100%',
        maxWidth: 'var(--vw-content-max, 520px)',
        marginInline: 'auto',
        zIndex: 50,
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        padding: `var(--vw-top) var(--vw-page-x, ${PAGE_X}px) ${keyboard ? '16px' : 'calc(var(--vw-edge-bottom, 12px) + 16px)'}`,
      }}
    >
      {picked && <LiveAir key={picked.id} place={picked} onChange={setLive} />}
      <motion.div
        {...rise}
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr auto 1fr',
          alignItems: 'center',
          height: 44,
          flexShrink: 0,
        }}
      >
        <div style={{ justifySelf: 'start' }}>
          <AnimatePresence initial={false}>
            {step > 0 && (
              <BackButton
                key="back"
                onClick={() => go(-1)}
                label={s('v4Back')}
              />
            )}
          </AnimatePresence>
        </div>
        <ProgressSegments
          step={step}
          total={STEPS}
          tone={tone}
          label={s('v3Step', { n: step + 1, total: STEPS })}
        />
        <div style={{ justifySelf: 'end' }}>
          <AnimatePresence initial={false}>
            {step > 0 && !last && (
              <SkipButton
                key="skip"
                onClick={finish}
                label={t('skip')}
                aria={t('skipAria')}
                tone={tone}
              />
            )}
          </AnimatePresence>
        </div>
      </motion.div>
      <div
        ref={region}
        style={{
          position: 'relative',
          flex: 1,
          minHeight: 0,
          overflow: 'hidden',
          margin: `0 calc(-1 * var(--vw-page-x, ${PAGE_X}px))`,
        }}
      >
        <AnimatePresence initial={false} custom={reduce ? 0 : dir}>
          <motion.div
            key={step}
            custom={reduce ? 0 : dir}
            variants={PAGE}
            initial="enter"
            animate="center"
            exit="exit"
            style={{ position: 'absolute', inset: 0 }}
          >
            {step === 1 || step === 2 ? (
              <StepFrame>{body(step)}</StepFrame>
            ) : (
              <PageScroll>{body(step)}</PageScroll>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      {!keyboard && (
        <motion.div {...rise} style={{ flexShrink: 0, paddingTop: SP.sm }}>
          <Cta
            label={
              step === 0 ? t('getStarted') : last ? s('v3OpenSky') : s('v3Next')
            }
            onClick={next}
          />
        </motion.div>
      )}
    </motion.div>
  );
}
