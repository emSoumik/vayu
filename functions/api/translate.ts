/**
 * Lightweight, zero-LLM edge translation endpoint for downloadable language packs.
 * Engine priority:
 *   1. In-isolate LRU cache (<1 ms, 0 upstream calls), then the batch in the shared edge cache
 *   2. Cloudflare Workers AI open-source Meta M2M100 (@cf/meta/m2m100-1.2b) via env.AI
 *   3. Self-hosted open-source LibreTranslate via env.LIBRETRANSLATE_URL
 *   4. Free MyMemory public fallback (newline-packed + concurrent)
 *
 * It only translates Vayu's own interface text. Anything else comes back unchanged, so nobody can use it as a free translator.
 */

import {
  protectPlaceholders,
  simplifyForMt,
} from '../../src/app/i18n/mtSimplify';
import { getSourceCatalog } from '../../src/app/i18n/sourceCatalog';

import {
  BodyTooLargeError,
  jsonResponse,
  raceAbortSignal,
  readJsonBody,
  withTimeout,
} from '../../src/server/http';
import { sharedGet, sharedPut } from '../../src/server/sharedCache';

interface AiBinding {
  run(
    model: string,
    input: { text: string; source_lang?: string; target_lang: string },
  ): Promise<{ translated_text?: string }>;
}

interface Env {
  AI?: AiBinding;
  LIBRETRANSLATE_URL?: string;
  LIBRETRANSLATE_API_KEY?: string;
  MYMEMORY_EMAIL?: string;
}

interface Ctx {
  request: Request;
  env: Env;
  waitUntil?: (promise: Promise<unknown>) => void;
}

const SUPPORTED_TARGETS = new Set([
  'hi',
  'ta',
  'te',
  'bn',
  'mr',
  'gu',
  'ml',
  'pa',
  'ur',
  'zh',
  'ja',
  'ko',
  'es',
  'fr',
  'de',
  'pt',
  'ar',
  'id',
  'vi',
  'ru',
]);

const CJK_LANGS = new Set(['ja', 'zh', 'ko']);
const MAX_BATCH = 40;
const MAX_TEXT_LEN = 320;
const M2M100_MODEL = '@cf/meta/m2m100-1.2b';
const MYMEMORY_PACK_BYTES = 400;
const UPSTREAM_TIMEOUT_MS = 8_000;
const MAX_TRANSLATE_BODY = 16 * 1024;
const MEM_CACHE_MAX = 4000;
const MEM_CACHE = new Map<string, string>();
const TEXT_ENCODER = new TextEncoder();

/** Every client sends the same batches, so one translation can serve everyone. */
const BATCH_SHARED_SECONDS = 30 * 24 * 60 * 60;

class TranslationQuotaError extends Error {}

let ownTexts: ReadonlySet<string> | null = null;
/** The interface text exactly as the app sends it: placeholders masked, idioms simplified. */
function isOwnText(text: string): boolean {
  ownTexts ??= new Set(
    getSourceCatalog().uniqueTexts.map((t) =>
      simplifyForMt(protectPlaceholders(t).masked).slice(0, MAX_TEXT_LEN),
    ),
  );
  return ownTexts.has(text);
}

/** A stored batch, if it is still the right shape. */
async function sharedBatch(
  key: string,
  length: number,
): Promise<string[] | null> {
  try {
    const value: unknown = JSON.parse((await sharedGet('mt', key)) ?? 'null');
    return Array.isArray(value) &&
      value.length === length &&
      value.every((v) => typeof v === 'string')
      ? value
      : null;
  } catch {
    return null;
  }
}

function cacheGet(target: string, text: string): string | undefined {
  const key = `${target}|${text}`;
  const hit = MEM_CACHE.get(key);
  if (hit === undefined) return undefined;
  MEM_CACHE.delete(key);
  MEM_CACHE.set(key, hit);
  return hit;
}

function cacheSet(target: string, text: string, value: string): void {
  const key = `${target}|${text}`;
  if (MEM_CACHE.has(key)) MEM_CACHE.delete(key);
  else if (MEM_CACHE.size >= MEM_CACHE_MAX) {
    const oldest = MEM_CACHE.keys().next().value;
    if (oldest !== undefined) MEM_CACHE.delete(oldest);
  }
  MEM_CACHE.set(key, value);
}

/** Cleans mechanical MT punctuation artifacts (em/en dashes, exclamation marks, stray CJK spaces). */
export function polishTranslation(text: string, target: string): string {
  let out = text
    .replace(/[ \t]*[—–][ \t]*/g, CJK_LANGS.has(target) ? '、' : ', ')
    .replace(/!/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[ \t]*\n[ \t]*/g, '\n')
    .trim();
  if (CJK_LANGS.has(target)) {
    out = out
      .replace(/[ \t]+([。、，．])/g, '$1')
      .replace(/([。、，．])[ \t]+/g, '$1');
  }
  return out;
}

async function mapConcurrent<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const idx = next++;
      results[idx] = await fn(items[idx]);
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, worker),
  );
  return results;
}

async function runWorkersM2m(
  ai: AiBinding,
  target: string,
  texts: readonly string[],
): Promise<string[]> {
  return mapConcurrent(texts, 6, async (text) => {
    const res = await ai.run(M2M100_MODEL, {
      text,
      source_lang: 'en',
      target_lang: target,
    });
    const raw =
      typeof res?.translated_text === 'string' && res.translated_text.trim()
        ? res.translated_text
        : text;
    return polishTranslation(raw, target) || text;
  });
}

async function runLibreTranslate(
  baseUrl: string,
  target: string,
  texts: readonly string[],
  apiKey?: string,
  signal?: AbortSignal,
): Promise<string[]> {
  const endpoint = `${baseUrl.replace(/\/+$/, '')}/translate`;
  return mapConcurrent(texts, 4, async (q) => {
    const body: Record<string, string> = {
      q,
      source: 'en',
      target,
      format: 'text',
    };
    if (apiKey) body.api_key = apiKey;
    return withTimeout(
      async (upstreamSignal) => {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
          signal: upstreamSignal,
        });
        if (!res.ok) throw new Error(`LibreTranslate error ${res.status}`);
        const data = (await res.json()) as { translatedText?: string };
        const raw =
          typeof data.translatedText === 'string' && data.translatedText.trim()
            ? data.translatedText
            : q;
        return polishTranslation(raw, target) || q;
      },
      signal,
      UPSTREAM_TIMEOUT_MS,
      'LibreTranslate request timed out.',
    );
  });
}

async function queryMyMemory(
  target: string,
  q: string,
  email?: string,
  signal?: AbortSignal,
  polish = true,
): Promise<string> {
  const params = new URLSearchParams({ q, langpair: `en|${target}` });
  if (email) params.set('de', email);
  return withTimeout(
    async (upstreamSignal) => {
      const res = await fetch(
        `https://api.mymemory.translated.net/get?${params.toString()}`,
        {
          signal: upstreamSignal,
        },
      );
      if (!res.ok) throw new Error(`MyMemory error ${res.status}`);
      const data = (await res.json()) as {
        responseStatus?: number;
        responseData?: { translatedText?: string };
      };
      if (data.responseStatus === 429)
        throw new TranslationQuotaError(
          'Translation quota reached; try again later.',
        );
      const translated = data.responseData?.translatedText;
      if (typeof translated !== 'string' || !translated.trim()) return q;
      return polish ? polishTranslation(translated, target) : translated;
    },
    signal,
    UPSTREAM_TIMEOUT_MS,
    'MyMemory request timed out.',
  );
}

function packForMyMemory(texts: readonly string[]): string[][] {
  const groups: string[][] = [];
  let current: string[] = [];
  let bytes = 0;
  for (const text of texts) {
    const clean = text.replace(/\n+/g, ' ');
    const size = TEXT_ENCODER.encode(clean).length + 1;
    if (
      current.length > 0 &&
      (bytes + size > MYMEMORY_PACK_BYTES || current.length >= 8)
    ) {
      groups.push(current);
      current = [];
      bytes = 0;
    }
    current.push(clean);
    bytes += size;
  }
  if (current.length > 0) groups.push(current);
  return groups;
}

async function runMyMemory(
  target: string,
  texts: readonly string[],
  email?: string,
  signal?: AbortSignal,
): Promise<string[]> {
  const groups = packForMyMemory(texts);
  const translatedGroups = await mapConcurrent(groups, 4, async (group) => {
    if (group.length === 1)
      return [await queryMyMemory(target, group[0], email, signal, true)];
    // Do not polish before splitting: newline delimiters must survive until each item is separated.
    const raw = await queryMyMemory(
      target,
      group.join('\n'),
      email,
      signal,
      false,
    );
    const lines = raw.split(/\r?\n/);
    if (lines.length === group.length)
      return lines.map((l, i) => polishTranslation(l, target) || group[i]);
    return mapConcurrent(group, 4, (item) =>
      queryMyMemory(target, item, email, signal, true),
    );
  });
  return translatedGroups.flat();
}

export const onRequestPost = async ({
  request,
  env,
  waitUntil,
}: Ctx): Promise<Response> => {
  let payload: { target?: unknown; texts?: unknown };
  try {
    payload = (await readJsonBody(request, MAX_TRANSLATE_BODY)) as {
      target?: unknown;
      texts?: unknown;
    };
  } catch (err) {
    if (err instanceof BodyTooLargeError)
      return jsonResponse({ error: 'Request body too large' }, 413);
    return jsonResponse({ error: 'Invalid JSON body' }, 400);
  }

  const target =
    typeof payload.target === 'string'
      ? payload.target.trim().toLowerCase()
      : '';
  if (!SUPPORTED_TARGETS.has(target)) {
    return jsonResponse({ error: 'Unsupported target language' }, 400);
  }

  if (
    !Array.isArray(payload.texts) ||
    payload.texts.length === 0 ||
    payload.texts.length > MAX_BATCH
  ) {
    return jsonResponse({ error: `Expected 1 to ${MAX_BATCH} texts` }, 400);
  }

  const texts = payload.texts.map((t) =>
    typeof t === 'string' ? t.slice(0, MAX_TEXT_LEN) : '',
  );

  const out = new Array<string>(texts.length);
  const missIndexes: number[] = [];
  const missTexts: string[] = [];
  for (let i = 0; i < texts.length; i++) {
    const hit = isOwnText(texts[i]) ? cacheGet(target, texts[i]) : texts[i];
    if (hit !== undefined) {
      out[i] = hit;
    } else {
      missIndexes.push(i);
      missTexts.push(texts[i]);
    }
  }
  if (missTexts.length === 0)
    return jsonResponse({ translations: out, engine: 'cache' });

  const batchKey = `${target}|${JSON.stringify(missTexts)}`;
  const stored = await sharedBatch(batchKey, missTexts.length);
  if (stored) {
    missIndexes.forEach((idx, j) => {
      out[idx] = stored[j];
      cacheSet(target, texts[idx], stored[j]);
    });
    return jsonResponse({ translations: out, engine: 'cache' });
  }

  try {
    let translated: string[];
    let engine: string;
    if (env.AI) {
      translated = await runWorkersM2m(env.AI, target, missTexts);
      engine = 'm2m100';
    } else if (env.LIBRETRANSLATE_URL) {
      translated = await raceAbortSignal(
        runLibreTranslate(
          env.LIBRETRANSLATE_URL,
          target,
          missTexts,
          env.LIBRETRANSLATE_API_KEY,
          request.signal,
        ),
        request.signal,
      );
      engine = 'libretranslate';
    } else {
      translated = await raceAbortSignal(
        runMyMemory(target, missTexts, env.MYMEMORY_EMAIL, request.signal),
        request.signal,
      );
      engine = 'mymemory';
    }
    for (let j = 0; j < missIndexes.length; j++) {
      const idx = missIndexes[j];
      const val = translated[j] ?? texts[idx];
      out[idx] = val;
      cacheSet(target, texts[idx], val);
    }
    // A translator that hands most of the English back has failed quietly. Don't share that for a month.
    const changed = missIndexes.filter((idx) => out[idx] !== texts[idx]).length;
    if (changed * 2 > missIndexes.length) {
      const job = sharedPut(
        'mt',
        batchKey,
        JSON.stringify(missIndexes.map((idx) => out[idx])),
        BATCH_SHARED_SECONDS,
      );
      if (waitUntil) waitUntil(job);
      else await job;
    }
    return jsonResponse({ translations: out, engine });
  } catch (err) {
    if (err instanceof TranslationQuotaError) {
      return jsonResponse({ error: err.message }, 429);
    }
    return jsonResponse({ error: 'Translation service unavailable' }, 503);
  }
};
