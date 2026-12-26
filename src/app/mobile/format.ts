/** A date and time in the UI language. */
import type { Lang } from '../i18n/strings';
import { localeFor } from '../i18n/catalog';
import { lowerPeriod } from '../lib/air/time';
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
  return lowerPeriod(fmt.format(d));
}
