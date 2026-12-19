import { useCallback, useMemo } from 'react';
import { useLanguage, type BackgroundSyncState } from '../context/LanguageContext';
import { BUILTIN_LANGS, langInfo, type LangInfo } from './catalog';
import { translate, type Vars } from './translate';
import type { Lang, StringKey } from './strings';
import type { InstalledPackMeta } from './packs';
import type { DownloadOptions, DownloadResult } from './downloader';

export { ALL_LANGS, AVAILABLE_LANGS, BUILTIN_LANGS, LANGS, translate, normalizeLang } from './translate';
export type { BackgroundSyncState, Lang, LangInfo, StringKey };

export function useI18n(): {
  lang: Lang;
  setLang: (lang: Lang) => void;
  s: (key: StringKey, vars?: Vars) => string;
  langLabel: string;
  installedLangs: readonly LangInfo[];
  installedPacks: readonly InstalledPackMeta[];
  packRevision: number;
  catalogVersion: string;
  bgSync: Readonly<Record<Lang, BackgroundSyncState>>;
  downloadLanguage: (code: Lang, opts?: DownloadOptions) => Promise<DownloadResult>;
  syncLanguageDetails: (code: Lang) => Promise<void>;
  removeLanguage: (code: Lang) => void;
} {
  const {
    lang,
    setLang,
    installedPacks,
    packRevision,
    catalogVersion,
    bgSync,
    downloadLanguage,
    syncLanguageDetails,
    removeLanguage,
  } = useLanguage();

  const s = useCallback(
    (key: StringKey, vars?: Vars) => translate(lang, key, vars),
    // packRevision ensures UI refreshes immediately when a pack or background batch lands.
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
    bgSync,
    downloadLanguage,
    syncLanguageDetails,
    removeLanguage,
  };
}
