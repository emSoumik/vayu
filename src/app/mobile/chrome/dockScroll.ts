import { useEffect, useState, useSyncExternalStore } from 'react';

const TOP_RESET_Y = 64;
const CONDENSE_AFTER_DOWN = 96;
const EXPAND_AFTER_UP = 48;
const SCROLL_DEADZONE = 4;

let condensed = false;
let lastScrollY = 0;
let downDistance = 0;
let upDistance = 0;
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((notify) => notify());
}

function setCondensed(next: boolean): void {
  if (condensed === next) return;
  condensed = next;
  emit();
}

export function reportTabScroll(rawScrollTop: number): void {
  const scrollY = Math.max(0, rawScrollTop);
  const delta = scrollY - lastScrollY;
  lastScrollY = scrollY;

  if (scrollY < TOP_RESET_Y) {
    downDistance = 0;
    upDistance = 0;
    setCondensed(false);
    return;
  }
  if (Math.abs(delta) < SCROLL_DEADZONE) return;

  if (delta > 0) {
    downDistance += delta;
    upDistance = 0;
    if (downDistance >= CONDENSE_AFTER_DOWN) {
      setCondensed(true);
      downDistance = 0;
    }
  } else {
    upDistance += Math.abs(delta);
    downDistance = 0;
    if (upDistance >= EXPAND_AFTER_UP) {
      setCondensed(false);
      upDistance = 0;
    }
  }
}

export function resetDockScroll(): void {
  lastScrollY = 0;
  downDistance = 0;
  upDistance = 0;
  setCondensed(false);
}

function subscribe(notify: () => void): () => void {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

export function useDockCondensed(enabled: boolean): boolean {
  const raw = useSyncExternalStore(
    subscribe,
    () => condensed,
    () => false,
  );
  return enabled && raw;
}

const TEXT_ENTRY_SELECTOR =
  "input:not([type='checkbox']):not([type='radio']):not([type='range']):not([type='button']):not([type='submit']):not([type='reset']), textarea, select, [contenteditable='true']";

function isTextEntryTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && target.matches(TEXT_ENTRY_SELECTOR);
}

export function useVirtualKeyboardOpen(enabled: boolean): boolean {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') {
      setOpen(false);
      return;
    }
    const vv = window.visualViewport;
    let blurTimer: number | undefined;
    let current = false;

    const commit = (next: boolean) => {
      if (next === current) return;
      current = next;
      setOpen(next);
    };

    const syncViewport = () => {
      if (!vv) {
        commit(false);
        return;
      }
      commit((vv.scale ?? 1) <= 1.05 && vv.height < window.innerHeight - 120);
    };

    const onFocusIn = (e: FocusEvent) => {
      if (isTextEntryTarget(e.target)) commit(true);
    };

    const onFocusOut = () => {
      if (blurTimer !== undefined) window.clearTimeout(blurTimer);
      blurTimer = window.setTimeout(() => {
        if (isTextEntryTarget(document.activeElement)) return;
        syncViewport();
      }, 0);
    };

    syncViewport();
    vv?.addEventListener('resize', syncViewport);
    vv?.addEventListener('scroll', syncViewport);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);

    return () => {
      vv?.removeEventListener('resize', syncViewport);
      vv?.removeEventListener('scroll', syncViewport);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      if (blurTimer !== undefined) window.clearTimeout(blurTimer);
    };
  }, [enabled]);

  return enabled && open;
}
