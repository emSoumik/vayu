import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type RefObject,
} from 'react';
import { readUnder } from './under';

export const SHEET_DISMISS_DISTANCE = 110;
export const SHEET_DISMISS_VELOCITY = 450;

let openDialogCount = 0;
const modalListeners = new Set<() => void>();

function notifyModalListeners(): void {
  modalListeners.forEach((notify) => notify());
}

function subscribeModal(notify: () => void): () => void {
  modalListeners.add(notify);
  return () => {
    modalListeners.delete(notify);
  };
}

export function useModalOpen(): boolean {
  return useSyncExternalStore(
    subscribeModal,
    () => openDialogCount > 0,
    () => false,
  );
}

function syncBackgroundInert(): void {
  if (typeof document === 'undefined') return;
  document.querySelectorAll<HTMLElement>('[data-app-content]').forEach((el) => {
    if (openDialogCount > 0) {
      if (!el.hasAttribute('inert')) {
        el.setAttribute('data-sheet-inert', '');
        el.setAttribute('inert', '');
      }
    } else if (el.hasAttribute('data-sheet-inert')) {
      el.removeAttribute('data-sheet-inert');
      el.removeAttribute('inert');
    }
  });
}

export function acquireBackgroundInert(): void {
  openDialogCount += 1;
  syncBackgroundInert();
  notifyModalListeners();
}

export function releaseBackgroundInert(): void {
  openDialogCount = Math.max(0, openDialogCount - 1);
  syncBackgroundInert();
  notifyModalListeners();
}

export function resetDialogInertForTest(): void {
  openDialogCount = 0;
  syncBackgroundInert();
  notifyModalListeners();
}

export function shouldDismissSheet(
  offsetY: number,
  velocityY: number,
  height?: number,
): boolean {
  const distanceThreshold = Math.min(
    SHEET_DISMISS_DISTANCE,
    (height ?? 400) * 0.35,
  );
  return (
    offsetY > distanceThreshold ||
    (velocityY > SHEET_DISMISS_VELOCITY && offsetY > 12)
  );
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

export function handleSheetKeyDown(
  e: KeyboardEvent,
  panel: HTMLElement | null,
  onClose: () => void,
): void {
  if (e.key === 'Escape') {
    e.stopPropagation();
    onClose();
    return;
  }
  if (e.key !== 'Tab' || !panel) return;
  const focusables = [
    ...panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  ].filter((el) => !el.closest('[inert]') && el.offsetParent !== null);
  if (!focusables.length) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (
    e.shiftKey &&
    (document.activeElement === first || document.activeElement === panel)
  ) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

export function useSheetModal(
  open: boolean,
  panel: RefObject<HTMLDivElement | null>,
  options: { covered?: boolean; autoFocusPanel?: boolean } = {},
): void {
  const { covered = false, autoFocusPanel = false } = options;
  const opener = useRef<HTMLElement | null>(null);
  const focusRaf = useRef<number>(0);

  useLayoutEffect(() => {
    if (open) opener.current = document.activeElement as HTMLElement | null;
  }, [open]);

  useEffect(
    () => () => {
      if (focusRaf.current) {
        cancelAnimationFrame(focusRaf.current);
        focusRaf.current = 0;
      }
    },
    [],
  );

  useEffect(() => {
    if (!open) return;
    acquireBackgroundInert();
    return () => {
      releaseBackgroundInert();
      const back = opener.current;
      opener.current = null;
      if (focusRaf.current) cancelAnimationFrame(focusRaf.current);
      focusRaf.current = requestAnimationFrame(() => {
        focusRaf.current = 0;
        if (back?.isConnected) back.focus({ preventScroll: true });
      });
    };
  }, [open]);

  useEffect(() => {
    const el = panel.current;
    if (!open || !el) return;
    if (covered) {
      el.setAttribute('inert', '');
      return;
    }
    el.removeAttribute('inert');
    if (autoFocusPanel) el.focus({ preventScroll: true });
  }, [open, covered, autoFocusPanel, panel]);
}

/** Pixels the soft keyboard covers at the bottom of a sheet container; ignores pinch-zoom. */
export function useCoveredBottom(
  open: boolean,
  panel: { current: HTMLElement | null },
): number {
  const [covered, setCovered] = useState(0);
  useEffect(() => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!open || !vv) {
      setCovered(0);
      return;
    }
    const measure = () => {
      if ((vv.scale ?? 1) > 1.05) return;
      const box = panel.current?.parentElement;
      if (!box) return;
      // The layer reaches under Safari's toolbar on purpose (chrome/under.ts); only what covers more than that (the keyboard) counts.
      setCovered(
        Math.max(
          0,
          Math.round(
            box.getBoundingClientRect().bottom -
              readUnder(box) -
              (vv.offsetTop + vv.height),
          ),
        ),
      );
    };
    measure();
    vv.addEventListener('resize', measure);
    vv.addEventListener('scroll', measure);
    window.addEventListener('resize', measure);
    return () => {
      vv.removeEventListener('resize', measure);
      vv.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, [open, panel]);
  return covered;
}
