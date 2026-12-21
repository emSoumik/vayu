/**
 * Collects the canonical English string catalog split into two priority tiers:
 *   - coreTexts (~85 strings): navigation, AQI bands, For You strip, You tab, and key controls
 *     so switching languages feels instant.
 *   - detailTexts (remaining ~620 strings): creative headline variants, pollutant notes, routes,
 *     trends, and sheets that install seamlessly in the background.
 */
import { STRINGS, type StringKey } from './strings';
import { LEDGER_COPY } from '../mobile/today/sections/ledgerCopy';
import { COPY as B_COPY } from '../mobile/today/sections/driverCopy';
import { COPY as C_COPY } from '../mobile/today/sections/guideCopy';
import { UCOPY } from '../mobile/today/sections/forYouCopy';
import { CHART_COPY } from '../mobile/chart/impl/copy';
import {
  ADVICE_TEMPLATES,
  FOLLOW_TEMPLATES,
  LEAD_TEMPLATES,
  WHEN_NOW,
  WHEN_PART,
  WHEN_STATIC,
} from '../mobile/today/headline/copy';
import { ONB } from '../mobile/onboarding/copy';
import { ROUTE_COPY } from '../mobile/routes/copy';
import { ROUTES_COVERAGE_COPY, SEARCH_COPY } from '../mobile/search/copy';
import { THEME_COPY } from '../mobile/themes/copy';
import { YOU_COPY } from '../mobile/you/copy';

export interface SourceCatalog {
  version: string;
  stringEntries: ReadonlyArray<readonly [StringKey, string]>;
  coreTexts: readonly string[];
  detailTexts: readonly string[];
  uniqueTexts: readonly string[];
}

const CORE_STRING_KEYS: readonly StringKey[] = [
  'tabToday',
  'tabRoutes',
  'tabTrends',
  'tabYou',
  'greetMorning',
  'greetAfternoon',
  'greetEvening',
  'greetNight',
  'aqiGood',
  'aqiModerate',
  'aqiSensitive',
  'aqiUnhealthy',
  'aqiVeryUnhealthy',
  'aqiHazardous',
  'now',
  'done',
  'cancel',
  'refresh',
  'loading',
  'setLanguage',
  'setUnits',
  'yoPlaces',
  'locAdd',
  'locChange',
  'locRemove',
  'myLocation',
  'kindHome',
  'kindWork',
  'kindCollege',
  'v3LangTitle',
  'v3Next',
  'v3OpenSky',
  'v4Back',
  'v3TrToday',
  'airNoValue',
  'hourNoData',
  'updatedWhen',
  'provModelled',
  'provCached',
  'provOffline',
  'provDemo',
];

const CORE_UCOPY_KEYS = [
  'walk',
  'windows',
  'mask',
  'sensitive',
  'vGood',
  'vEasy',
  'vAvoid',
  'vOpen',
  'vShut',
  'vNone',
  'vOptional',
  'vN95',
  'vFine',
  'vCare',
  'vStayIn',
  'today',
  'days3',
  'inAir',
  'more',
] as const;

const CORE_YOU_KEYS = [
  'edit',
  'defaultTag',
  'langSearch',
  'langClear',
  'langNone',
  'langAdd',
  'langManage',
  'langSuggested',
  'langInstalled',
  'langIndian',
  'langWorld',
  'langInstant',
  'langBuiltIn',
  'langOfflineReady',
  'langDownload',
  'langUpdate',
  'langUpdateReady',
  'langRemove',
  'langRetry',
  'langOfflineNote',
  'langBgDetails',
  'langFinishDetails',
  'greetMorning',
  'greetAfternoon',
  'greetEvening',
  'alertsWatch',
  'dataTitle',
] as const;

const CORE_LEDGER_KEYS = [
  'best',
  'phRange',
  'phNow',
  'phTomorrow',
  'none',
  'range3d',
] as const;

type EnRecord = Record<string, { en: string }>;

const EXTRA_TABLES: readonly EnRecord[] = [
  LEDGER_COPY,
  B_COPY,
  C_COPY,
  UCOPY,
  CHART_COPY,
  ONB,
  ROUTE_COPY,
  ROUTES_COVERAGE_COPY,
  SEARCH_COPY,
  THEME_COPY,
  YOU_COPY,
];

function headlineEnglish(): string[] {
  return [
    ...WHEN_NOW,
    ...Object.values(WHEN_PART).flat(),
    ...Object.values(WHEN_STATIC),
    ...Object.values(LEAD_TEMPLATES).flat(),
    ...Object.values(FOLLOW_TEMPLATES).flat(),
    ...Object.values(ADVICE_TEMPLATES).flat(),
  ].map((e) => e.en);
}

function hashCatalog(texts: readonly string[]): string {
  let h = 0x811c9dc5;
  for (const t of texts) {
    for (let i = 0; i < t.length; i++) {
      h ^= t.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    h ^= 0x1f;
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

let cached: SourceCatalog | null = null;

export function getSourceCatalog(): SourceCatalog {
  if (cached) return cached;
  const coreSet = new Set<string>();
  const coreTexts: string[] = [];
  const addCore = (text: string | undefined) => {
    if (!text || coreSet.has(text)) return;
    coreSet.add(text);
    coreTexts.push(text);
  };

  for (const k of CORE_STRING_KEYS) addCore(STRINGS[k]?.en);
  for (const k of CORE_UCOPY_KEYS) addCore(UCOPY[k]?.en);
  for (const k of CORE_YOU_KEYS) addCore((YOU_COPY as EnRecord)[k]?.en);
  for (const k of CORE_LEDGER_KEYS) addCore(LEDGER_COPY[k]?.en);

  const seen = new Set<string>(coreSet);
  const detailTexts: string[] = [];
  const addDetail = (text: string) => {
    if (!text || seen.has(text)) return;
    seen.add(text);
    detailTexts.push(text);
  };

  const stringEntries = (Object.keys(STRINGS) as StringKey[]).map((key) => {
    const en = STRINGS[key].en;
    addDetail(en);
    return [key, en] as const;
  });

  for (const table of EXTRA_TABLES) {
    for (const entry of Object.values(table)) addDetail(entry.en);
  }
  for (const text of headlineEnglish()) addDetail(text);

  const uniqueTexts = [...coreTexts, ...detailTexts];
  cached = {
    version: hashCatalog(uniqueTexts),
    stringEntries,
    coreTexts,
    detailTexts,
    uniqueTexts,
  };
  return cached;
}
