import {
  ALL_LANGS,
  AVAILABLE_LANGS,
  BUILTIN_LANGS,
  normalizeLangCode,
  type BuiltInLangInfo,
  type Lang,
  type LangInfo,
} from './catalog';
import { resolvePackEntry } from './packs';
import { STRINGS, type StringKey } from './strings';

export type Vars = Record<string, string | number>;

/** Default languages bundled with the app: English and Hindi. */
export const LANGS: readonly BuiltInLangInfo[] = BUILTIN_LANGS;

export { ALL_LANGS, AVAILABLE_LANGS, BUILTIN_LANGS };
export type { LangInfo };

/** Accepts built-in codes, catalog codes, BCP-47 tags, and legacy stored values ('hindi' / 'kannada'). */
export function normalizeLang(value: unknown): Lang {
  return normalizeLangCode(value);
}

export function translate(lang: Lang, key: StringKey, vars?: Vars): string {
  const entry = STRINGS[key];
  const raw = entry ? resolvePackEntry(entry, lang, key) : key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}
