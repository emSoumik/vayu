import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AVAILABLE_LANGS,
  BUILTIN_LANGS,
  HIDDEN_LANGS,
  dirFor,
  localeFor,
  normalizeLangCode,
  suggestedDownloadableLang,
} from './catalog';
import { downloadLanguagePack } from './downloader';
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
import { getSourceCatalog, missingTexts, packProblem } from './sourceCatalog';
import { photonLang } from '../../../functions/api/places';
import { parseQuery } from '../lib/geo/placeIntent';
import { meetsMinQuery, rankPlaces } from '../lib/geo/search';
import { composeHeadline } from '../mobile/today/headline';

describe('language catalog', () => {
  it('ships only English and Hindi as built-in defaults and offers regional Indian + global packs', () => {
    expect(BUILTIN_LANGS.map((l) => l.code)).toEqual(['en', 'hi']);
    const codes = AVAILABLE_LANGS.map((l) => l.code);
    expect(codes).toContain('ta');
    expect(codes).toContain('te');
    expect(codes).toContain('bn');
    expect(codes).toContain('zh');
    expect(codes).toContain('ja');
  });

  it('normalizes legacy names, BCP-47 tags, and unknown values safely', () => {
    expect(normalizeLangCode('hindi')).toBe('hi');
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

describe('language download', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetPackCacheForTests();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('installs a language from its one static file', async () => {
    const fetchSpy = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            code: 'ja',
            version: 'v1',
            entries: { Today: '今日' },
          }),
        ),
    );
    vi.stubGlobal('fetch', fetchSpy);

    await downloadLanguagePack('ja');
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledWith(
      '/locales/ja.json',
      expect.anything(),
    );
    expect(getInstalledPack('ja')?.entries.Today).toBe('今日');
  });

  it('saves nothing when the file is missing or is not a pack', async () => {
    for (const body of [
      new Response('', { status: 404 }),
      new Response('<!doctype html>'),
      new Response('{}'),
    ]) {
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => body),
      );
      await expect(downloadLanguagePack('ja')).rejects.toThrow();
      expect(getInstalledPack('ja')).toBeNull();
    }
  });

  it('refuses a hidden language, but keeps one that is already installed', async () => {
    const hidden = HIDDEN_LANGS[0].code;
    await expect(downloadLanguagePack(hidden)).rejects.toThrow('Unsupported');

    const pack: LanguagePack = {
      code: hidden,
      version: 'old',
      source: 'edge',
      updatedAt: '2026-12-01T00:00:00Z',
      entries: { Today: 'X' },
    };
    saveInstalledPack(pack);
    expect(normalizeLangCode(hidden)).toBe(hidden);
    expect(resolvePackEntry({ en: 'Today' }, hidden)).toBe('X');
    expect(isPackOutdated(pack, 'new')).toBe(false);
  });
});

describe('language packs in public/locales', () => {
  const read = (code: string) =>
    JSON.parse(
      readFileSync(
        resolve(process.cwd(), 'public/locales', `${code}.json`),
        'utf8',
      ),
    ) as LanguagePack;

  // Failing here means the English copy changed: run `npm run locales` to see what each pack needs.
  it.each(AVAILABLE_LANGS.map((l) => l.code))(
    '%s has every text, with its placeholders',
    (code) => {
      const pack = read(code);
      expect(pack.code).toBe(code);
      expect(missingTexts(pack.entries)).toEqual([]);
      expect(
        Object.entries(pack.entries).flatMap(([en, translated]) => {
          const problem = packProblem(en, translated);
          return problem ? [`${problem}: ${en}`] : [];
        }),
      ).toEqual([]);
      expect(pack.version).toBe(getSourceCatalog().version);
    },
  );

  it("writes Today's headline without any English", () => {
    window.localStorage.clear();
    resetPackCacheForTests();
    saveInstalledPack(read('ja'));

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
