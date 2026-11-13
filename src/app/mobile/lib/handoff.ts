import type { RouteOption } from '../../lib/routes';
import { readStorage, writeStorage } from '../../lib/storage';

export const WATCH_HANDOFF_KEY = 'vayu.watchHandoff';
export const WATCH_HANDOFF_EVENT = 'vayu:watch-handoff';

export interface WatchHandoffPlace {
  name: string;
  latitude: number;
  longitude: number;
}

/** A route chosen on the phone for the watch companion. Read it with readWatchHandoff(). */
export interface WatchHandoff {
  routeId: string;
  name: string;
  durationMinutes: number;
  distanceKm: number;
  /** Mean PM2.5 in µg/m³ along the route; null when the route is unrated. */
  pm25: number | null;
  sourceMix: RouteOption['pollution']['sourceMix'];
  confidence: RouteOption['pollution']['confidence'];
  origin: WatchHandoffPlace;
  destination: WatchHandoffPlace;
  /** ISO timestamp. */
  sentAt: string;
}

export function buildWatchHandoff(
  route: RouteOption,
  origin: WatchHandoffPlace,
  destination: WatchHandoffPlace,
  now = new Date(),
): WatchHandoff {
  return {
    routeId: route.id,
    name: route.name,
    durationMinutes: Math.max(1, Math.round(route.durationMinutes)),
    distanceKm: Math.round(route.distanceKm * 10) / 10,
    pm25: route.pollution.pm25,
    sourceMix: route.pollution.sourceMix,
    confidence: route.pollution.confidence,
    origin,
    destination,
    sentAt: now.toISOString(),
  };
}

function isPlace(value: unknown): value is WatchHandoffPlace {
  const p = value as WatchHandoffPlace | null;
  return (
    !!p &&
    typeof p.name === 'string' &&
    Number.isFinite(p.latitude) &&
    Number.isFinite(p.longitude)
  );
}

const MIXES = ['observed', 'modelled', 'mixed', 'unrated'];
const CONFIDENCES = ['high', 'medium', 'low', 'unrated'];

export function parseWatchHandoff(raw: string): WatchHandoff | null {
  const v = JSON.parse(raw) as Partial<WatchHandoff> | null;
  if (!v || typeof v !== 'object') return null;
  const ok =
    typeof v.routeId === 'string' &&
    typeof v.name === 'string' &&
    Number.isFinite(v.durationMinutes) &&
    Number.isFinite(v.distanceKm) &&
    (v.pm25 === null || Number.isFinite(v.pm25)) &&
    MIXES.includes(String(v.sourceMix)) &&
    isPlace(v.origin) &&
    isPlace(v.destination) &&
    typeof v.sentAt === 'string' &&
    !Number.isNaN(Date.parse(v.sentAt));
  if (!ok) return null;
  return {
    ...(v as WatchHandoff),
    confidence: CONFIDENCES.includes(String(v.confidence))
      ? (v.confidence as WatchHandoff['confidence'])
      : 'unrated',
  };
}

/** The route last sent from the phone, or null when none was sent or the stored value is unusable. */
export function readWatchHandoff(): WatchHandoff | null {
  return readStorage<WatchHandoff | null>(
    WATCH_HANDOFF_KEY,
    null,
    parseWatchHandoff,
  );
}

/** Stores the handoff and notifies listeners in this tab. Returns false when storage is unavailable. */
export function sendWatchHandoff(handoff: WatchHandoff): boolean {
  const stored = writeStorage(WATCH_HANDOFF_KEY, handoff);
  if (typeof window !== 'undefined')
    window.dispatchEvent(
      new CustomEvent<WatchHandoff>(WATCH_HANDOFF_EVENT, { detail: handoff }),
    );
  return stored;
}
