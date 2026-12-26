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

const subscribe = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};

/** Something the sky's hour decides (a text colour, whether it is night). Renders again only when the answer changes, not at every step of a gliding sky. */
export function useAtSkyHour<T extends string | number | boolean>(
  read: (hour: number) => T,
): T {
  const now = () => read(pinned ?? hour);
  return useSyncExternalStore(subscribe, now, now);
}

const asIs = (h: number) => h;
export const useSkyHour = (): number => useAtSkyHour(asIs);

/** Hours and minutes now at a place, as one number (14.5 = 2:30 pm). */
export function hourIn(ms: number, timeZone?: string | null): number {
  try {
    const p = zoneParts(ms, timeZone || deviceTimeZone());
    return p.hour + p.minute / 60;
  } catch {
    return deviceHour();
  }
}

/** The air the sky paints while a line of the day is being told, instead of the number on screen. Null: the number's own. */
let look: number | null = null;
let slowUntil = 0;
const lookSubs = new Set<() => void>();
const SLOW_MS = 1500;

export function setSkyLook(aqi: number | null) {
  if (aqi === look) return;
  look = aqi;
  slowUntil = Date.now() + 200;
  lookSubs.forEach((f) => f());
}

export const useSkyLook = (): number | null =>
  useSyncExternalStore(
    (f) => {
      lookSubs.add(f);
      return () => lookSubs.delete(f);
    },
    () => look,
    () => look,
  );

/** A turn of the day is slow; any other change of level keeps its own speed. The sky and the browser's edge strips both ask here, so they move together. */
export const skyFadeMs = (usual: number) =>
  Date.now() < slowUntil ? SLOW_MS : usual;

/** Moves the hour there gradually, for a sky lit by the hour. Returns a stop. */
export function glideSkyHour(to: number): () => void {
  const from = hour;
  const t0 = performance.now();
  let id = 0;
  const tick = (t: number) => {
    const k = Math.min(1, Math.max(0, (t - t0) / SLOW_MS));
    setSkyHour(from + (to - from) * k * k * (3 - 2 * k));
    if (k < 1) id = requestAnimationFrame(tick);
  };
  id = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(id);
}
