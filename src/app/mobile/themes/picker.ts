/** The home theme picker flow, owned by the shell:
 *  You > Home theme > a card  ->  start(): Today opens under the shell with that theme previewed (nothing is saved yet).
 *  Inside the preview the bar can switch themes (pick), Cancel goes back to You with the saved theme untouched, Choose saves it, lands on Today and raises a toast with Undo.
 * The preview is a module store (see store.ts), so the sky and every text colour on it follow without a provider. */
import { createContext, useCallback, useEffect, useRef, useState } from 'react';
import { useI18n } from '../../i18n/useI18n';
import { usePrefs } from '../../hooks/usePrefs';
import { useCopy } from '../copy';
import type { Tab } from '../chrome/dockConfig';
import { resetTodayScroll } from '../chrome/skyScroll';
import type { ToastSpec } from '../chrome/Toast';
import { THEME_COPY, THEME_KEYS } from './copy';
import {
  getThemePreview,
  setThemePreview,
  useThemePreview,
  type HomeTheme,
} from './store';

/** What the You tab needs from the shell: today's AQI (so the thumbnails show the air you have now) and the way into the preview. */
export interface ThemePicker {
  aqi: number | null;
  start: (theme: HomeTheme) => void;
}
export const ThemePickerCtx = createContext<ThemePicker>({
  aqi: null,
  start: () => undefined,
});

interface Session {
  from: Tab;
  /** The saved theme when the picker opened. Undo and Cancel go back to this, not to the last theme previewed. */
  saved: HomeTheme;
  opener: HTMLElement | null;
}

/** Focus an element that may not be focusable yet: a tab that was hidden stays `visibility: hidden` until the next frame or two, and focus() on it fails silently. Retries for about 200 ms. */
function focusWhenReady(
  find: () => HTMLElement | null | undefined,
): () => void {
  let raf = 0;
  let cancelled = false;
  const attempt = (left: number) => {
    if (cancelled) return;
    const el = find();
    el?.focus({ preventScroll: true });
    if (el && document.activeElement !== el && left > 0) {
      raf = requestAnimationFrame(() => attempt(left - 1));
    }
  };
  raf = requestAnimationFrame(() => attempt(12));
  return () => {
    cancelled = true;
    cancelAnimationFrame(raf);
  };
}

export function useThemePicker({
  tab,
  setTab,
}: {
  tab: Tab;
  setTab: (t: Tab) => void;
}) {
  const { prefs, update } = usePrefs();
  const { s } = useI18n();
  const t = useCopy(THEME_COPY);
  const preview = useThemePreview();
  const saved = useRef(prefs.homeTheme);
  saved.current = prefs.homeTheme;
  const session = useRef<Session | null>(null);
  const cancelFocusRef = useRef<(() => void) | null>(null);
  const seq = useRef(0);
  const [toast, setToast] = useState<ToastSpec | null>(null);

  // The preview is module state: never leave it behind when the shell goes away.
  useEffect(
    () => () => {
      cancelFocusRef.current?.();
      cancelFocusRef.current = null;
      session.current = null;
      setThemePreview(null);
    },
    [],
  );

  const start = useCallback(
    (theme: HomeTheme) => {
      const active = document.activeElement;
      session.current = {
        from: tab,
        saved: saved.current,
        opener: active instanceof HTMLElement ? active : null,
      };
      setToast(null);
      resetTodayScroll();
      setThemePreview(theme);
      setTab('today');
    },
    [tab, setTab],
  );

  const pick = useCallback((theme: HomeTheme) => setThemePreview(theme), []);

  const choose = useCallback(() => {
    const picked = getThemePreview();
    if (!picked) return;
    const before = session.current?.saved ?? saved.current;
    // Save first, then end the preview: the other way round there is one render with the old theme, and the sky would fade back to it.
    update({ homeTheme: picked });
    setThemePreview(null);
    session.current = null;
    setToast({
      id: ++seq.current,
      message: t('selected', { name: t(THEME_KEYS[picked].name) }),
      actionLabel: s('v4Undo'),
      onAction: () => update({ homeTheme: before }),
    });
    // The bar the focus was on is gone: land on the current tab in the dock.
    cancelFocusRef.current?.();
    cancelFocusRef.current = focusWhenReady(() =>
      document.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]'),
    );
  }, [update, t, s]);

  const cancel = useCallback(() => {
    const current = session.current;
    session.current = null;
    setThemePreview(null);
    setTab(current?.from ?? 'you');
    cancelFocusRef.current?.();
    cancelFocusRef.current = focusWhenReady(() => current?.opener);
  }, [setTab]);

  const dismissToast = useCallback(
    (id: number) => setToast((cur) => (cur?.id === id ? null : cur)),
    [],
  );

  return { preview, start, pick, choose, cancel, toast, dismissToast };
}
