/** Local copy table helper: built-in English + Hindi, plus any downloaded local language pack. */
import { useCallback } from 'react';
import { useI18n } from '../i18n/useI18n';
import { resolvePackEntry } from '../i18n/packs';
import type { Vars } from '../i18n/translate';

export type CopyEntry = {
  en: string;
  hi: string;
  kn: string;
  [lang: string]: string | undefined;
};
export type CopyTable<K extends string> = Record<K, CopyEntry>;

/** const t = useCopy(TABLE); t('key', { n: 3 }) -> text in the active language ({name} placeholders, falls back to English). */
export function useCopy<K extends string>(table: CopyTable<K>) {
  const { lang, packRevision } = useI18n();
  return useCallback(
    (key: K, vars?: Vars) => {
      const raw = resolvePackEntry(table[key], lang);
      return vars
        ? raw.replace(/\{(\w+)\}/g, (m, n: string) =>
            n in vars ? String(vars[n]) : m,
          )
        : raw;
    },
    // packRevision ensures copy refreshes as soon as a language pack finishes downloading or updating.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang, table, packRevision],
  );
}
