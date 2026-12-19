import { useEffect, useState } from 'react';
import { fetchHomeCountry } from './ipCity';

let asked: Promise<string | null> | null = null;
let known: string | null | undefined;

const localeRegion = (): string | undefined => {
  try {
    return new Intl.Locale(navigator.language).region?.toUpperCase();
  } catch {
    return undefined;
  }
};

/** ISO country code of the visitor, used only to rank search results: the edge's answer (one request per page load), else the browser locale's region. */
export function useHomeCountry(): string | undefined {
  const [code, setCode] = useState<string | null | undefined>(known);
  useEffect(() => {
    if (known !== undefined) return;
    asked ??= fetchHomeCountry();
    let alive = true;
    void asked.then((c) => {
      known = c;
      if (alive) setCode(c);
    });
    return () => {
      alive = false;
    };
  }, []);
  return code ?? localeRegion();
}
