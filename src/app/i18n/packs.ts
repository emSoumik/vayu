/**
 * Local storage cache for downloaded language packs with an O(1) hot-pack pointer
 * and zero-clone incremental merging for smooth 60fps background detail sync.
 */
import { isBuiltInLang, type Lang } from './catalog';

export type PackSource = 'static' | 'browser' | 'edge';
export type PackStage = 'core' | 'complete';

export interface LanguagePack {
  code: Lang;
  version: string;
  source: PackSource;
  stage?: PackStage;
  updatedAt: string;
  strings?: Record<string, string>;
  entries: Record<string, string>;
}

export interface InstalledPackMeta {
  code: Lang;
  version: string;
  source: PackSource;
  stage: PackStage;
  updatedAt: string;
  count: number;
}

const INDEX_KEY = 'vayu.langPacks.index';
const PACK_PREFIX = 'vayu.langPack.';

const memory = new Map<string, LanguagePack>();
const countCache = new Map<string, number>();
let hydrated = false;
let hotCode: string | null = null;
let hotPack: LanguagePack | null = null;

function storage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function hydrateIndex(): InstalledPackMeta[] {
  const st = storage();
  if (!st) return [];
  try {
    const raw = st.getItem(INDEX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as InstalledPackMeta[]) : [];
  } catch {
    return [];
  }
}

function computeCount(pack: LanguagePack): number {
  let n = 0;
  for (const k in pack.entries)
    if (Object.prototype.hasOwnProperty.call(pack.entries, k)) n++;
  if (pack.strings) {
    for (const k in pack.strings)
      if (Object.prototype.hasOwnProperty.call(pack.strings, k)) n++;
  }
  return n;
}

function readRawPack(st: Storage, code: string): LanguagePack | null {
  try {
    const raw = st.getItem(`${PACK_PREFIX}${code}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LanguagePack>;
    if (
      typeof parsed?.code !== 'string' ||
      typeof parsed.version !== 'string' ||
      !parsed.entries ||
      typeof parsed.entries !== 'object'
    ) {
      return null;
    }
    return parsed as LanguagePack;
  } catch {
    return null;
  }
}

function ensureHydrated(): void {
  if (hydrated) return;
  hydrated = true;
  const st = storage();
  if (!st) return;
  for (const meta of hydrateIndex()) {
    const pack = readRawPack(st, meta.code);
    if (pack) {
      memory.set(meta.code, pack);
      countCache.set(
        meta.code,
        typeof meta.count === 'number' ? meta.count : computeCount(pack),
      );
    }
  }
}

function writeIndex(list: InstalledPackMeta[]): void {
  const st = storage();
  if (!st) return;
  try {
    st.setItem(INDEX_KEY, JSON.stringify(list));
  } catch {
    // Storage quota or private mode failures should not crash the UI.
  }
}

export function resetPackCacheForTests(): void {
  memory.clear();
  countCache.clear();
  hydrated = false;
  hotCode = null;
  hotPack = null;
}

export function getInstalledPack(code: Lang): LanguagePack | null {
  if (code === hotCode) return hotPack;
  if (isBuiltInLang(code)) return null;
  ensureHydrated();
  let pack = memory.get(code) ?? null;
  if (!pack) {
    const st = storage();
    if (st) {
      pack = readRawPack(st, code);
      if (pack) {
        memory.set(code, pack);
        countCache.set(code, computeCount(pack));
      }
    }
  }
  hotCode = code;
  hotPack = pack;
  return pack;
}

export function listInstalledPacks(): InstalledPackMeta[] {
  ensureHydrated();
  const list: InstalledPackMeta[] = [];
  for (const pack of memory.values()) {
    list.push({
      code: pack.code,
      version: pack.version,
      source: pack.source,
      stage: pack.stage ?? 'complete',
      updatedAt: pack.updatedAt,
      count: countCache.get(pack.code) ?? computeCount(pack),
    });
  }
  return list.sort((a, b) => a.code.localeCompare(b.code));
}

export function saveInstalledPack(pack: LanguagePack): boolean {
  if (isBuiltInLang(pack.code)) return false;
  ensureHydrated();
  memory.set(pack.code, pack);
  countCache.set(pack.code, computeCount(pack));
  if (hotCode === pack.code) hotPack = pack;
  const st = storage();
  if (!st) return true;
  try {
    st.setItem(`${PACK_PREFIX}${pack.code}`, JSON.stringify(pack));
    writeIndex(listInstalledPacks());
    return true;
  } catch {
    return false;
  }
}

/**
 * Merges newly translated entries into the live in-memory pack in O(chunk) without cloning,
 * flushing to localStorage only when `persist` is true to keep background sync off the critical path.
 */
export function mergePackEntries(
  code: Lang,
  additions: Readonly<Record<string, string>>,
  opts: {
    persist?: boolean;
    stage?: PackStage;
    version?: string;
    source?: PackSource;
  } = {},
): LanguagePack | null {
  if (isBuiltInLang(code)) return null;
  ensureHydrated();
  const existing = memory.get(code);
  const now = new Date().toISOString();
  const pack: LanguagePack = existing ?? {
    code,
    version: opts.version ?? 'core',
    source: opts.source ?? 'edge',
    stage: opts.stage ?? 'core',
    updatedAt: now,
    entries: {},
  };
  let added = 0;
  for (const k in additions) {
    if (Object.prototype.hasOwnProperty.call(additions, k)) {
      if (!(k in pack.entries)) added++;
      pack.entries[k] = additions[k];
    }
  }
  if (opts.stage) pack.stage = opts.stage;
  if (opts.version) pack.version = opts.version;
  if (opts.source) pack.source = opts.source;
  pack.updatedAt = now;
  memory.set(code, pack);
  countCache.set(code, (countCache.get(code) ?? 0) + added);
  if (hotCode === code) hotPack = pack;
  if (opts.persist) saveInstalledPack(pack);
  return pack;
}

export function removeInstalledPack(code: Lang): void {
  if (isBuiltInLang(code)) return;
  ensureHydrated();
  memory.delete(code);
  countCache.delete(code);
  if (hotCode === code) {
    hotCode = null;
    hotPack = null;
  }
  const st = storage();
  if (!st) return;
  try {
    st.removeItem(`${PACK_PREFIX}${code}`);
    writeIndex(listInstalledPacks());
  } catch {
    // Ignore storage removal errors in restricted environments.
  }
}

export function isPackOutdated(
  pack: { version: string; stage?: PackStage },
  currentVersion: string,
): boolean {
  return (
    pack.stage === 'core' ||
    (Boolean(currentVersion) && pack.version !== currentVersion)
  );
}

/** O(1) hot-path lookup: built-ins first, then module-cached local pack. */
export function resolvePackEntry(
  entry: { en: string; hi?: string; [code: string]: string | undefined },
  lang: Lang,
  stringKey?: string,
): string {
  if (lang === 'en') return entry.en;
  if (lang === 'hi') return entry.hi || entry.en;
  const pack = lang === hotCode ? hotPack : getInstalledPack(lang);
  if (pack) {
    if (stringKey && pack.strings?.[stringKey]) return pack.strings[stringKey];
    const hit = pack.entries[entry.en];
    if (hit) return hit;
  }
  return entry[lang] || entry.en;
}
