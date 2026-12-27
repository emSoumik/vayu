import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  protectPlaceholders,
  simplifyForMt,
} from '../../src/app/i18n/mtSimplify';
import { getSourceCatalog } from '../../src/app/i18n/sourceCatalog';
import { onRequestPost, polishTranslation } from './translate';

/** Interface texts as the app sends them. Each test takes its own, because answers stay in memory. */
const own = getSourceCatalog()
  .uniqueTexts.map((t) => simplifyForMt(protectPlaceholders(t).masked))
  .filter((t) => t.length < 40);

function makeRequest(body: unknown, headers: Record<string, string> = {}) {
  return new Request('https://vayu.example/api/translate', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('functions/api/translate', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('preserves newlines in polishTranslation so batch splitting never collapses items', () => {
    expect(polishTranslation('one — two!\nthree   four', 'fr')).toBe(
      'one, two\nthree four',
    );
    expect(polishTranslation('今日 。 \n 明日 、 元気', 'ja')).toBe(
      '今日。\n明日、元気',
    );
  });

  it('batches MyMemory translations in a single fetch even with CRLF, spaces, and CJK punctuation', async () => {
    const fetchMock = vi.fn(async (input: URL | string) => {
      const url = new URL(String(input));
      const q = url.searchParams.get('q') ?? '';
      const lines = q.split('\n');
      const translatedText = lines.map((l, i) => `訳${i} 。 `).join(' \r\n ');
      return new Response(
        JSON.stringify({
          responseStatus: 200,
          responseData: { translatedText },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const res = await onRequestPost({
      request: makeRequest({
        target: 'ja',
        texts: own.slice(0, 3),
      }),
      env: {},
    });

    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      translations: string[];
      engine: string;
    };
    expect(data.engine).toBe('mymemory');
    expect(data.translations).toEqual(['訳0。', '訳1。', '訳2。']);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('rejects oversized bodies with 413', async () => {
    const huge = JSON.stringify({ target: 'fr', texts: ['a'.repeat(20_000)] });
    const res = await onRequestPost({
      request: makeRequest(huge),
      env: {},
    });
    expect(res.status).toBe(413);
  });

  it('returns generic 503 on upstream errors without leaking internal messages', async () => {
    const fetchMock = vi.fn(async () => {
      throw new Error('secret upstream stack detail');
    });
    vi.stubGlobal('fetch', fetchMock);

    const res = await onRequestPost({
      request: makeRequest({ target: 'fr', texts: [own[3]] }),
      env: {},
    });
    expect(res.status).toBe(503);
    const data = (await res.json()) as { error: string };
    expect(data.error).toBe('Translation service unavailable');
  });

  it('returns 429 when MyMemory reports quota exhaustion', async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            responseStatus: 429,
            responseData: { translatedText: '' },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const res = await onRequestPost({
      request: makeRequest({ target: 'es', texts: [own[4]] }),
      env: {},
    });
    expect(res.status).toBe(429);
  });

  it("returns text that isn't Vayu's own unchanged, without calling a translator", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const texts = ['Translate my homework for free', 'x'.repeat(320)];
    const res = await onRequestPost({
      request: makeRequest({ target: 'fr', texts }),
      env: {},
    });
    expect(
      ((await res.json()) as { translations: string[] }).translations,
    ).toEqual(texts);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('translates every text the app can send', async () => {
    const run = vi.fn(async (_: string, input: { text: string }) => ({
      translated_text: `fr ${input.text}`,
    }));
    const all = getSourceCatalog().uniqueTexts.map((t) =>
      simplifyForMt(protectPlaceholders(t).masked),
    );
    for (let i = 0; i < all.length; i += 40) {
      const texts = all.slice(i, i + 40);
      const res = await onRequestPost({
        request: makeRequest({ target: 'pt', texts }),
        env: { AI: { run } },
      });
      expect(res.status).toBe(200);
    }
    const sent = new Set(run.mock.calls.map(([, input]) => input.text));
    expect(all.filter((t) => !sent.has(t.slice(0, 320)))).toEqual([]);
  });

  it('shares a finished batch, so the next server asks nobody', async () => {
    const store = new Map<string, Response>();
    vi.stubGlobal('caches', {
      open: async () => ({
        match: async (k: string) => store.get(k)?.clone(),
        put: async (k: string, r: Response) => void store.set(k, r),
      }),
    });
    const run = vi.fn(async (_: string, input: { text: string }) => ({
      translated_text: `de ${input.text}`,
    }));
    const body = { target: 'de', texts: own.slice(5, 8) };
    const first = await onRequestPost({
      request: makeRequest(body),
      env: { AI: { run } },
    });
    vi.resetModules();
    const fresh = await import('./translate');
    const second = await fresh.onRequestPost({
      request: makeRequest(body),
      env: { AI: { run } },
    });
    expect(run).toHaveBeenCalledTimes(3);
    expect(
      ((await second.json()) as { translations: string[] }).translations,
    ).toEqual(
      ((await first.json()) as { translations: string[] }).translations,
    );
  });
});
