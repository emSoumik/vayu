/** Shared wording and formatting for the route list. */
import { formatDistance, usePrefs } from '../../hooks/usePrefs';
import type { Lang } from '../../i18n/useI18n';
import { localeFor } from '../../i18n/catalog';
import type { Band } from './stretches';
import type { RouteKey } from './copy';

export const BAND_LONG: Record<Band, RouteKey> = {
  green: 'bandGood',
  yellow: 'bandModerate',
  orange: 'bandPoor',
  red: 'bandVeryPoor',
  slate: 'noAir',
};
export const BAND_SHORT: Record<Band, RouteKey> = {
  green: 'shortGood',
  yellow: 'shortModerate',
  orange: 'shortPoor',
  red: 'shortVeryPoor',
  slate: 'noAir',
};

/** "5.8 km" or "3.6 mi", as the prefs say. */
export function useDistanceLabel() {
  const { prefs } = usePrefs();
  return (km: number) => {
    const d = formatDistance(km, prefs.units);
    return d.value + ' ' + d.unit;
  };
}

const CLOCK_FMT = new Map<Lang, Intl.DateTimeFormat>();

/** Clock time such as 17:26 (24-hour, digits follow the UI language's locale). */
export const clockTime = (lang: Lang, ms: number): string => {
  let fmt = CLOCK_FMT.get(lang);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat(localeFor(lang), {
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    CLOCK_FMT.set(lang, fmt);
  }
  return fmt.format(ms);
};

/** Tone colours for words on white: the benefit and the cost. Both pass 4.5:1 on #fff. */
export const GOOD_INK = '#1B7A4B';
export const COST_INK = '#B4470A';

/** Band words on white (dot + "Moderate air"): each passes 4.5:1 on #fff; the line hues are too light for text. */
export const BAND_INK: Record<Band, string> = {
  green: GOOD_INK,
  yellow: '#8A6500',
  orange: COST_INK,
  red: '#B3261E',
  slate: '#4F5370',
};

/** Same hue mixed with white, opaque (no alpha, so overlapping round caps never bead). */
export function pastel(hex: string, white = 0.58): string {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(c + (255 - c) * white);
  return (
    '#' +
    [(n >> 16) & 255, (n >> 8) & 255, n & 255]
      .map((c) => mix(c).toString(16).padStart(2, '0'))
      .join('')
  );
}
