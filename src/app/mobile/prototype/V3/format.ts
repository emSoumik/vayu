/** V3 locale helpers so weekday and hour labels follow the UI language. Self-contained: it imports nothing from the original mobile screens. */
import type { Lang } from '../../../i18n/strings';
import { localeFor } from '../../../i18n/catalog';

const WEEKDAY_FMT = new Map<string, Intl.DateTimeFormat>();
const HOUR_FMT = new Map<Lang, Intl.DateTimeFormat>();
const DATETIME_FMT = new Map<Lang, Intl.DateTimeFormat>();

export function weekdayName(
  lang: Lang,
  date: string,
  style: 'short' | 'long',
): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  if (!m) return '';
  const key = `${lang}|${style}`;
  let fmt = WEEKDAY_FMT.get(key);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat(localeFor(lang), {
      weekday: style,
      timeZone: 'UTC',
    });
    WEEKDAY_FMT.set(key, fmt);
  }
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return fmt.format(d);
}

export function hourName(lang: Lang, hour: number): string {
  let fmt = HOUR_FMT.get(lang);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat(localeFor(lang), {
      hour: 'numeric',
      hour12: true,
      timeZone: 'UTC',
    });
    HOUR_FMT.set(lang, fmt);
  }
  return fmt.format(new Date(Date.UTC(2000, 0, 1, hour)));
}

export function dateTimeName(lang: Lang, iso: string): string | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  let fmt = DATETIME_FMT.get(lang);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat(localeFor(lang), {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
    });
    DATETIME_FMT.set(lang, fmt);
  }
  return fmt.format(d);
}
