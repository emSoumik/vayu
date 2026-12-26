import { useEffect, useRef } from 'react';
import { animate, useReducedMotion } from 'motion/react';
import { createPortal } from 'react-dom';
import type { Tab } from './dockConfig';
import { useModalOpen } from './sheetDialog';
import { skyFadeMs, useSkyHour } from './skyClock';
import { getGrainUrl } from './skyGrain';
import { blendSrgb, resolveEdgePalette } from './skyPalette';
import { SKY_FADE_BAND_MS, SKY_FADE_EASE, SKY_FADE_THEME_MS } from './Sky';
import { skyGate, skyLift, todayHeroH, todayScrollY } from './skyScroll';
import { useHomeTheme } from '../themes/store';

const HEX = /^#[0-9a-f]{6}$/i;

export interface EdgeChromeProps {
  active: boolean;
  aqi: number | null;
  tab: Tab;
  onboarding: boolean;
}

/**
 * Seamless browser edges (the fixed-strip technique, joshpuckett.me/seamless-mobile-safari). One palette, computed here every frame anything
 * that moves the sky changes, goes to the top strip (fixed, outside every transformed ancestor, so Safari extends its colour behind the
 * status bar and re-samples it live), html and body (bottom colour), --edge-bottom-background (the ground under Safari's toolbar) and
 * theme-color (top colour: Chrome's and the installed app's status bar). There is no bottom strip on purpose: Safari's floating toolbar is
 * glass and the page shows through it (chrome/under.ts). html carries the bottom colour, not the top: Safari lays the html colour over its
 * toolbar as a tint, and the top bar already follows the strip. Checked in the iOS 27 Simulator.
 */
export function EdgeChrome({ active, aqi, tab, onboarding }: EdgeChromeProps) {
  const theme = useHomeTheme();
  const hour = useSkyHour();
  const modalOpen = useModalOpen();
  const topRef = useRef<HTMLDivElement>(null);

  const stateRef = useRef({ theme, aqi, hour, tab, onboarding, modalOpen });
  stateRef.current = { theme, aqi, hour, tab, onboarding, modalOpen };

  const applyRef = useRef<() => void>(() => {});
  const fadeRef = useRef<(ms: number) => void>(() => {});
  const reduce = !!useReducedMotion();

  useEffect(() => {
    if (!active || typeof document === 'undefined') return;
    const root = document.documentElement;
    const body = document.body;
    const prevHtmlBg = root.style.backgroundColor;
    const prevBodyBg = body.style.backgroundColor;
    // The app scrolls inside its own panes; the document itself never moves (no rubber band, no panned page, no pull-to-refresh).
    root.classList.add('vy-locked');

    let meta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]',
    );
    let createdMeta = false;
    const prevMetaContent = meta?.content ?? '';
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
      createdMeta = true;
    }

    const grain = getGrainUrl() != null;
    // Read when the window changes, never per frame: asking for either lays the whole page out again.
    let stripH = 0;
    let viewportH = 0;
    const readSizes = () => {
      stripH = topRef.current?.getBoundingClientRect().height ?? 0;
      viewportH = window.innerHeight || 0;
    };

    let lastTop = '';
    let lastBottom = '';
    let raf = 0;
    // A theme or band change crossfades the sky (Sky.tsx); the edges follow on the same curve, mixed in sRGB as the opacity crossfade
    // mixes, so Safari's bar never sits a step ahead of or behind the page. Scroll and lift keep following frame by frame through it.
    let fade = { fromTop: '', fromBottom: '', t: 1 };
    let fadeStop: (() => void) | null = null;

    const apply = () => {
      raf = 0;
      const target = resolveEdgePalette({
        ...stateRef.current,
        scrollY: todayScrollY.get(),
        heroH: todayHeroH.get(),
        viewportH,
        stripH,
        lift: skyLift.get(),
        gate: skyGate.get(),
        grain,
      });
      const top =
        fade.t < 1 && HEX.test(fade.fromTop) && HEX.test(target.top)
          ? blendSrgb(fade.fromTop, target.top, fade.t)
          : target.top;
      const bottom =
        fade.t < 1 && HEX.test(fade.fromBottom) && HEX.test(target.bottom)
          ? blendSrgb(fade.fromBottom, target.bottom, fade.t)
          : target.bottom;
      if (top !== lastTop) {
        lastTop = top;
        topRef.current?.style.setProperty('--edge-top-background', top);
        if (meta && meta.content !== top) meta.content = top;
      }
      if (bottom !== lastBottom) {
        lastBottom = bottom;
        root.style.backgroundColor = bottom;
        body.style.backgroundColor = bottom;
        // Also the ground the panes run on under Safari's toolbar (AppShell's under-strip).
        root.style.setProperty('--edge-bottom-background', bottom);
      }
    };

    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(apply);
    };
    // Rotation, Safari's toolbar and the keyboard can change both.
    const resized = () => {
      readSizes();
      schedule();
    };
    // Back from bfcache, a history restore or another app: nothing may have fired while away.
    const restored = () => {
      readSizes();
      lastTop = '';
      lastBottom = '';
      apply();
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') restored();
    };

    applyRef.current = apply;
    fadeRef.current = (ms: number) => {
      fadeStop?.();
      if (ms <= 0 || !lastTop) return apply();
      fade = { fromTop: lastTop, fromBottom: lastBottom, t: 0 };
      const c = animate(0, 1, {
        duration: ms / 1000,
        ease: SKY_FADE_EASE as unknown as [number, number, number, number],
        onUpdate: (v) => {
          fade.t = v;
          apply();
        },
        onComplete: () => {
          fade.t = 1;
          apply();
        },
      });
      fadeStop = () => {
        c.stop();
        fade.t = 1;
      };
    };
    readSizes();
    apply();

    const offs = [todayScrollY, todayHeroH, skyLift, skyGate].map((v) =>
      v.on('change', schedule),
    );
    const vv = window.visualViewport;
    window.addEventListener('resize', resized, { passive: true });
    window.addEventListener('orientationchange', resized, { passive: true });
    window.addEventListener('pageshow', restored);
    window.addEventListener('popstate', restored);
    window.addEventListener('focus', restored);
    document.addEventListener('visibilitychange', onVisible);
    vv?.addEventListener('resize', resized, { passive: true });
    vv?.addEventListener('scroll', schedule, { passive: true });

    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      fadeStop?.();
      applyRef.current = () => {};
      fadeRef.current = () => {};
      offs.forEach((off) => off());
      window.removeEventListener('resize', resized);
      window.removeEventListener('orientationchange', resized);
      window.removeEventListener('pageshow', restored);
      window.removeEventListener('popstate', restored);
      window.removeEventListener('focus', restored);
      document.removeEventListener('visibilitychange', onVisible);
      vv?.removeEventListener('resize', resized);
      vv?.removeEventListener('scroll', schedule);

      root.classList.remove('vy-locked');
      root.style.backgroundColor = prevHtmlBg;
      body.style.backgroundColor = prevBodyBg;
      root.style.removeProperty('--edge-bottom-background');
      if (createdMeta) meta?.remove();
      else if (meta) meta.content = prevMetaContent;
    };
  }, [active]);

  useEffect(() => {
    if (active) applyRef.current();
  }, [active, hour, tab, onboarding, modalOpen]);
  // The sky crossfades on these two: match its duration.
  const firstRef = useRef(true);
  useEffect(() => {
    if (!active) return;
    if (firstRef.current) {
      firstRef.current = false;
      return applyRef.current();
    }
    fadeRef.current(reduce ? 0 : SKY_FADE_THEME_MS);
  }, [active, theme, reduce]);
  const bandRef = useRef(aqi);
  useEffect(() => {
    if (!active || bandRef.current === aqi) return;
    bandRef.current = aqi;
    fadeRef.current(reduce ? 0 : skyFadeMs(SKY_FADE_BAND_MS));
  }, [active, aqi, reduce]);

  if (!active || typeof document === 'undefined') return null;
  return createPortal(
    <>
      <div ref={topRef} className="edge-top" aria-hidden="true" />
    </>,
    document.body,
  );
}
