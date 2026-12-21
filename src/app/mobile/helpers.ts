/** Helpers: i18n-keyed AQI bands, locale formatting, spectrum colour. Self-contained: it imports nothing from the original mobile screens. */
import { SYS, aqiTone, type Hue } from './pigments';
import type { Lang, StringKey } from '../i18n/useI18n';
import { localeFor } from '../i18n/catalog';
import type { ProvenanceKind } from './lib/summary';
import type { SavedPlace } from '../data/profile';
import {
  gpsSubtitle,
  isCoordinateText,
  isGpsPlace,
  isMyLocationName,
} from '../lib/geo/gpsPlace';

export const LOCALE: Record<string, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  kn: 'kn-IN',
};
export { localeFor };

const BAND_KEYS = {
  green: { label: 'aqiGood', advice: 'adviceGood' },
  yellow: { label: 'aqiModerate', advice: 'adviceModerate' },
  orange: { label: 'aqiSensitive', advice: 'adviceSensitive' },
  red: { label: 'aqiUnhealthy', advice: 'adviceUnhealthy' },
  purple: { label: 'aqiVeryUnhealthy', advice: 'adviceVeryUnhealthy' },
  maroon: { label: 'aqiHazardous', advice: 'adviceHazardous' },
} as Record<Hue, { label: StringKey; advice: StringKey }>;

export function bandOf(aqi: number): {
  hue: Hue;
  label: StringKey;
  advice: StringKey;
} {
  const hue = aqiTone(aqi).hue;
  return { hue, ...BAND_KEYS[hue] };
}

export const PROV_KEY: Record<ProvenanceKind, StringKey> = {
  modelled: 'provModelled',
  cached: 'provCached',
  offline: 'provOffline',
  demo: 'provDemo',
};

const DEFAULT_NAMES: Record<string, StringKey> = {
  Home: 'kindHome',
  Work: 'kindWork',
  College: 'kindCollege',
};
/** Default place names are English data; show them in the UI language when the name is still the default. */
export function placeLabel(name: string, s: (k: StringKey) => string): string {
  const key = DEFAULT_NAMES[name];
  return key ? s(key) : name;
}

/** How a saved place is titled: a GPS place reads "My location" with its locality as the detail (never coordinates); others keep their own name. */
export function placeTitle(
  place: SavedPlace,
  s: (k: StringKey) => string,
): { gps: boolean; title: string; detail: string; sub: string } {
  if (!isGpsPlace(place))
    return {
      gps: false,
      title: placeLabel(place.name, s),
      detail: '',
      sub: '',
    };
  const detail =
    isMyLocationName(place.name) || isCoordinateText(place.name)
      ? ''
      : place.name;
  return { gps: true, title: s('myLocation'), detail, sub: gpsSubtitle(place) };
}

const MAX_HOUR_LABELS = 128;
const hourLabelCache = new Map<string, string>();
const MAX_RTF_CACHE = 32;
const rtfCache = new Map<string, Intl.RelativeTimeFormat>();

export function hourLabel(hour: number, lang: Lang): string {
  // Non-English locales keep a 24-hour clock to avoid mixed Latin am/pm across Indic and CJK scripts.
  if (lang !== 'en') return `${String(hour).padStart(2, '0')}:00`;
  const key = `${lang}|${hour}`;
  const hit = hourLabelCache.get(key);
  if (hit !== undefined) return hit;
  const value = new Date(2000, 0, 1, hour).toLocaleTimeString(localeFor(lang), {
    hour: 'numeric',
  });
  if (hourLabelCache.size >= MAX_HOUR_LABELS) {
    const oldest = hourLabelCache.keys().next().value;
    if (oldest !== undefined) hourLabelCache.delete(oldest);
  }
  hourLabelCache.set(key, value);
  return value;
}

function getRtf(locale: string): Intl.RelativeTimeFormat {
  let rtf = rtfCache.get(locale);
  if (!rtf) {
    rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
    if (rtfCache.size >= MAX_RTF_CACHE) {
      const oldest = rtfCache.keys().next().value;
      if (oldest !== undefined) rtfCache.delete(oldest);
    }
    rtfCache.set(locale, rtf);
  }
  return rtf;
}

export function relativeTime(
  iso: string | null | undefined,
  lang: Lang,
): string | null {
  const t = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(t)) return null;
  const mins = Math.round((t - Date.now()) / 60000);
  const rtf = getRtf(localeFor(lang));
  if (Math.abs(mins) < 60) return rtf.format(Math.min(mins, 0), 'minute');
  if (Math.abs(mins) < 60 * 36)
    return rtf.format(Math.round(mins / 60), 'hour');
  return rtf.format(Math.round(mins / 1440), 'day');
}

/* Continuous spectrum so scrubbing tints the page smoothly between bands. */
const STOPS: [number, string][] = [
  [0, SYS.green],
  [25, SYS.green],
  [75, SYS.yellow],
  [125, SYS.orange],
  [175, SYS.red],
  [250, SYS.purple],
  [350, SYS.maroon],
];
const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export function spectrumRgb(aqi: number): [number, number, number] {
  const v = Math.max(0, Math.min(350, aqi));
  for (let i = 1; i < STOPS.length; i++) {
    if (v <= STOPS[i][0]) {
      const [a0, c0] = STOPS[i - 1];
      const [a1, c1] = STOPS[i];
      const t = (v - a0) / (a1 - a0 || 1);
      const A = rgb(c0);
      const B = rgb(c1);
      return [0, 1, 2].map((k) => Math.round(A[k] + (B[k] - A[k]) * t)) as [
        number,
        number,
        number,
      ];
    }
  }
  return rgb(STOPS[STOPS.length - 1][1]) as [number, number, number];
}
