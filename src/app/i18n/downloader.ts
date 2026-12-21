/**
 * Two-stage progressive language pack downloader:
 *   Stage 1 (Fast Core): installs the ~85 essential UI strings immediately from a pre-built static pack
 *     (/locales/<code>.json or /locales/<code>.core.json) or fast parallel translation so the app switches right away.
 *   Stage 2 (Background Details): streams remaining headlines, pollutant details, routes, and sheets
 *     in the background, saving incrementally to localStorage so everything works offline once complete.
 */
import { isBuiltInLang, langInfo, type Lang } from './catalog';
import { simplifyForMt } from './mtSimplify';
import {
  getInstalledPack,
  mergePackEntries,
  saveInstalledPack,
  type LanguagePack,
  type PackSource,
} from './packs';
import { getSourceCatalog } from './sourceCatalog';

export interface DownloadOptions {
  /** Force a fresh check for static packs or incremental translation of missing strings. */
  update?: boolean;
  onProgress?: (pct: number) => void;
  onBatch?: () => void;
  signal?: AbortSignal;
}

export interface DownloadResult {
  pack: LanguagePack;
  source: PackSource;
  /** True when Stage 1 (core UI) is ready and Stage 2 (remaining details) should continue in the background. */
  needsDetails: boolean;
}

interface BrowserTranslatorInstance {
  translate(text: string): Promise<string>;
  destroy?: () => void;
}

interface BrowserTranslatorGlobal {
  availability(opts: {
    sourceLanguage: string;
    targetLanguage: string;
  }): Promise<string>;
  create(opts: {
    sourceLanguage: string;
    targetLanguage: string;
    monitor?: (m: EventTarget) => void;
  }): Promise<BrowserTranslatorInstance>;
}

const PLACEHOLDER_RE = /\{(\w+)\}/g;
const CHUNK_SIZE = 40;
const EDGE_CONCURRENCY = 4;

export function protectPlaceholders(text: string): {
  masked: string;
  tokens: string[];
} {
  const tokens: string[] = [];
  const masked = text.replace(PLACEHOLDER_RE, (full) => {
    const idx = tokens.length;
    tokens.push(full);
    return `[[${idx}]]`;
  });
  return { masked, tokens };
}

export function restorePlaceholders(
  translated: string,
  tokens: readonly string[],
  fallback: string,
): string {
  if (tokens.length === 0) return translated.trim() || fallback;
  let out = translated;
  for (let i = 0; i < tokens.length; i++) {
    const re = new RegExp(`\\[\\[\\s*${i}\\s*\\]\\]`, 'g');
    if (!re.test(out)) return fallback;
    out = out.replace(re, tokens[i]);
  }
  return out.trim() || fallback;
}

function browserTranslator(): BrowserTranslatorGlobal | null {
  if (typeof globalThis === 'undefined') return null;
  const candidate = (globalThis as { Translator?: unknown }).Translator as
    Partial<BrowserTranslatorGlobal> | undefined;
  return candidate &&
    typeof candidate.availability === 'function' &&
    typeof candidate.create === 'function'
    ? (candidate as BrowserTranslatorGlobal)
    : null;
}

async function fetchJsonPack(
  url: string,
  code: Lang,
  signal?: AbortSignal,
  bypassCache = false,
): Promise<LanguagePack | null> {
  if (typeof fetch !== 'function') return null;
  try {
    const res = await fetch(url, {
      signal,
      cache: bypassCache ? 'no-cache' : 'default',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<LanguagePack>;
    if (!data || typeof data.entries !== 'object' || !data.entries) return null;
    return {
      code,
      version: typeof data.version === 'string' ? data.version : 'static',
      source: 'static',
      stage: data.stage === 'core' ? 'core' : 'complete',
      updatedAt:
        typeof data.updatedAt === 'string'
          ? data.updatedAt
          : new Date().toISOString(),
      strings:
        data.strings && typeof data.strings === 'object'
          ? data.strings
          : undefined,
      entries: data.entries as Record<string, string>,
    };
  } catch {
    return null;
  }
}

async function translateViaBrowser(
  code: Lang,
  texts: readonly string[],
  onProgress?: (pct: number) => void,
  onChunk?: (entries: Record<string, string>) => void,
  signal?: AbortSignal,
): Promise<Record<string, string> | null> {
  const api = browserTranslator();
  if (!api) return null;
  try {
    const status = await api.availability({
      sourceLanguage: 'en',
      targetLanguage: code,
    });
    if (status === 'no' || status === 'unavailable') return null;
    const translator = await api.create({
      sourceLanguage: 'en',
      targetLanguage: code,
      monitor(m) {
        m.addEventListener('downloadprogress', (ev) => {
          const e = ev as Event & { loaded?: number };
          if (typeof e.loaded === 'number')
            onProgress?.(Math.min(25, Math.round(e.loaded * 25)));
        });
      },
    });
    try {
      const out: Record<string, string> = {};
      let batch: Record<string, string> = {};
      for (let i = 0; i < texts.length; i++) {
        if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
        const original = texts[i];
        const { masked, tokens } = protectPlaceholders(original);
        const raw = await translator.translate(simplifyForMt(masked));
        const val = restorePlaceholders(raw, tokens, original);
        out[original] = val;
        batch[original] = val;
        if ((i + 1) % 16 === 0 || i === texts.length - 1) {
          onChunk?.(batch);
          batch = {};
          onProgress?.(25 + Math.round(((i + 1) / texts.length) * 70));
        }
      }
      return out;
    } finally {
      translator.destroy?.();
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    return null;
  }
}

async function translateViaEdge(
  code: Lang,
  texts: readonly string[],
  onProgress?: (pct: number) => void,
  onChunk?: (entries: Record<string, string>) => void,
  signal?: AbortSignal,
): Promise<Record<string, string>> {
  const chunks: string[][] = [];
  for (let start = 0; start < texts.length; start += CHUNK_SIZE) {
    chunks.push(texts.slice(start, start + CHUNK_SIZE));
  }
  const out: Record<string, string> = {};
  let completed = 0;
  let nextIdx = 0;

  const runWorker = async () => {
    while (nextIdx < chunks.length) {
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      const slice = chunks[nextIdx++];
      const prepared = slice.map((t) => {
        const { masked, tokens } = protectPlaceholders(t);
        return { original: t, masked: simplifyForMt(masked), tokens };
      });
      const res = await fetch('/api/translate', {
        method: 'POST',
        signal,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          target: code,
          texts: prepared.map((p) => p.masked),
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error || `Translation failed (${res.status})`);
      }
      const payload = (await res.json()) as { translations?: string[] };
      if (
        !Array.isArray(payload.translations) ||
        payload.translations.length !== prepared.length
      ) {
        throw new Error('Incomplete translation response');
      }
      const chunkEntries: Record<string, string> = {};
      for (let i = 0; i < prepared.length; i++) {
        const val = restorePlaceholders(
          payload.translations[i],
          prepared[i].tokens,
          prepared[i].original,
        );
        out[prepared[i].original] = val;
        chunkEntries[prepared[i].original] = val;
      }
      completed += slice.length;
      onChunk?.(chunkEntries);
      onProgress?.(Math.min(95, Math.round((completed / texts.length) * 95)));
    }
  };

  await Promise.all(
    Array.from(
      { length: Math.min(EDGE_CONCURRENCY, chunks.length) },
      runWorker,
    ),
  );
  return out;
}

async function translateTexts(
  code: Lang,
  texts: readonly string[],
  onProgress?: (pct: number) => void,
  onChunk?: (entries: Record<string, string>) => void,
  signal?: AbortSignal,
): Promise<{ entries: Record<string, string>; source: PackSource }> {
  const local = await translateViaBrowser(
    code,
    texts,
    onProgress,
    onChunk,
    signal,
  );
  if (local) return { entries: local, source: 'browser' };
  const edge = await translateViaEdge(code, texts, onProgress, onChunk, signal);
  return { entries: edge, source: 'edge' };
}

/**
 * Stage 1 (Fast Core): installs the core UI strings immediately so the user sees their language right away.
 * Returns `needsDetails: true` when additional background detail strings remain to be synced.
 */
export async function downloadLanguagePack(
  code: Lang,
  opts: DownloadOptions = {},
): Promise<DownloadResult> {
  if (isBuiltInLang(code))
    throw new Error('Built-in language does not need downloading');
  const info = langInfo(code);
  if (!info) throw new Error(`Unsupported language: ${code}`);

  const catalog = getSourceCatalog();
  const existing = opts.update ? getInstalledPack(code) : null;
  opts.onProgress?.(5);

  // 1a. Full pre-built static pack (e.g. Kannada) — instant complete install.
  if (info.staticPack) {
    const fullPack = await fetchJsonPack(
      `/locales/${encodeURIComponent(code)}.json`,
      code,
      opts.signal,
      !!opts.update,
    );
    if (fullPack) {
      const entries = { ...(existing?.entries ?? {}), ...fullPack.entries };
      const missingCount = catalog.uniqueTexts.filter(
        (t) => !entries[t],
      ).length;
      const pack: LanguagePack = {
        ...fullPack,
        stage: missingCount === 0 ? 'complete' : 'core',
        version: missingCount === 0 ? catalog.version : fullPack.version,
        entries,
      };
      saveInstalledPack(pack);
      opts.onProgress?.(100);
      return { pack, source: 'static', needsDetails: missingCount > 0 };
    }
  }

  // 1b. Instant pre-built Core UI pack (e.g. Japanese, Chinese, Tamil, Telugu, Bengali, Spanish).
  if (info.corePack && !existing) {
    const corePack = await fetchJsonPack(
      `/locales/${encodeURIComponent(code)}.core.json`,
      code,
      opts.signal,
      !!opts.update,
    );
    if (corePack) {
      const pack: LanguagePack = {
        ...corePack,
        stage: 'core',
        version: `${catalog.version}:core`,
        updatedAt: new Date().toISOString(),
      };
      saveInstalledPack(pack);
      opts.onProgress?.(100);
      return { pack, source: 'static', needsDetails: true };
    }
  }

  // 1c. Dynamic fast Core pass (~85 essential strings) via Chrome Translator or parallel batched /api/translate.
  const baseEntries = existing?.entries ?? {};
  const missingCore = catalog.coreTexts.filter((t) => !baseEntries[t]);

  let coreEntries = baseEntries;
  let source: PackSource = existing?.source ?? 'edge';
  if (missingCore.length > 0) {
    const res = await translateTexts(
      code,
      missingCore,
      opts.onProgress,
      undefined,
      opts.signal,
    );
    coreEntries = { ...baseEntries, ...res.entries };
    source = res.source;
  }

  const remaining = catalog.uniqueTexts.filter((t) => !coreEntries[t]);
  const pack: LanguagePack = {
    code,
    version:
      remaining.length === 0 ? catalog.version : `${catalog.version}:core`,
    source,
    stage: remaining.length === 0 ? 'complete' : 'core',
    updatedAt: new Date().toISOString(),
    strings: existing?.strings,
    entries: coreEntries,
  };
  if (!saveInstalledPack(pack)) {
    throw new Error(
      'Device storage is full; could not save language pack locally.',
    );
  }
  opts.onProgress?.(100);
  return { pack, source, needsDetails: remaining.length > 0 };
}

/**
 * Stage 2 (Background Details): downloads the remaining detail/headline/route strings in parallel chunks,
 * saving after each batch so the app fills in live and stays offline-ready once complete.
 */
export async function downloadLanguageDetails(
  code: Lang,
  opts: DownloadOptions = {},
): Promise<DownloadResult> {
  if (isBuiltInLang(code))
    throw new Error('Built-in language does not need downloading');
  const catalog = getSourceCatalog();
  const existing = getInstalledPack(code);
  const entries: Record<string, string> = { ...(existing?.entries ?? {}) };
  const missing = catalog.uniqueTexts.filter((t) => !entries[t]);

  if (missing.length === 0 && existing) {
    const done: LanguagePack = {
      ...existing,
      stage: 'complete',
      version: catalog.version,
      updatedAt: new Date().toISOString(),
    };
    saveInstalledPack(done);
    opts.onProgress?.(100);
    return { pack: done, source: done.source, needsDetails: false };
  }

  opts.onProgress?.(5);
  let lastFlushedPct = 0;
  let completedCount = 0;
  const res = await translateTexts(
    code,
    missing,
    opts.onProgress,
    (chunk) => {
      completedCount += Object.keys(chunk).length;
      const pct = Math.round((completedCount / missing.length) * 100);
      const shouldFlush =
        pct - lastFlushedPct >= 25 || completedCount >= missing.length;
      if (shouldFlush) lastFlushedPct = pct;
      mergePackEntries(code, chunk, {
        persist: shouldFlush,
        stage: 'core',
        version: `${catalog.version}:core`,
      });
      if (shouldFlush) opts.onBatch?.();
    },
    opts.signal,
  );

  const finalPack = mergePackEntries(code, res.entries, {
    persist: true,
    stage: 'complete',
    version: catalog.version,
    source: res.source,
  })!;
  opts.onProgress?.(100);
  opts.onBatch?.();
  return { pack: finalPack, source: res.source, needsDetails: false };
}
