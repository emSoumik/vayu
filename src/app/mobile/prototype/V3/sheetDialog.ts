import { useEffect, useLayoutEffect, useRef, type KeyboardEvent, type RefObject } from 'react';

export const SHEET_DISMISS_DISTANCE = 110;
export const SHEET_DISMISS_VELOCITY = 450;

let openDialogCount = 0;

function syncBackgroundInert(): void {
  if (typeof document === 'undefined') return;
  document.querySelectorAll<HTMLElement>('[data-v3-content]').forEach((el) => {
    if (openDialogCount > 0) el.setAttribute('inert', '');
    else el.removeAttribute('inert');
  });
}

export function acquireBackgroundInert(): void {
  openDialogCount += 1;
  syncBackgroundInert();
}

export function releaseBackgroundInert(): void {
  openDialogCount = Math.max(0, openDialogCount - 1);
  syncBackgroundInert();
}

export function resetDialogInertForTest(): void {
  openDialogCount = 0;
  syncBackgroundInert();
}

export function shouldDismissSheet(offsetY: number, velocityY: number, height?: number): boolean {
  const distanceThreshold = Math.min(SHEET_DISMISS_DISTANCE, (height ?? 400) * 0.35);
  return offsetY > distanceThreshold || (velocityY > SHEET_DISMISS_VELOCITY && offsetY > 12);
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
  const focusables = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter(
    (el) => !el.closest('[inert]') && el.offsetParent !== null,
  );
  if (!focusables.length) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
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

  useLayoutEffect(() => {
    if (open) opener.current = document.activeElement as HTMLElement | null;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    acquireBackgroundInert();
    return () => {
      releaseBackgroundInert();
      const back = opener.current;
      requestAnimationFrame(() => back?.isConnected && back.focus({ preventScroll: true }));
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
