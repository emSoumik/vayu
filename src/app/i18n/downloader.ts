/** Installs a language from its complete static pack, /locales/<code>.json. One file, no translator, works offline once saved. */
import { AVAILABLE_LANGS, isBuiltInLang, type Lang } from './catalog';
import { saveInstalledPack, type LanguagePack } from './packs';

export interface DownloadOptions {
  onProgress?: (pct: number) => void;
  signal?: AbortSignal;
}

export async function downloadLanguagePack(
  code: Lang,
  opts: DownloadOptions = {},
): Promise<LanguagePack> {
  if (isBuiltInLang(code))
    throw new Error('Built-in language does not need downloading');
  if (!AVAILABLE_LANGS.some((l) => l.code === code))
    throw new Error(`Unsupported language: ${code}`);

  opts.onProgress?.(5);
  // Always checks for a newer file, so an update never installs the browser's old copy.
  const res = await fetch(`/locales/${code}.json`, {
    signal: opts.signal,
    cache: 'no-cache',
  });
  if (!res.ok) throw new Error(`Language pack unavailable (${res.status})`);
  const data = (await res.json()) as Partial<LanguagePack> | null;
  if (
    typeof data?.version !== 'string' ||
    !data.entries ||
    typeof data.entries !== 'object'
  )
    throw new Error('Language pack is not readable');

  const pack: LanguagePack = {
    code,
    version: data.version,
    source: 'static',
    updatedAt: new Date().toISOString(),
    entries: data.entries,
  };
  if (!saveInstalledPack(pack))
    throw new Error('Device storage is full; could not save language pack.');
  opts.onProgress?.(100);
  return pack;
}
