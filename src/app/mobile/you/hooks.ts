/** Small helpers shared by the You-tab groups (kept out of component files so fast refresh stays happy). */
import {
  useContext,
  useLayoutEffect,
  useState,
  type KeyboardEvent,
} from 'react';
import { OverlayCtx } from '../chrome/overlayContext';

/** Height of the shell's overlay root (= the phone), so sheets size themselves to the frame and not to the browser window. */
export function useOverlayHeight(): number {
  const root = useContext(OverlayCtx);
  const [h, setH] = useState(780);
  useLayoutEffect(() => {
    if (!root) return;
    const apply = () => setH(root.clientHeight || 780);
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(root);
    return () => ro.disconnect();
  }, [root]);
  return h;
}

/** Radio-group arrow keys: Up/Left = previous, Down/Right = next, wrapping. Calls go(nextIndex). */
export function rovingKeys(
  e: KeyboardEvent<HTMLElement>,
  i: number,
  n: number,
  go: (next: number) => void,
) {
  const d =
    e.key === 'ArrowDown' || e.key === 'ArrowRight'
      ? 1
      : e.key === 'ArrowUp' || e.key === 'ArrowLeft'
        ? -1
        : 0;
  if (!d || n < 2) return;
  e.preventDefault();
  go((i + d + n) % n);
}

/** Lower-cases and strips Latin diacritics (not Indic marks), for forgiving language search. */
export const fold = (v: string) =>
  v
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase();

/** Greeting key for a local hour: morning until noon, afternoon until 5pm, evening after. */
export function greetingKey(
  hour: number,
): 'greetMorning' | 'greetAfternoon' | 'greetEvening' {
  if (hour >= 5 && hour < 12) return 'greetMorning';
  if (hour >= 12 && hour < 17) return 'greetAfternoon';
  return 'greetEvening';
}

/** At this many languages or fewer the language row is a segmented control; above it, the searchable list. */
export const SEGMENT_MAX = 4;
