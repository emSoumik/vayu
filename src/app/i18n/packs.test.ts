import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AVAILABLE_LANGS,
  BUILTIN_LANGS,
  dirFor,
  localeFor,
  normalizeLangCode,
  suggestedDownloadableLang,
} from './catalog';
import {
  downloadLanguageDetails,
  downloadLanguagePack,
  protectPlaceholders,
  restorePlaceholders,
} from './downloader';
import { simplifyForMt } from './mtSimplify';
import {
  getInstalledPack,
  isPackOutdated,
  listInstalledPacks,
  removeInstalledPack,
  resetPackCacheForTests,
  resolvePackEntry,
  saveInstalledPack,
  type LanguagePack,
} from './packs';
import { getSourceCatalog } from './sourceCatalog';
import {
  onRequestPost,
  polishTranslation,
} from '../../../functions/api/translate';
import { photonLang } from '../../../functions/api/places';
import { parseQuery } from '../lib/geo/placeIntent';
import { meetsMinQuery, rankPlaces } from '../lib/geo/search';
import { composeHeadline } from '../mobile/today/headline';
import {
  ADVICE_TEMPLATES,
  FOLLOW_TEMPLATES,
  LEAD_TEMPLATES,
  WHEN_NOW,
  WHEN_PART,
  WHEN_STATIC,
} from '../mobile/today/headline/copy';

describe('language catalog', () => {
  it('ships only English and Hindi as built-in defaults and offers regional Indian + global packs', () => {
    expect(BUILTIN_LANGS.map((l) => l.code)).toEqual(['en', 'hi']);
    const codes = AVAILABLE_LANGS.map((l) => l.code);
    expect(codes).toContain('kn');
    expect(codes).toContain('ta');
    expect(codes).toContain('te');
    expect(codes).toContain('bn');
    expect(codes).toContain('zh');
    expect(codes).toContain('ja');
  });

  it('normalizes legacy names, BCP-47 tags, and unknown values safely', () => {
    expect(normalizeLangCode('hindi')).toBe('hi');
    expect(normalizeLangCode('kannada')).toBe('kn');
    expect(normalizeLangCode('ja-JP')).toBe('ja');
    expect(normalizeLangCode('zh-CN')).toBe('zh');
    expect(normalizeLangCode('ta')).toBe('ta');
    expect(normalizeLangCode('unknown-xx')).toBe('en');
  });

  it('resolves Intl locales, RTL direction, and device language suggestions', () => {
    expect(localeFor('en')).toBe('en-IN');
    expect(localeFor('ja')).toBe('ja-JP');
    expect(localeFor('zh')).toBe('zh-CN');
    expect(dirFor('ar')).toBe('rtl');
    expect(dirFor('ur')).toBe('rtl');
    expect(dirFor('ja')).toBe('ltr');
    expect(suggestedDownloadableLang(['en-US', 'ja-JP'])?.code).toBe('ja');
    expect(suggestedDownloadableLang(['en-IN', 'hi-IN'])).toBeNull();
  });
});

describe('local language pack store', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetPackCacheForTests();
  });

  it('persists downloaded packs locally so they work offline after reload', () => {
    const ok = saveInstalledPack({
      code: 'ja',
      version: 'v1',
      source: 'edge',
      updatedAt: '2026-12-19T00:00:00Z',
      entries: {
        Today: '今日',
        'Good morning, {name}': 'おはようございます、{name}',
      },
    });
    expect(ok).toBe(true);
    expect(listInstalledPacks()).toHaveLength(1);

    // Simulate reload by clearing in-memory map while keeping localStorage intact.
    resetPackCacheForTests();
    const hydrated = getInstalledPack('ja');
    expect(hydrated?.entries.Today).toBe('今日');
    expect(resolvePackEntry({ en: 'Today', hi: 'आज' }, 'ja')).toBe('今日');
    expect(isPackOutdated(hydrated!, 'v2')).toBe(true);
    expect(isPackOutdated(hydrated!, 'v1')).toBe(false);

    removeInstalledPack('ja');
    expect(getInstalledPack('ja')).toBeNull();
    expect(listInstalledPacks()).toHaveLength(0);
  });
});

describe('placeholder protection', () => {
  it('preserves placeholders through translation and falls back when mangled', () => {
    const { masked, tokens } = protectPlaceholders(
      'Clean air in {place} at {time}.',
    );
    expect(masked).toBe('Clean air in [[0]] at [[1]].');
    expect(
      restorePlaceholders(
        '[[1]]に[[0]]の空気はきれいです。',
        tokens,
        'fallback',
      ),
    ).toBe('{time}に{place}の空気はきれいです。');
    expect(
      restorePlaceholders(
        'Broken string missing token',
        tokens,
        'Clean air in {place} at {time}.',
      ),
    ).toBe('Clean air in {place} at {time}.');
  });
});

describe('hybrid downloader', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetPackCacheForTests();
    delete (globalThis as { Translator?: unknown }).Translator;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete (globalThis as { Translator?: unknown }).Translator;
  });

  it('Tier 1: downloads a pre-built static pack and caches it locally', async () => {
    const catalog = getSourceCatalog();
    const entries: Record<string, string> = {};
    for (const t of catalog.uniqueTexts) entries[t] = `KN:${t}`;

    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.includes('/locales/kn.json')) {
          return new Response(
            JSON.stringify({ code: 'kn', version: catalog.version, entries }),
            { status: 200 },
          );
        }
        return new Response('', { status: 404 });
      }),
    );

    const progress: number[] = [];
    const res = await downloadLanguagePack('kn', {
      onProgress: (p) => progress.push(p),
    });
    expect(res.source).toBe('static');
    expect(progress[progress.length - 1]).toBe(100);
    expect(getInstalledPack('kn')?.entries.Today).toBe('KN:Today');
  });

  it('Tier 2: uses Chrome on-device Translator API for fast Stage 1 core pack and marks details pending', async () => {
    const fetchSpy = vi.fn(async () => new Response('', { status: 404 }));
    vi.stubGlobal('fetch', fetchSpy);
    (globalThis as { Translator?: unknown }).Translator = {
      availability: vi.fn(async () => 'readily'),
      create: vi.fn(async () => ({
        translate: async (text: string) => `KO:${text}`,
        destroy: vi.fn(),
      })),
    };

    const res = await downloadLanguagePack('ko');
    expect(res.source).toBe('browser');
    expect(res.needsDetails).toBe(true);
    expect(res.pack.stage).toBe('core');
    expect(getInstalledPack('ko')?.entries['Good morning, {name}']).toBe(
      'KO:Good morning, {name}',
    );

    const stage2 = await downloadLanguageDetails('ko');
    expect(stage2.needsDetails).toBe(false);
    expect(stage2.pack.stage).toBe('complete');
  });

  it('Stage 1b: loads instant core static pack for Japanese in one fetch, then completes details in background', async () => {
    const catalog = getSourceCatalog();
    const coreEntries: Record<string, string> = {};
    for (const t of catalog.coreTexts) coreEntries[t] = `JA_CORE:${t}`;

    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url.includes('/locales/ja.core.json')) {
          return new Response(
            JSON.stringify({
              code: 'ja',
              version: `${catalog.version}:core`,
              stage: 'core',
              entries: coreEntries,
            }),
            { status: 200 },
          );
        }
        const body = JSON.parse(String(init?.body)) as { texts: string[] };
        return new Response(
          JSON.stringify({ translations: body.texts.map((t) => `JA_BG:${t}`) }),
          { status: 200 },
        );
      }),
    );

    const fast = await downloadLanguagePack('ja');
    expect(fast.source).toBe('static');
    expect(fast.needsDetails).toBe(true);
    expect(fast.pack.stage).toBe('core');
    expect(getInstalledPack('ja')?.entries.Today).toBe('JA_CORE:Today');

    const full = await downloadLanguageDetails('ja');
    expect(full.needsDetails).toBe(false);
    expect(full.pack.stage).toBe('complete');
    expect(full.pack.version).toBe(catalog.version);
    expect(getInstalledPack('ja')?.entries[catalog.detailTexts[0]]).toBe(
      `JA_BG:${catalog.detailTexts[0]}`,
    );
  });

  it('Tier 3: falls back to /api/translate in parallel chunks and surfaces clear errors on failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url.includes('/locales/')) return new Response('', { status: 404 });
        const body = JSON.parse(String(init?.body)) as { texts: string[] };
        return new Response(
          JSON.stringify({
            translations: body.texts.map((t) => `FR:${t}`),
            engine: 'm2m100',
          }),
          { status: 200 },
        );
      }),
    );

    const res = await downloadLanguagePack('fr');
    expect(res.source).toBe('edge');
    expect(res.needsDetails).toBe(true);
    expect(getInstalledPack('fr')?.entries.Today).toBe('FR:Today');

    // Failure case must throw an explicit error rather than saving a partial broken pack.
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(JSON.stringify({ error: 'Offline' }), { status: 503 }),
      ),
    );
    await expect(downloadLanguagePack('de')).rejects.toThrow(/Offline/);
    expect(getInstalledPack('de')).toBeNull();
  });

  it('incremental update translates only newly missing strings', async () => {
    const catalog = getSourceCatalog();
    const partial: Record<string, string> = {};
    for (const t of catalog.uniqueTexts.slice(1)) partial[t] = `PT:${t}`;
    saveInstalledPack({
      code: 'pt',
      version: 'old-hash',
      source: 'edge',
      stage: 'core',
      updatedAt: '2026-12-01T00:00:00Z',
      entries: partial,
    });

    const sentCounts: number[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url.includes('/locales/')) return new Response('', { status: 404 });
        const body = JSON.parse(String(init?.body)) as { texts: string[] };
        sentCounts.push(body.texts.length);
        return new Response(
          JSON.stringify({
            translations: body.texts.map((t) => `PT_NEW:${t}`),
          }),
          { status: 200 },
        );
      }),
    );

    const res = await downloadLanguagePack('pt', { update: true });
    expect(sentCounts).toEqual([1]);
    expect(res.pack.version).toBe(catalog.version);
    expect(res.pack.stage).toBe('complete');
    expect(res.pack.entries[catalog.uniqueTexts[0]]).toBe(
      `PT_NEW:${catalog.uniqueTexts[0]}`,
    );
  });
});

describe('edge /api/translate function', () => {
  it('validates target language and batch bounds', async () => {
    const badLang = await onRequestPost({
      request: new Request('https://vayu.app/api/translate', {
        method: 'POST',
        body: JSON.stringify({ target: 'xx', texts: ['Hello'] }),
      }),
      env: {},
    });
    expect(badLang.status).toBe(400);

    const emptyBatch = await onRequestPost({
      request: new Request('https://vayu.app/api/translate', {
        method: 'POST',
        body: JSON.stringify({ target: 'ja', texts: [] }),
      }),
      env: {},
    });
    expect(emptyBatch.status).toBe(400);
  });

  it('uses Cloudflare Workers AI M2M100 when env.AI is bound and serves repeat hits from isolate cache', async () => {
    const run = vi.fn(
      async (_model: string, input: { text: string; target_lang: string }) => ({
        translated_text: `${input.target_lang}:${input.text}`,
      }),
    );
    const res = await onRequestPost({
      request: new Request('https://vayu.app/api/translate', {
        method: 'POST',
        body: JSON.stringify({ target: 'ja', texts: ['Today', 'Routes'] }),
      }),
      env: { AI: { run } },
    });
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      translations: string[];
      engine: string;
    };
    expect(data).toEqual({
      translations: ['ja:Today', 'ja:Routes'],
      engine: 'm2m100',
    });
    expect(run).toHaveBeenCalledTimes(2);

    // Second request hits isolate LRU cache with 0 AI calls.
    const cachedRes = await onRequestPost({
      request: new Request('https://vayu.app/api/translate', {
        method: 'POST',
        body: JSON.stringify({ target: 'ja', texts: ['Today', 'Routes'] }),
      }),
      env: { AI: { run } },
    });
    const cachedData = (await cachedRes.json()) as {
      translations: string[];
      engine: string;
    };
    expect(cachedData).toEqual({
      translations: ['ja:Today', 'ja:Routes'],
      engine: 'cache',
    });
    expect(run).toHaveBeenCalledTimes(2);
  });
});

describe('native-language city and place search', () => {
  it('allows 1-character CJK queries and recognizes Japanese, Chinese, and Tamil place intents', () => {
    expect(meetsMinQuery('駅')).toBe(true);
    expect(meetsMinQuery('a')).toBe(false);
    expect(parseQuery('渋谷駅')).toMatchObject({
      intent: { id: 'train' },
      rest: ['渋谷'],
    });
    expect(parseQuery('空港').intent?.id).toBe('airport');
    expect(parseQuery('地铁').intent?.id).toBe('metro');
    expect(parseQuery('மெட்ரோ').intent?.id).toBe('metro');
    expect(photonLang('fr')).toBe('fr');
    expect(photonLang('de')).toBe('de');
    expect(photonLang('ja')).toBe('default');
  });

  it('ranks cross-script native city names (Tokyo -> 東京) at tier 0 instead of demoting them', () => {
    const ranked = rankPlaces(
      [
        {
          id: '1',
          name: 'Tokyo Bay Park',
          area: 'Japan',
          latitude: 35.6,
          longitude: 139.8,
          kind: 'PRK',
        },
        {
          id: '2',
          name: '東京',
          area: '日本',
          latitude: 35.68,
          longitude: 139.76,
          kind: 'PPLC',
          population: 13_960_000,
        },
      ],
      'Tokyo',
    );
    expect(ranked[0].name).toBe('東京');
  });
});

describe('zero-LLM native quality safeguards', () => {
  it('simplifies idiomatic English before lightweight MT while keeping placeholder tokens intact', () => {
    expect(simplifyForMt('Crisp, clear air in [[0]] [[1]].')).toBe(
      'Very fresh, clear air in [[0]] [[1]].',
    );
    expect(simplifyForMt('Good evening to crack a window.')).toBe(
      'Good evening to open a window slightly.',
    );
    expect(simplifyForMt('A touch of haze in [[0]] [[1]].')).toBe(
      'Light haze in [[0]] [[1]].',
    );
    expect(simplifyForMt('Fresh air across [[0]] [[1]].')).toBe(
      'Fresh air across [[0]] [[1]].',
    );
  });

  it('polishes MT punctuation artifacts without introducing em dashes or exclamation marks', () => {
    expect(polishTranslation('Good air — enjoy outside!', 'es')).toBe(
      'Good air, enjoy outside',
    );
    expect(polishTranslation('今日は晴れ — 散歩に最適 !', 'ja')).toBe(
      '今日は晴れ、散歩に最適',
    );
    expect(
      polishTranslation('空気がきれいです 。  散歩にぴったり 。', 'ja'),
    ).toBe('空気がきれいです。散歩にぴったり。');
  });

  it('ships complete, placeholder-safe, dash-free native core packs for all 9 popular languages', () => {
    const coreLangs = AVAILABLE_LANGS.filter((l) => l.corePack).map(
      (l) => l.code,
    );
    expect(coreLangs).toEqual([
      'ta',
      'te',
      'bn',
      'mr',
      'zh',
      'ja',
      'ko',
      'es',
      'fr',
    ]);

    const catalog = getSourceCatalog();
    const whenRequired = [
      ...WHEN_NOW.map((w) => w.en),
      ...Object.values(WHEN_PART).flatMap((list) => list.map((w) => w.en)),
      ...Object.values(WHEN_STATIC).map((w) => w.en),
    ];
    const extractVars = (text: string) =>
      [...text.matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map((m) => m[1]).sort();

    for (const code of coreLangs) {
      const filePath = resolve(
        process.cwd(),
        'public/locales',
        `${code}.core.json`,
      );
      const pack = JSON.parse(readFileSync(filePath, 'utf8')) as LanguagePack;
      expect(pack.code, `${code}.core.json code`).toBe(code);
      expect(pack.stage, `${code}.core.json stage`).toBe('core');

      for (const [en, translated] of Object.entries(pack.entries)) {
        expect(
          translated.trim().length,
          `${code}: empty entry for "${en}"`,
        ).toBeGreaterThan(0);
        expect(translated, `${code}: em/en dash in "${en}"`).not.toMatch(
          /[—–]/,
        );
        expect(
          translated,
          `${code}: exclamation mark in "${en}"`,
        ).not.toContain('!');
        expect(
          extractVars(translated),
          `${code}: placeholder mismatch for "${en}"`,
        ).toEqual(extractVars(en));
      }

      for (const key of catalog.coreTexts) {
        expect(
          pack.entries[key],
          `${code}: missing coreText "${key}"`,
        ).toBeTruthy();
      }
      for (const key of whenRequired) {
        expect(
          pack.entries[key],
          `${code}: missing when phrase "${key}"`,
        ).toBeTruthy();
      }
      for (const [bucket, variants] of Object.entries(LEAD_TEMPLATES)) {
        expect(
          variants.some((v) => Boolean(pack.entries[v.en])),
          `${code}: missing LEAD_TEMPLATES.${bucket} native variant`,
        ).toBe(true);
      }
      for (const [bucket, variants] of Object.entries(FOLLOW_TEMPLATES)) {
        expect(
          variants.some((v) => Boolean(pack.entries[v.en])),
          `${code}: missing FOLLOW_TEMPLATES.${bucket} native variant`,
        ).toBe(true);
      }
      for (const [bucket, variants] of Object.entries(ADVICE_TEMPLATES)) {
        expect(
          variants.some((v) => Boolean(pack.entries[v.en])),
          `${code}: missing ADVICE_TEMPLATES.${bucket} native variant`,
        ).toBe(true);
      }
    }
  });

  it('prefers native-ready headline variants during Stage 1 so Today shows zero English leakage', () => {
    window.localStorage.clear();
    resetPackCacheForTests();
    const jaCore = JSON.parse(
      readFileSync(
        resolve(process.cwd(), 'public/locales/ja.core.json'),
        'utf8',
      ),
    ) as LanguagePack;
    saveInstalledPack(jaCore);

    const s = (key: string) => key;
    const hourLabel = (h: number) => `${h}時`;
    const sampleCases = [
      { aqi: 24, nowHour: 8, place: '渋谷' },
      { aqi: 72, nowHour: 14, place: '新宿' },
      { aqi: 128, nowHour: 18, place: '品川' },
      { aqi: 185, nowHour: 21, place: '横浜' },
    ];

    for (const c of sampleCases) {
      const composed = composeHeadline({
        aqi: c.aqi,
        scrub: null,
        nowHour: c.nowHour,
        place: c.place,
        ahead: [
          { hour: (c.nowHour + 2) % 24, aqi: c.aqi + 10, tomorrow: false },
        ],
        lang: 'ja',
        s: s as never,
        hourLabel,
      });
      expect(composed.lead).toContain(c.place);
      expect(composed.lead).not.toMatch(/[A-Za-z]{3,}/);
      if (composed.detail) expect(composed.detail).not.toMatch(/[A-Za-z]{3,}/);
      if (composed.advice) expect(composed.advice).not.toMatch(/[A-Za-z]{3,}/);
    }
  });
});
