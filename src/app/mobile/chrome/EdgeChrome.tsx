import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { Tab } from './dockConfig';
import { useModalOpen } from './sheetDialog';
import { useSkyHour } from './skyClock';
import { resolveEdgePalette } from './skyPalette';
import { todayHeroH, todayScrollY } from './skyScroll';
import { useHomeTheme } from '../themes/store';

export interface EdgeChromeProps {
  active: boolean;
  aqi: number | null;
  tab: Tab;
  onboarding: boolean;
}

/**
 * Keeps mobile Safari's status bar/bottom chrome strips, document backgrounds, and
 * theme-color meta tag in sync from a single palette calculation.
 */
export function EdgeChrome({ active, aqi, tab, onboarding }: EdgeChromeProps) {
  const theme = useHomeTheme();
  const hour = useSkyHour();
  const modalOpen = useModalOpen();

  const stateRef = useRef({ theme, aqi, hour, tab, onboarding, modalOpen });
  stateRef.current = { theme, aqi, hour, tab, onboarding, modalOpen };

  const applyRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (!active || typeof document === 'undefined') return;
    const root = document.documentElement;
    const body = document.body;
    const prevHtmlBg = root.style.backgroundColor;
    const prevBodyBg = body.style.backgroundColor;
    const prevTopVar = root.style.getPropertyValue('--edge-top-background');
    const prevBottomVar = root.style.getPropertyValue('--edge-bottom-background');

    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    let createdMeta = false;
    const prevMetaContent = meta?.content ?? '';
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
      createdMeta = true;
    }

    let lastTop = '';
    let lastBottom = '';
    let raf = 0;

    const apply = () => {
      raf = 0;
      const vv = window.visualViewport;
      const viewportH = vv?.height || window.innerHeight || 0;
      const { top, bottom } = resolveEdgePalette({
        ...stateRef.current,
        scrollY: todayScrollY.get(),
        heroH: todayHeroH.get(),
        viewportH,
      });
      if (top !== lastTop) {
        lastTop = top;
        root.style.setProperty('--edge-top-background', top);
        root.style.backgroundColor = top;
        if (meta && meta.content !== top) meta.content = top;
      }
      if (bottom !== lastBottom) {
        lastBottom = bottom;
        root.style.setProperty('--edge-bottom-background', bottom);
        body.style.backgroundColor = bottom;
      }
    };

    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(apply);
    };

    applyRef.current = apply;
    apply();

    const offScroll = todayScrollY.on('change', schedule);
    const offHero = todayHeroH.on('change', schedule);
    const vv = window.visualViewport;
    window.addEventListener('resize', schedule, { passive: true });
    window.addEventListener('orientationchange', schedule, { passive: true });
    window.addEventListener('pageshow', apply);
    vv?.addEventListener('resize', schedule, { passive: true });
    vv?.addEventListener('scroll', schedule, { passive: true });

    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      applyRef.current = () => {};
      offScroll();
      offHero();
      window.removeEventListener('resize', schedule);
      window.removeEventListener('orientationchange', schedule);
      window.removeEventListener('pageshow', apply);
      vv?.removeEventListener('resize', schedule);
      vv?.removeEventListener('scroll', schedule);

      root.style.backgroundColor = prevHtmlBg;
      body.style.backgroundColor = prevBodyBg;
      if (prevTopVar) root.style.setProperty('--edge-top-background', prevTopVar);
      else root.style.removeProperty('--edge-top-background');
      if (prevBottomVar) root.style.setProperty('--edge-bottom-background', prevBottomVar);
      else root.style.removeProperty('--edge-bottom-background');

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
      <div className="edge-top" aria-hidden="true" />
      <div className="edge-bottom" aria-hidden="true" />
    </>,
    document.body,
  );
}
