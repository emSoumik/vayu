import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { Tab } from './dockConfig';
import { useModalOpen } from './sheetDialog';
import { useSkyHour } from './skyClock';
import { getGrainUrl } from './skyGrain';
import { resolveEdgePalette } from './skyPalette';
import { skyGate, skyLift, todayHeroH, todayScrollY } from './skyScroll';
import { useHomeTheme } from '../themes/store';

export interface EdgeChromeProps {
  active: boolean;
  aqi: number | null;
  tab: Tab;
  onboarding: boolean;
}

/**
 * Seamless browser edges (the fixed-strip technique, joshpuckett.me/seamless-mobile-safari). One palette, computed here every frame anything
 * that moves the sky changes, goes to five places at once: the top and bottom strips (fixed, outside every transformed ancestor, so Safari
 * extends their colour behind its status bar and toolbar), html (top colour: overscroll and Safari's own sampling), body (bottom colour) and
 * theme-color (top colour: Chrome's and the installed app's status bar). The strip colours are set on the strips themselves so a scroll frame
 * restyles two elements, not the document.
 */
export function EdgeChrome({ active, aqi, tab, onboarding }: EdgeChromeProps) {
  const theme = useHomeTheme();
  const hour = useSkyHour();
  const modalOpen = useModalOpen();
  const topRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const stateRef = useRef({ theme, aqi, hour, tab, onboarding, modalOpen });
  stateRef.current = { theme, aqi, hour, tab, onboarding, modalOpen };

  const applyRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (!active || typeof document === 'undefined') return;
    const root = document.documentElement;
    const body = document.body;
    const prevHtmlBg = root.style.backgroundColor;
    const prevBodyBg = body.style.backgroundColor;
    // The app scrolls inside its own panes; the document itself never moves (no rubber band, no panned page, no pull-to-refresh).
    root.classList.add('vy-locked');

    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    let createdMeta = false;
    const prevMetaContent = meta?.content ?? '';
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
      createdMeta = true;
    }

    const grain = getGrainUrl() != null;
    let stripH = 0;
    const readStrip = () => {
      const el = topRef.current;
      stripH = el?.getBoundingClientRect().height ?? 0;
    };

    let lastTop = '';
    let lastBottom = '';
    let raf = 0;

    const apply = () => {
      raf = 0;
      const { top, bottom } = resolveEdgePalette({
        ...stateRef.current,
        scrollY: todayScrollY.get(),
        heroH: todayHeroH.get(),
        viewportH: window.innerHeight || 0,
        stripH,
        lift: skyLift.get(),
        gate: skyGate.get(),
        grain,
      });
      if (top !== lastTop) {
        lastTop = top;
        topRef.current?.style.setProperty('--edge-top-background', top);
        root.style.backgroundColor = top;
        if (meta && meta.content !== top) meta.content = top;
      }
      if (bottom !== lastBottom) {
        lastBottom = bottom;
        bottomRef.current?.style.setProperty('--edge-bottom-background', bottom);
        body.style.backgroundColor = bottom;
      }
    };

    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(apply);
    };
    // Size changes (rotation, Safari's toolbar, the keyboard) can change the strip height and the sky's scale: re-read both.
    const resized = () => {
      readStrip();
      schedule();
    };
    // Back from bfcache, a history restore or another app: nothing may have fired while away.
    const restored = () => {
      readStrip();
      lastTop = '';
      lastBottom = '';
      apply();
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') restored();
    };

    applyRef.current = apply;
    readStrip();
    apply();

    const offs = [todayScrollY, todayHeroH, skyLift, skyGate].map((v) => v.on('change', schedule));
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
      applyRef.current = () => {};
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
      if (createdMeta) meta?.remove();
      else if (meta) meta.content = prevMetaContent;
    };
  }, [active]);

  useEffect(() => {
    if (active) applyRef.current();
  }, [active, theme, aqi, hour, tab, onboarding, modalOpen]);

  if (!active || typeof document === 'undefined') return null;
  return createPortal(
    <>
      <div ref={topRef} className="edge-top" aria-hidden="true" />
      <div ref={bottomRef} className="edge-bottom" aria-hidden="true" />
    </>,
    document.body,
  );
}
