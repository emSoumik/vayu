/** Locale helpers so weekday and hour labels follow the UI language. Self-contained: it imports nothing from the original mobile screens. */
import type { Lang } from '../i18n/strings';
import { localeFor } from '../i18n/catalog';
const DATETIME_FMT = new Map<Lang, Intl.DateTimeFormat>();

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
