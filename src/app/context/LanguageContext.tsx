import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { STORAGE_KEYS, readStorage, writeStorage } from '../lib/storage';
import { dirFor, langInfo, type Lang } from '../i18n/catalog';
import type { DownloadOptions } from '../i18n/downloader';
import {
  listInstalledPacks,
  removeInstalledPack,
  type InstalledPackMeta,
  type LanguagePack,
} from '../i18n/packs';
import { normalizeLang } from '../i18n/translate';

export type { Lang } from '../i18n/catalog';

interface LanguageContextType {
  lang: Lang;
  setLang: (l: Lang) => void;
  installedPacks: readonly InstalledPackMeta[];
  packRevision: number;
  catalogVersion: string;
  downloadLanguage: (
    code: Lang,
    opts?: DownloadOptions,
  ) => Promise<LanguagePack>;
  removeLanguage: (code: Lang) => void;
}

const noopDownload = () =>
  Promise.reject(new Error('LanguageProvider missing'));

const LanguageContext = createContext<LanguageContextType>({
  lang: 'en',
  setLang: () => {},
  installedPacks: [],
  packRevision: 0,
  catalogVersion: '',
  downloadLanguage: noopDownload,
  removeLanguage: () => {},
});

const loadedFonts = new Set<string>();

function ensureScriptFont(code: Lang): void {
  if (typeof document === 'undefined') return;
  const family = langInfo(code)?.fontFamily;
  if (!family || loadedFonts.has(family)) return;
  loadedFonts.add(family);
  const id = `vayu-font-${code}`;
  if (document.getElementById(id)) return;
  const link = document.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${family}&display=swap`;
  document.head.appendChild(link);
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() =>
    readStorage<Lang>(STORAGE_KEYS.language, 'en', normalizeLang),
  );
  const [installedPacks, setInstalledPacks] = useState<
    readonly InstalledPackMeta[]
  >(() => listInstalledPacks());
  const [packRevision, setPackRevision] = useState(0);
  const [catalogVersion, setCatalogVersion] = useState('');

  // Dynamically load sourceCatalog only when a non-built-in pack is installed.
  useEffect(() => {
    if (installedPacks.length === 0 || catalogVersion) return;
    let active = true;
    void import('../i18n/sourceCatalog')
      .then((m) => {
        if (active) setCatalogVersion(m.getSourceCatalog().version);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [installedPacks.length, catalogVersion]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.language, lang);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
      document.documentElement.dir = dirFor(lang);
    }
    ensureScriptFont(lang);
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(normalizeLang(l));
  }, []);

  const downloadLanguage = useCallback(
    async (code: Lang, opts?: DownloadOptions): Promise<LanguagePack> => {
      const normalized = normalizeLang(code);
      const { downloadLanguagePack } = await import('../i18n/downloader');
      const result = await downloadLanguagePack(normalized, opts);
      setInstalledPacks(listInstalledPacks());
      setPackRevision((r) => r + 1);
      return result;
    },
    [],
  );

  const removeLanguage = useCallback((code: Lang) => {
    const normalized = normalizeLang(code);
    removeInstalledPack(normalized);
    setInstalledPacks(listInstalledPacks());
    setPackRevision((r) => r + 1);
    setLangState((current) => (current === normalized ? 'en' : current));
  }, []);

  const contextValue = useMemo(
    () => ({
      lang,
      setLang,
      installedPacks,
      packRevision,
      catalogVersion,
      downloadLanguage,
      removeLanguage,
    }),
    [
      lang,
      setLang,
      installedPacks,
      packRevision,
      catalogVersion,
      downloadLanguage,
      removeLanguage,
    ],
  );

  return (
    <LanguageContext.Provider value={contextValue}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
