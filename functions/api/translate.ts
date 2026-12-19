/**
 * Lightweight, zero-LLM edge translation endpoint for downloadable language packs.
 * Engine priority:
 *   1. In-isolate LRU cache (<1 ms, 0 upstream calls)
 *   2. Cloudflare Workers AI open-source Meta M2M100 (@cf/meta/m2m100-1.2b) via env.AI
 *   3. Self-hosted open-source LibreTranslate via env.LIBRETRANSLATE_URL
 *   4. Free MyMemory public fallback (newline-packed + concurrent)
 */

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
}

const SUPPORTED_TARGETS = new Set([
  'hi', 'kn', 'ta', 'te', 'bn', 'mr', 'gu', 'ml', 'pa', 'ur',
  'zh', 'ja', 'ko', 'es', 'fr', 'de', 'pt', 'ar', 'id', 'vi', 'ru',
]);

const CJK_LANGS = new Set(['ja', 'zh', 'ko']);
const MAX_BATCH = 40;
const MAX_TEXT_LEN = 320;
const M2M100_MODEL = '@cf/meta/m2m100-1.2b';
const MYMEMORY_PACK_BYTES = 400;
const MEM_CACHE_MAX = 4000;
const MEM_CACHE = new Map<string, string>();

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

function cacheGet(target: string, text: string): string | undefined {
  return MEM_CACHE.get(`${target}|${text}`);
}

function cacheSet(target: string, text: string, value: string): void {
  if (MEM_CACHE.size >= MEM_CACHE_MAX) {
    const oldest = MEM_CACHE.keys().next().value;
    if (oldest !== undefined) MEM_CACHE.delete(oldest);
  }
  MEM_CACHE.set(`${target}|${text}`, value);
}

/** Cleans mechanical MT punctuation artifacts (em/en dashes, exclamation marks, stray CJK spaces). */
export function polishTranslation(text: string, target: string): string {
  let out = text
    .replace(/\s*[—–]\s*/g, CJK_LANGS.has(target) ? '、' : ', ')
    .replace(/!/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (CJK_LANGS.has(target)) {
    out = out.replace(/\s+([。、，．])/g, '$1').replace(/([。、，．])\s+/g, '$1');
  }
  return out;
}

async function mapConcurrent<T, R>(items: readonly T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const idx = next++;
      results[idx] = await fn(items[idx]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

async function runWorkersM2m(ai: AiBinding, target: string, texts: readonly string[]): Promise<string[]> {
  return mapConcurrent(texts, 6, async (text) => {
    const res = await ai.run(M2M100_MODEL, { text, source_lang: 'en', target_lang: target });
    const raw = typeof res?.translated_text === 'string' && res.translated_text.trim() ? res.translated_text : text;
    return polishTranslation(raw, target) || text;
  });
}

async function runLibreTranslate(
  baseUrl: string,
  target: string,
  texts: readonly string[],
  apiKey?: string,
): Promise<string[]> {
  const endpoint = `${baseUrl.replace(/\/+$/, '')}/translate`;
  return mapConcurrent(texts, 4, async (q) => {
    const body: Record<string, string> = { q, source: 'en', target, format: 'text' };
    if (apiKey) body.api_key = apiKey;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`LibreTranslate error ${res.status}`);
    const data = (await res.json()) as { translatedText?: string };
    const raw = typeof data.translatedText === 'string' && data.translatedText.trim() ? data.translatedText : q;
    return polishTranslation(raw, target) || q;
  });
}

async function queryMyMemory(target: string, q: string, email?: string): Promise<string> {
  const params = new URLSearchParams({ q, langpair: `en|${target}` });
  if (email) params.set('de', email);
  const res = await fetch(`https://api.mymemory.translated.net/get?${params.toString()}`);
  if (!res.ok) throw new Error(`MyMemory error ${res.status}`);
  const data = (await res.json()) as { responseStatus?: number; responseData?: { translatedText?: string } };
  if (data.responseStatus === 429) throw new Error('Translation quota reached; try again later.');
  const translated = data.responseData?.translatedText;
  return typeof translated === 'string' && translated.trim() ? polishTranslation(translated, target) : q;
}

function packForMyMemory(texts: readonly string[]): string[][] {
  const groups: string[][] = [];
  let current: string[] = [];
  let bytes = 0;
  const enc = new TextEncoder();
  for (const text of texts) {
    const clean = text.replace(/\n+/g, ' ');
    const size = enc.encode(clean).length + 1;
    if (current.length > 0 && (bytes + size > MYMEMORY_PACK_BYTES || current.length >= 8)) {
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

async function runMyMemory(target: string, texts: readonly string[], email?: string): Promise<string[]> {
  const groups = packForMyMemory(texts);
  const translatedGroups = await mapConcurrent(groups, 4, async (group) => {
    if (group.length === 1) return [await queryMyMemory(target, group[0], email)];
    const raw = await queryMyMemory(target, group.join('\n'), email);
    const lines = raw.split(/\r?\n/);
    if (lines.length === group.length) return lines.map((l, i) => polishTranslation(l, target) || group[i]);
    return mapConcurrent(group, 4, (item) => queryMyMemory(target, item, email));
  });
  return translatedGroups.flat();
}

export const onRequestPost = async ({ request, env }: Ctx): Promise<Response> => {
  let payload: { target?: unknown; texts?: unknown };
  try {
    payload = (await request.json()) as { target?: unknown; texts?: unknown };
  } catch {
    return json({ error: 'Invalid JSON body' }, 400);
  }

  const target = typeof payload.target === 'string' ? payload.target.trim().toLowerCase() : '';
  if (!SUPPORTED_TARGETS.has(target)) {
    return json({ error: 'Unsupported target language' }, 400);
  }

  if (!Array.isArray(payload.texts) || payload.texts.length === 0 || payload.texts.length > MAX_BATCH) {
    return json({ error: `Expected 1 to ${MAX_BATCH} texts` }, 400);
  }

  const texts = payload.texts.map((t) => (typeof t === 'string' ? t.slice(0, MAX_TEXT_LEN) : ''));

  const out = new Array<string>(texts.length);
  const missIndexes: number[] = [];
  const missTexts: string[] = [];
  for (let i = 0; i < texts.length; i++) {
    const hit = cacheGet(target, texts[i]);
    if (hit !== undefined) {
      out[i] = hit;
    } else {
      missIndexes.push(i);
      missTexts.push(texts[i]);
    }
  }
  if (missTexts.length === 0) return json({ translations: out, engine: 'cache' });

  try {
    let translated: string[];
    let engine: string;
    if (env.AI) {
      translated = await runWorkersM2m(env.AI, target, missTexts);
      engine = 'm2m100';
    } else if (env.LIBRETRANSLATE_URL) {
      translated = await runLibreTranslate(env.LIBRETRANSLATE_URL, target, missTexts, env.LIBRETRANSLATE_API_KEY);
      engine = 'libretranslate';
    } else {
      translated = await runMyMemory(target, missTexts, env.MYMEMORY_EMAIL);
      engine = 'mymemory';
    }
    for (let j = 0; j < missIndexes.length; j++) {
      const idx = missIndexes[j];
      const val = translated[j] ?? texts[idx];
      out[idx] = val;
      cacheSet(target, texts[idx], val);
    }
    return json({ translations: out, engine });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Translation service unavailable';
    return json({ error: message }, 503);
  }
};
