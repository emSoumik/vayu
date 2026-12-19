import type { WatchHandoff } from './handoff';

export const WATCH_SEEN_KEY = 'vayu.watchSeen';
export const WATCH_ACK_KEY = 'vayu.watchAck';
export const WATCH_TEST_ALERT_KEY = 'vayu.watchTestAlert';
export const WATCH_LINK_EVENT = 'vayu:watch-link';

export interface WatchAck {
  routeId: string;
  at: string;
}
export interface WatchTestAlert {
  aqi: number;
  at: string;
}

export interface WatchLinkState {
  status: 'connected' | 'recent' | 'idle' | 'never';
  seenAt: string | null;
  lastSentAt: string | null;
  delivered: boolean;
}

/** Pure: how healthy the phone-to-watch link looks right now. */
export function watchLinkState(
  now: Date,
  seenAt: string | null,
  handoff: WatchHandoff | null,
  ack: WatchAck | null,
): WatchLinkState {
  const seen = seenAt ? Date.parse(seenAt) : NaN;
  let status: WatchLinkState['status'] = 'never';
  if (Number.isFinite(seen)) {
    const age = now.getTime() - seen;
    status = age < 30_000 ? 'connected' : age < 600_000 ? 'recent' : 'idle';
  }
  return {
    status,
    seenAt: Number.isFinite(seen) ? (seenAt as string) : null,
    lastSentAt: handoff?.sentAt ?? null,
    delivered: !!handoff && !!ack && ack.routeId === handoff.routeId,
  };
}

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* storage unavailable: link just shows as never seen */
  }
}
function notify() {
  window.dispatchEvent(new Event(WATCH_LINK_EVENT));
}

export function readWatchSeen(): string | null {
  return read(WATCH_SEEN_KEY);
}
export function writeWatchSeen(now = new Date()) {
  write(WATCH_SEEN_KEY, now.toISOString());
  notify();
}
export function readWatchAck(): WatchAck | null {
  const raw = read(WATCH_ACK_KEY);
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<WatchAck> | null;
    return v && typeof v.routeId === 'string' && typeof v.at === 'string'
      ? { routeId: v.routeId, at: v.at }
      : null;
  } catch {
    return null;
  }
}
export function writeWatchAck(routeId: string, now = new Date()) {
  write(WATCH_ACK_KEY, JSON.stringify({ routeId, at: now.toISOString() }));
  notify();
}

/** Phone side: asks an open watch preview to fire a test alert at this AQI. */
export function sendTestAlert(aqi: number, now = new Date()) {
  write(
    WATCH_TEST_ALERT_KEY,
    JSON.stringify({ aqi: Math.round(aqi), at: now.toISOString() }),
  );
  notify();
}

/** Watch side: returns a pending test alert once, then clears it. */
export function consumeTestAlert(): WatchTestAlert | null {
  const raw = read(WATCH_TEST_ALERT_KEY);
  if (!raw) return null;
  try {
    window.localStorage.removeItem(WATCH_TEST_ALERT_KEY);
    const v = JSON.parse(raw) as Partial<WatchTestAlert> | null;
    return v && Number.isFinite(v.aqi) && typeof v.at === 'string'
      ? { aqi: v.aqi as number, at: v.at }
      : null;
  } catch {
    return null;
  }
}
