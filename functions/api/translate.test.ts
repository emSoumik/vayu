import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { onRequestPost, polishTranslation } from './translate';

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
        texts: ['batch-alpha-crlf', 'batch-beta-crlf', 'batch-gamma-crlf'],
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
      request: makeRequest({ target: 'fr', texts: ['unique-err-leak-check'] }),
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
      request: makeRequest({ target: 'es', texts: ['unique-quota-check'] }),
      env: {},
    });
    expect(res.status).toBe(429);
  });
});
