/**
 * Language catalog: English and Hindi ship built-in; regional Indian and popular world languages
 * can be downloaded as lightweight local packs and used offline.
 */

export type BuiltInLang = 'en' | 'hi';
export type Lang = string;

export type LangRegion = 'builtIn' | 'indian' | 'world';

export interface LangInfo {
  code: Lang;
  native: string;
  english: string;
  locale: string;
  dir: 'ltr' | 'rtl';
  region: LangRegion;
  builtIn?: boolean;
  /** True when a pre-built full pack ships under /locales/<code>.json. */
  staticPack?: boolean;
  /** True when an instant core UI pack ships under /locales/<code>.core.json. */
  corePack?: boolean;
  /** Optional Google Fonts family query for scripts that benefit from a webfont. */
  fontFamily?: string;
}

export interface BuiltInLangInfo extends LangInfo {
  code: BuiltInLang;
  region: 'builtIn';
  builtIn: true;
}

export const BUILTIN_LANGS: readonly BuiltInLangInfo[] = [
  {
    code: 'en',
    native: 'English',
    english: 'English',
    locale: 'en-IN',
    dir: 'ltr',
    region: 'builtIn',
    builtIn: true,
  },
  {
    code: 'hi',
    native: 'हिन्दी',
    english: 'Hindi',
    locale: 'hi-IN',
    dir: 'ltr',
    region: 'builtIn',
    builtIn: true,
    fontFamily: 'Noto+Sans+Devanagari:wght@400;500;600',
  },
];

export const AVAILABLE_LANGS: readonly LangInfo[] = [
  // Regional Indian languages
  {
    code: 'kn',
    native: 'ಕನ್ನಡ',
    english: 'Kannada',
    locale: 'kn-IN',
    dir: 'ltr',
    region: 'indian',
    staticPack: true,
    fontFamily: 'Noto+Sans+Kannada:wght@400;500;600',
  },
  {
    code: 'ta',
    native: 'தமிழ்',
    english: 'Tamil',
    locale: 'ta-IN',
    dir: 'ltr',
    region: 'indian',
    corePack: true,
    fontFamily: 'Noto+Sans+Tamil:wght@400;500;600',
  },
  {
    code: 'te',
    native: 'తెలుగు',
    english: 'Telugu',
    locale: 'te-IN',
    dir: 'ltr',
    region: 'indian',
    corePack: true,
    fontFamily: 'Noto+Sans+Telugu:wght@400;500;600',
  },
  {
    code: 'bn',
    native: 'বাংলা',
    english: 'Bengali',
    locale: 'bn-IN',
    dir: 'ltr',
    region: 'indian',
    corePack: true,
    fontFamily: 'Noto+Sans+Bengali:wght@400;500;600',
  },
  {
    code: 'mr',
    native: 'मराठी',
    english: 'Marathi',
    locale: 'mr-IN',
    dir: 'ltr',
    region: 'indian',
    corePack: true,
    fontFamily: 'Noto+Sans+Devanagari:wght@400;500;600',
  },
  {
    code: 'gu',
    native: 'ગુજરાતી',
    english: 'Gujarati',
    locale: 'gu-IN',
    dir: 'ltr',
    region: 'indian',
    fontFamily: 'Noto+Sans+Gujarati:wght@400;500;600',
  },
  {
    code: 'ml',
    native: 'മലയാളം',
    english: 'Malayalam',
    locale: 'ml-IN',
    dir: 'ltr',
    region: 'indian',
    fontFamily: 'Noto+Sans+Malayalam:wght@400;500;600',
  },
  {
    code: 'pa',
    native: 'ਪੰਜਾਬੀ',
    english: 'Punjabi',
    locale: 'pa-IN',
    dir: 'ltr',
    region: 'indian',
    fontFamily: 'Noto+Sans+Gurmukhi:wght@400;500;600',
  },
  {
    code: 'ur',
    native: 'اردو',
    english: 'Urdu',
    locale: 'ur-IN',
    dir: 'rtl',
    region: 'indian',
    fontFamily: 'Noto+Nastaliq+Urdu:wght@400;500;600',
  },
  // Popular global languages
  {
    code: 'zh',
    native: '中文',
    english: 'Chinese (Simplified)',
    locale: 'zh-CN',
    dir: 'ltr',
    region: 'world',
    corePack: true,
  },
  {
    code: 'ja',
    native: '日本語',
    english: 'Japanese',
    locale: 'ja-JP',
    dir: 'ltr',
    region: 'world',
    corePack: true,
  },
  {
    code: 'ko',
    native: '한국어',
    english: 'Korean',
    locale: 'ko-KR',
    dir: 'ltr',
    region: 'world',
    corePack: true,
  },
  {
    code: 'es',
    native: 'Español',
    english: 'Spanish',
    locale: 'es-ES',
    dir: 'ltr',
    region: 'world',
    corePack: true,
  },
  {
    code: 'fr',
    native: 'Français',
    english: 'French',
    locale: 'fr-FR',
    dir: 'ltr',
    region: 'world',
    corePack: true,
  },
  {
    code: 'de',
    native: 'Deutsch',
    english: 'German',
    locale: 'de-DE',
    dir: 'ltr',
    region: 'world',
  },
  {
    code: 'pt',
    native: 'Português',
    english: 'Portuguese',
    locale: 'pt-BR',
    dir: 'ltr',
    region: 'world',
  },
  {
    code: 'ar',
    native: 'العربية',
    english: 'Arabic',
    locale: 'ar',
    dir: 'rtl',
    region: 'world',
    fontFamily: 'Noto+Sans+Arabic:wght@400;500;600',
  },
  {
    code: 'id',
    native: 'Bahasa Indonesia',
    english: 'Indonesian',
    locale: 'id-ID',
    dir: 'ltr',
    region: 'world',
  },
  {
    code: 'vi',
    native: 'Tiếng Việt',
    english: 'Vietnamese',
    locale: 'vi-VN',
    dir: 'ltr',
    region: 'world',
  },
  {
    code: 'ru',
    native: 'Русский',
    english: 'Russian',
    locale: 'ru-RU',
    dir: 'ltr',
    region: 'world',
  },
];

export const ALL_LANGS: readonly LangInfo[] = [
  ...BUILTIN_LANGS,
  ...AVAILABLE_LANGS,
];

const BY_CODE = new Map<string, LangInfo>(ALL_LANGS.map((l) => [l.code, l]));

export function isBuiltInLang(code: string): code is BuiltInLang {
  return code === 'en' || code === 'hi';
}

export function langInfo(code: string): LangInfo | undefined {
  return BY_CODE.get(code);
}

export function localeFor(lang: Lang): string {
  return BY_CODE.get(lang)?.locale ?? (lang || 'en-IN');
}

export function dirFor(lang: Lang): 'ltr' | 'rtl' {
  return BY_CODE.get(lang)?.dir ?? 'ltr';
}

const LEGACY_NAMES: Record<string, Lang> = {
  english: 'en',
  hindi: 'hi',
  kannada: 'kn',
};

export function normalizeLangCode(value: unknown): Lang {
  if (typeof value !== 'string') return 'en';
  const raw = value.trim().toLowerCase();
  if (!raw) return 'en';
  if (raw in LEGACY_NAMES) return LEGACY_NAMES[raw];
  if (BY_CODE.has(raw)) return raw;
  const base = raw.split('-')[0];
  if (BY_CODE.has(base)) return base;
  return 'en';
}

/** Returns the first downloadable language matching the browser's preferred locales, if any. */
export function suggestedDownloadableLang(
  navigatorLangs?: readonly string[],
): LangInfo | null {
  const list =
    navigatorLangs ??
    (typeof navigator !== 'undefined'
      ? navigator.languages?.length
        ? navigator.languages
        : navigator.language
          ? [navigator.language]
          : []
      : []);
  for (const tag of list) {
    const code = normalizeLangCode(tag);
    const info = BY_CODE.get(code);
    if (info && !info.builtIn) return info;
  }
  return null;
}
