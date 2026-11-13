import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { STORAGE_KEYS, readStorage, writeStorage } from '../lib/storage';

export type SecondaryLang = 'hindi' | 'kannada';

interface LanguageContextType {
  lang: SecondaryLang;
  setLang: (l: SecondaryLang) => void;
}

const LanguageContext = createContext<LanguageContextType>({
  lang: 'hindi',
  setLang: () => {},
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<SecondaryLang>(() =>
    readStorage<SecondaryLang>(STORAGE_KEYS.language, 'hindi', (value) =>
      value === 'kannada' ? 'kannada' : 'hindi',
    ),
  );

  useEffect(() => {
    writeStorage(STORAGE_KEYS.language, lang);
  }, [lang]);

  const contextValue = useMemo(() => ({ lang, setLang }), [lang]);

  return (
    <LanguageContext.Provider value={contextValue}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
