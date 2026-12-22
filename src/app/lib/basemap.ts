/** Basemap providers and the rules for moving between them. Pure, so the decisions are testable without a map. */
import type { MapProvider } from '../../shared/control';

export type Provider = 'carto' | 'openfreemap';
export type Theme = 'light' | 'dark';

export const STYLES: Record<Provider, Record<Theme, string>> = {
  carto: {
    light: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
    dark: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
  },
  openfreemap: {
    light: 'https://tiles.openfreemap.org/styles/positron',
    dark: 'https://tiles.openfreemap.org/styles/dark',
  },
};

export const CREDITS: Record<Provider, string> = {
  carto: '© OpenStreetMap · CARTO',
  openfreemap: '© OpenStreetMap · OpenMapTiles · OpenFreeMap',
};

/** How long a device keeps away from CARTO after a refusal, and after a network fault. */
export const REFUSAL_MS = 24 * 60 * 60_000;
export const FAULT_MS = 60 * 60_000;
/** A CARTO style that has not loaded by now counts as failed. */
export const STYLE_TIMEOUT_MS = 5_000;
export const TILE_FAILS = 3;
export const TILE_WINDOW_MS = 10_000;

const REFUSED = new Set([401, 402, 403, 429]);

export function isCartoUrl(url: string): boolean {
  try {
    const { protocol, hostname } = new URL(url);
    return (
      protocol === 'https:' &&
      (hostname === 'cartocdn.com' || hostname.endsWith('.cartocdn.com'))
    );
  } catch {
    return false;
  }
}

/** Whether `url` is one of CARTO's style files, whatever query string a key added. */
export function isCartoStyleUrl(url: string): boolean {
  if (!isCartoUrl(url)) return false;
  const { pathname } = new URL(url);
  return Object.values(STYLES.carto).some(
    (style) => new URL(style).pathname === pathname,
  );
}

/** Adds CARTO's `key` to CARTO URLs only. Any other host gets its URL back untouched. */
export function withCartoKey(url: string, key: string): string {
  if (!key || !isCartoUrl(url)) return url;
  const parsed = new URL(url);
  parsed.searchParams.set('key', key);
  return parsed.toString();
}

/** A remembered move off CARTO: when it ends and why. */
export interface Remembered {
  until: number;
  reason: 'refused' | 'fault';
}

export function rememberedFor(
  reason: Remembered['reason'],
  now: number,
): Remembered {
  return {
    until: now + (reason === 'refused' ? REFUSAL_MS : FAULT_MS),
    reason,
  };
}

export function parseRemembered(raw: unknown): Remembered | null {
  if (!raw || typeof raw !== 'object') return null;
  const { until, reason } = raw as Record<string, unknown>;
  return typeof until === 'number' &&
    Number.isFinite(until) &&
    (reason === 'refused' || reason === 'fault')
    ? { until, reason }
    : null;
}

/** Which provider a new map starts on. `fellBack` is this session's own switch; once set, CARTO is never retried. */
export function chooseProvider(input: {
  setting: MapProvider;
  remembered: Remembered | null;
  fellBack: boolean;
  now: number;
}): Provider {
  const { setting, remembered, fellBack, now } = input;
  if (setting === 'openfreemap' || fellBack) return 'openfreemap';
  // A forced CARTO ignores the memory: the owner may have just fixed the key.
  if (setting === 'auto' && remembered && remembered.until > now)
    return 'openfreemap';
  return 'carto';
}

export type Failure = 'refused' | 'fault';

/** A signal from the live map about the basemap in use. */
export type Signal =
  | { kind: 'style-timeout' }
  | { kind: 'style-failed'; status?: number }
  | { kind: 'request-failed'; url: string; status?: number; isTile: boolean };

/**
 * Decides whether CARTO has failed. Pure: `tileFailedAt` are the times of earlier failed CARTO tiles
 * (the caller keeps them), `online` is navigator.onLine. Returns the failure kind or null.
 * Offline is never a provider failure.
 */
export function judgeCarto(
  signal: Signal,
  tileFailedAt: readonly number[],
  now: number,
  online: boolean,
): Failure | null {
  if (!online) return null;
  if (signal.kind === 'style-timeout') return 'fault';
  if (signal.kind === 'style-failed')
    return signal.status !== undefined && REFUSED.has(signal.status)
      ? 'refused'
      : 'fault';
  if (!isCartoUrl(signal.url)) return null;
  if (signal.status !== undefined && REFUSED.has(signal.status))
    return 'refused';
  if (!signal.isTile) return null;
  const recent = tileFailedAt.filter((t) => now - t <= TILE_WINDOW_MS).length;
  return recent + 1 >= TILE_FAILS ? 'fault' : null;
}

/** Basemap layers that only add noise under a route (shops, house numbers, transit icons). Matches `poi` as a whole word so OpenFreeMap's `water_name_point_label` keeps its label. */
export const NOISE_LAYER =
  /(?:^|[_-])pois?(?:$|[_-])|housenumber|aeroway|transit|rail_station|building/i;
