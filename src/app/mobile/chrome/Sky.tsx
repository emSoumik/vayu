/** The sky behind the home screen. The data is the painting: every look takes the AQI band hue (green safe, yellow warning, orange, red danger, purple, maroon).
 * Three looks, picked in You > Home theme (names and descriptions in themes/copy.ts):
 *  calm: one soft wash of the band colour that eases into the paper.
 *  bloom: an aura of light in three hues opens behind the number (see BLOOM).
 *  horizon: one sky lit by the local hour and coloured by the air (see HORIZON, LIGHT).
 * Bands and themes crossfade (opacity only); the whole sky slides up per tab and rides up with Today's scroll. */
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { animate, motion, useReducedMotion, useTransform } from 'motion/react';
import { EASE_DRAWER, COLORS, bandIndex, rgbaHex } from '../theme';
import { skyLift, useSkyFollow } from './skyScroll';
import { getGrainUrl } from './skyGrain';
import { HOME_THEMES, useHomeTheme, useThemePreview, type HomeTheme } from '../themes/store';
import { useSkyHour } from './skyClock';
import {
  AURA_H,
  GRAIN_OPACITY,
  GROUND,
  LIFT,
  bloomAuraBg,
  bloomFieldBaseBg,
  bloomHaloBg,
  calmAccentBg,
  calmBgBase,
  down,
  horizonBg,
  skyDark,
} from './skyPalette';

// Keep radial accents below the fixed top strip so Mobile Safari samples one solid color.
const TOP_EDGE_MASK =
  'linear-gradient(to bottom, transparent 0, transparent var(--vw-edge-top, 12px), #000 calc(var(--vw-edge-top, 12px) + 56px))';

/** The breathing runs on one shared clock: a new aura layer joins the cycle where the one it crossfades over already is (a negative delay), so the
 * two never sit in different poses mid-fade and nothing restarts or jumps when the band, place or theme changes. */
const BREATH_MS = 14_000;
const bloomPhase = () => `-${Math.round(performance.now() % BREATH_MS)}ms`;

const FILL_ABS = { position: 'absolute', inset: 0 } as const;
const MASK_EDGE = { WebkitMaskImage: TOP_EDGE_MASK, maskImage: TOP_EDGE_MASK } as const;

function LiveHorizonBackdrop({ band }: { band: number }) {
  const now = useSkyHour();
  return <div style={{ ...FILL_ABS, background: horizonBg(band, now) }} />;
}

/** One backdrop for one band (-1: no reading yet). The full-screen Sky keeps warmed looks mounted; thumbnails draw the same code smaller (`still` keeps Bloom from breathing). */
export const SkyBackdrop = memo(function SkyBackdrop({ theme, band, still = false, hour, active = true }: { theme: HomeTheme; band: number; still?: boolean; hour?: number; active?: boolean }) {
  // Fixed at mount: recomputing it on a re-render would shift the running breath.
  const [phase] = useState(bloomPhase);
  if (theme === 'horizon') {
    return hour == null
      ? <LiveHorizonBackdrop band={band} />
      : <div style={{ ...FILL_ABS, background: horizonBg(band, hour) }} />;
  }
  if (theme === 'bloom') {
    const play = { animationPlayState: still || !active ? 'paused' : 'var(--sky-play, running)' } as const;
    return (
      <>
        <div style={{ ...FILL_ABS, background: bloomFieldBaseBg(band) }} />
        <div data-bloom-glow="" style={{ ...FILL_ABS, ...MASK_EDGE, background: bloomHaloBg(band) }} />
        <div data-bloom-glow="" className={still ? undefined : 'sky-bloom'} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: AURA_H + '%', ...MASK_EDGE, ...play, animationDelay: still ? undefined : phase, background: bloomAuraBg(band) }} />
      </>
    );
  }
  return (
    <>
      <div style={{ ...FILL_ABS, background: calmBgBase(band) }} />
      <div style={{ ...FILL_ABS, ...MASK_EDGE, background: calmAccentBg(band) }} />
    </>
  );
});

const INITIAL_Z: Record<HomeTheme, number> = { calm: 1, bloom: 1, horizon: 1 };

function HorizonFade({ band, tab }: { band: number; tab: number }) {
  const hour = useSkyHour();
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 1000,
        opacity: tab === 0 ? 0 : 1,
        transition: 'opacity 400ms cubic-bezier(0.23,1,0.32,1)',
        background: skyDark(hour, band) ? down(COLORS.ground, 20, 34, 0, 1) : down(COLORS.ground, 36, 58, 0, 1),
      }}
    />
  );
}

/** follow: Today is showing, so its scroll drives the sky (see skyScroll.ts). */
export function Sky({ aqi, tab = 0, follow = false }: { aqi: number | null; tab?: number; follow?: boolean }) {
  const theme = useHomeTheme();
  const previewing = useThemePreview() !== null;
  const reduce = useReducedMotion();
  const { y: scrollY } = useSkyFollow(follow);
  // The per-tab lift runs on a shared value so the edge strips can follow the sky frame by frame instead of jumping ahead of it.
  const liftFirst = useRef(true);
  useEffect(() => {
    const target = LIFT[tab] * GROUND;
    if (liftFirst.current || reduce) {
      liftFirst.current = false;
      skyLift.jump(target);
      return;
    }
    const c = animate(skyLift, target, { duration: 0.4, ease: EASE_DRAWER });
    return () => c.stop();
  }, [tab, reduce]);
  const liftY = useTransform(skyLift, (v) => `${-v}%`);
  const band = aqi == null ? -1 : bandIndex(aqi);
  // A reading that is there at launch (the cached one) paints the sky at once; only later changes crossfade.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setSettled(true), 800);
    return () => window.clearTimeout(id);
  }, []);

  const [skyState, setSkyState] = useState<{
    theme: HomeTheme;
    prevTheme: HomeTheme | null;
    warmed: HomeTheme[];
    zCounter: number;
    zOrder: Record<HomeTheme, number>;
  }>(() => ({
    theme,
    prevTheme: null,
    warmed: previewing ? [...HOME_THEMES] : [theme],
    zCounter: 2,
    zOrder: { ...INITIAL_Z, [theme]: 2 },
  }));

  let activeState = skyState;
  const needWarmAll = previewing && skyState.warmed.length < HOME_THEMES.length;
  const themeChanged = skyState.theme !== theme;
  if (themeChanged || needWarmAll) {
    const nextZ = themeChanged ? skyState.zCounter + 1 : skyState.zCounter;
    const nextWarmed = needWarmAll
      ? [...HOME_THEMES]
      : skyState.warmed.includes(theme)
        ? skyState.warmed
        : [...skyState.warmed, theme];
    activeState = {
      theme,
      prevTheme: themeChanged ? skyState.theme : skyState.prevTheme,
      warmed: nextWarmed,
      zCounter: nextZ,
      zOrder: themeChanged ? { ...skyState.zOrder, [theme]: nextZ } : skyState.zOrder,
    };
    setSkyState(activeState);
  }

  const { warmed, prevTheme, zOrder } = activeState;

  const grainUrl = useMemo(getGrainUrl, []);
  const fadeMs = !settled || reduce ? 0 : themeChanged || previewing ? 140 : 450;

  return (
    // --sky-play: the slow drifts stop while another tab covers or lifts the sky.
    <div aria-hidden="true" data-sky-lifted={tab === 0 ? undefined : ''} style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: COLORS.ground, pointerEvents: 'none', ['--sky-play' as string]: tab === 0 ? 'running' : 'paused' }}>
      <motion.div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '100%', y: liftY }}>
        {/* Today's scroll lifts the sky with the page. Own GPU-isolated wrapper so it never fights the per-tab lift or causes mobile repaint jitter. */}
        <motion.div style={{ position: 'absolute', inset: 0, y: scrollY, willChange: 'transform', backfaceVisibility: 'hidden', contain: 'paint' }}>
          {/* Keep every warmed look mounted and swap strictly by monotonic z-index + composited opacity: switching back to Bloom never unmounts its GPU layer or traps it behind an exiting sibling. */}
          {warmed.map((t) => {
            const isActive = t === theme;
            const keepVisible = isActive || previewing || t === prevTheme;
            return (
              <div
                key={t}
                data-sky-theme={t}
                data-sky-active={isActive ? 'true' : 'false'}
                style={{
                  position: 'absolute',
                  inset: 0,
                  zIndex: zOrder[t],
                  opacity: isActive ? 1 : 0,
                  visibility: keepVisible ? 'visible' : 'hidden',
                  transition: `opacity ${fadeMs}ms cubic-bezier(0.23,1,0.32,1)`,
                  willChange: previewing ? 'opacity' : undefined,
                  contain: 'paint',
                }}
              >
                <SkyBackdrop theme={t} band={band} active={isActive} />
              </div>
            );
          })}
          {/* Horizon on Trends and You: the glow would sit behind the chart, so the lower sky settles into the page there. */}
          {theme === 'horizon' && <HorizonFade band={band} tab={tab} />}
          {theme === 'calm' && <div className="sky-wisp-a" style={{ animationPlayState: 'var(--sky-play, running)', position: 'absolute', left: '-20%', top: '30%', width: '80%', height: 64, zIndex: 1001, background: 'radial-gradient(50% 50% at 50% 50%, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.04) 55%, transparent 100%)' }} />}
          {grainUrl && (
            <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: GROUND + '%', zIndex: 1002, opacity: GRAIN_OPACITY, backgroundImage: `url("${grainUrl}")`, backgroundSize: '64px 64px', WebkitMaskImage: 'linear-gradient(180deg, #000 55%, transparent)', maskImage: 'linear-gradient(180deg, #000 55%, transparent)' }} />
          )}
        </motion.div>
      </motion.div>
    </div>
  );
}

/** Paper fade under the status bar once Today's hero has scrolled off, so content dissolves instead of colliding with the clock. Solid under the top edge strip and fading out below it, so the strip never cuts through half-faded content. Sits above the tab content, below the dock. */
export function TodayTopFade({ follow }: { follow: boolean }) {
  const { edge } = useSkyFollow(follow);
  return (
    <motion.div
      aria-hidden="true"
      style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 'calc(var(--vw-top) + 20px)', zIndex: 3, pointerEvents: 'none', opacity: edge, background: `linear-gradient(to bottom, ${COLORS.ground} 0, ${COLORS.ground} var(--vw-edge-top, 12px), ${rgbaHex(COLORS.ground, 0)} 100%)` }}
    />
  );
}
