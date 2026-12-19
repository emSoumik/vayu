import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { STORAGE_KEYS, readStorage, writeStorage } from '../lib/storage';
import { dirFor, isBuiltInLang, langInfo, type Lang } from '../i18n/catalog';
import {
  downloadLanguageDetails,
  downloadLanguagePack,
  type DownloadOptions,
  type DownloadResult,
} from '../i18n/downloader';
import {
  getInstalledPack,
  listInstalledPacks,
  removeInstalledPack,
  type InstalledPackMeta,
} from '../i18n/packs';
import { getSourceCatalog } from '../i18n/sourceCatalog';
import { normalizeLang } from '../i18n/translate';

export type { Lang } from '../i18n/catalog';
/** Legacy values from the original UI; still accepted by setLang. */
export type SecondaryLang = 'hindi' | 'kannada';

export interface BackgroundSyncState {
  pct: number;
  error?: string;
}

interface LanguageContextType {
  lang: Lang;
  setLang: (l: Lang | SecondaryLang) => void;
  installedPacks: readonly InstalledPackMeta[];
  packRevision: number;
  catalogVersion: string;
  bgSync: Readonly<Record<Lang, BackgroundSyncState>>;
  downloadLanguage: (code: Lang, opts?: DownloadOptions) => Promise<DownloadResult>;
  syncLanguageDetails: (code: Lang) => Promise<void>;
  removeLanguage: (code: Lang) => void;
}

const noopDownload = () => Promise.reject(new Error('LanguageProvider missing'));
const noopSync = () => Promise.resolve();

const LanguageContext = createContext<LanguageContextType>({
  lang: 'en',
  setLang: () => {},
  installedPacks: [],
  packRevision: 0,
  catalogVersion: '',
  bgSync: {},
  downloadLanguage: noopDownload,
  syncLanguageDetails: noopSync,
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
  const [installedPacks, setInstalledPacks] = useState<readonly InstalledPackMeta[]>(() =>
    listInstalledPacks(),
  );
  const [packRevision, setPackRevision] = useState(0);
  const [bgSync, setBgSync] = useState<Record<Lang, BackgroundSyncState>>({});
  const controllers = useRef<Map<string, AbortController>>(new Map());
  // Lazy: avoid hashing 700+ catalog strings on startup when no extra pack is installed.
  const catalogVersion = useMemo(
    () => (installedPacks.length > 0 ? getSourceCatalog().version : ''),
    [installedPacks.length],
  );

  useEffect(() => {
    const activeControllers = controllers.current;
    return () => {
      for (const ctrl of activeControllers.values()) ctrl.abort();
      activeControllers.clear();
    };
  }, []);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.language, lang);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
      document.documentElement.dir = dirFor(lang);
    }
    ensureScriptFont(lang);
  }, [lang]);

  // Quietly cache static packs for legacy saved languages (e.g. Kannada) if not yet in localStorage.
  useEffect(() => {
    if (isBuiltInLang(lang) || getInstalledPack(lang)) return;
    const info = langInfo(lang);
    if (!info?.staticPack) return;
    let active = true;
    void downloadLanguagePack(lang)
      .then(() => {
        if (!active) return;
        setInstalledPacks(listInstalledPacks());
        setPackRevision((r) => r + 1);
      })
      .catch(() => {
        // Offline or unavailable: bundled fallback keeps working quietly.
      });
    return () => {
      active = false;
    };
  }, [lang]);

  const setLang = useCallback((l: Lang | SecondaryLang) => {
    setLangState(normalizeLang(l));
  }, []);

  const syncLanguageDetails = useCallback(async (code: Lang): Promise<void> => {
    const normalized = normalizeLang(code);
    if (isBuiltInLang(normalized) || controllers.current.has(normalized)) return;
    const ctrl = new AbortController();
    controllers.current.set(normalized, ctrl);
    setBgSync((prev) => ({ ...prev, [normalized]: { pct: 5 } }));
    try {
      await downloadLanguageDetails(normalized, {
        signal: ctrl.signal,
        onProgress: (pct) => {
          if (ctrl.signal.aborted) return;
          setBgSync((prev) => ({ ...prev, [normalized]: { pct } }));
        },
        onBatch: () => {
          if (ctrl.signal.aborted) return;
          setInstalledPacks(listInstalledPacks());
          setPackRevision((r) => r + 1);
        },
      });
      if (!ctrl.signal.aborted) {
        setInstalledPacks(listInstalledPacks());
        setPackRevision((r) => r + 1);
        setBgSync((prev) => {
          const next = { ...prev };
          delete next[normalized];
          return next;
        });
      }
    } catch (err) {
      if (!ctrl.signal.aborted) {
        const msg = err instanceof Error ? err.message : 'Background download paused';
        setBgSync((prev) => ({ ...prev, [normalized]: { pct: 0, error: msg } }));
      }
    } finally {
      if (controllers.current.get(normalized) === ctrl) controllers.current.delete(normalized);
    }
  }, []);

  const downloadLanguage = useCallback(
    async (code: Lang, opts?: DownloadOptions): Promise<DownloadResult> => {
      const normalized = normalizeLang(code);
      const result = await downloadLanguagePack(normalized, opts);
      setInstalledPacks(listInstalledPacks());
      setPackRevision((r) => r + 1);
      if (result.needsDetails) {
        void syncLanguageDetails(normalized);
      }
      return result;
    },
    [syncLanguageDetails],
  );

  const removeLanguage = useCallback((code: Lang) => {
    const normalized = normalizeLang(code);
    controllers.current.get(normalized)?.abort();
    controllers.current.delete(normalized);
    setBgSync((prev) => {
      if (!(normalized in prev)) return prev;
      const next = { ...prev };
      delete next[normalized];
      return next;
    });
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
      bgSync,
      downloadLanguage,
      syncLanguageDetails,
      removeLanguage,
    }),
    [lang, setLang, installedPacks, packRevision, catalogVersion, bgSync, downloadLanguage, syncLanguageDetails, removeLanguage],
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
