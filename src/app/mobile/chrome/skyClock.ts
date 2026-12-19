/** The hour the Horizon sky paints: the place's local time on Today (fractional, so the sky moves through the day), or the hour being scrubbed on the
 * hour arc. Today writes it; the sky, the theme thumbnails and the text on the sky read it. Dev: ?hour=19.5 pins it. */
import { useSyncExternalStore } from 'react';
import { deviceTimeZone, zoneParts } from '../../lib/air/time';

const pinned = (() => {
  if (typeof window === 'undefined' || !import.meta.env.DEV) return null;
  const v = new URLSearchParams(window.location.search).get('hour');
  return v == null || Number.isNaN(Number(v)) ? null : Number(v);
})();

const deviceHour = () => {
  const d = new Date();
  return d.getHours() + d.getMinutes() / 60;
};

let hour = deviceHour();
const subs = new Set<() => void>();

export function setSkyHour(h: number) {
  // The sky changes in half-hour steps: finer moves would re-render it every minute for no visible change.
  const step = Math.floor(h * 2) / 2;
  if (step === hour) return;
  hour = step;
  subs.forEach((f) => f());
}

export function useSkyHour(): number {
  const h = useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => hour,
    () => hour,
  );
  return pinned ?? h;
}

/** Hours and minutes now at a place, as one number (14.5 = 2:30 pm). */
export function hourIn(ms: number, timeZone?: string | null): number {
  try {
    const p = zoneParts(ms, timeZone || deviceTimeZone());
    return p.hour + p.minute / 60;
  } catch {
    return deviceHour();
  }
}
