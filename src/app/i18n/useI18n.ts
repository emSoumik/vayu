import { useCallback, useMemo } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { BUILTIN_LANGS, langInfo, type LangInfo } from './catalog';
import { translate, type Vars } from './translate';
import type { Lang, StringKey } from './strings';
import type { InstalledPackMeta, LanguagePack } from './packs';
import type { DownloadOptions } from './downloader';

export {
  ALL_LANGS,
  AVAILABLE_LANGS,
  BUILTIN_LANGS,
  LANGS,
  translate,
  normalizeLang,
} from './translate';
export type { Lang, LangInfo, StringKey };

export function useI18n(): {
  lang: Lang;
  setLang: (lang: Lang) => void;
  s: (key: StringKey, vars?: Vars) => string;
  langLabel: string;
  installedLangs: readonly LangInfo[];
  installedPacks: readonly InstalledPackMeta[];
  packRevision: number;
  catalogVersion: string;
  downloadLanguage: (
    code: Lang,
    opts?: DownloadOptions,
  ) => Promise<LanguagePack>;
  removeLanguage: (code: Lang) => void;
} {
  const {
    lang,
    setLang,
    installedPacks,
    packRevision,
    catalogVersion,
    downloadLanguage,
    removeLanguage,
  } = useLanguage();

  const s = useCallback(
    (key: StringKey, vars?: Vars) => translate(lang, key, vars),
    // packRevision ensures UI refreshes immediately when a pack lands.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang, packRevision],
  );

  const installedLangs = useMemo<readonly LangInfo[]>(() => {
    const extras = installedPacks
      .map((p) => langInfo(p.code))
      .filter((info): info is LangInfo => !!info && !info.builtIn);
    return [...BUILTIN_LANGS, ...extras];
  }, [installedPacks]);

  const langLabel = langInfo(lang)?.native ?? 'English';

  return {
    lang,
    setLang,
    s,
    langLabel,
    installedLangs,
    installedPacks,
    packRevision,
    catalogVersion,
    downloadLanguage,
    removeLanguage,
  };
}
