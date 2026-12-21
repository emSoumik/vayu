import { useEffect, useState } from 'react';
import { fetchHomeCountry } from './ipCity';

let asked: Promise<string | null> | null = null;
let known: string | null | undefined;
let cachedLang: string | null = null;
let cachedRegion: string | undefined;

const localeRegion = (): string | undefined => {
  const lang = typeof navigator !== 'undefined' ? navigator.language : '';
  if (lang === cachedLang) return cachedRegion;
  cachedLang = lang;
  try {
    cachedRegion = lang
      ? new Intl.Locale(lang).region?.toUpperCase()
      : undefined;
  } catch {
    cachedRegion = undefined;
  }
  return cachedRegion;
};

/** ISO country code of the visitor, used only to rank search results: the edge's answer (one request per page load), else the browser locale's region. */
export function useHomeCountry(): string | undefined {
  const [code, setCode] = useState<string | null | undefined>(known);
  useEffect(() => {
    if (known) return;
    asked ??= fetchHomeCountry().then((c) => {
      if (c) known = c;
      else asked = null;
      return c;
    });
    let alive = true;
    void asked.then((c) => {
      if (alive && c) setCode(c);
    });
    return () => {
      alive = false;
    };
  }, []);
  return code ?? localeRegion();
}
