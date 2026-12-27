/**
 * Every English text a language pack must translate, gathered from the copy tables.
 * Headline phrasings come in groups that say the same thing: a pack needs at least one of each group, and Today only picks among those it has.
 */
import { STRINGS } from './strings';
import { LEDGER_COPY } from '../mobile/today/sections/ledgerCopy';
import { COPY as B_COPY } from '../mobile/today/sections/driverCopy';
import { COPY as C_COPY } from '../mobile/today/sections/guideCopy';
import { UCOPY } from '../mobile/today/sections/forYouCopy';
import { DAY_COPY } from '../mobile/today/day/copy';
import { PLAN_COPY } from '../mobile/today/day/planCopy';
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
import { STATION_COPY } from '../mobile/today/stationText';
import { FRESH_COPY } from '../mobile/today/freshCopy';
import { BEST_FACTS, WEEK_COPY } from '../mobile/trends/copy';

interface SourceCatalog {
  version: string;
  uniqueTexts: readonly string[];
  /** Texts every pack must have. */
  required: readonly string[];
  /** Interchangeable phrasings: one of each group is enough. */
  groups: readonly (readonly string[])[];
}

type EnRecord = Record<string, { en: string }>;

const TABLES: readonly EnRecord[] = [
  STRINGS,
  LEDGER_COPY,
  B_COPY,
  C_COPY,
  UCOPY,
  DAY_COPY,
  PLAN_COPY,
  CHART_COPY,
  ONB,
  ROUTE_COPY,
  ROUTES_COVERAGE_COPY,
  SEARCH_COPY,
  THEME_COPY,
  YOU_COPY,
  STATION_COPY,
  FRESH_COPY,
  BEST_FACTS,
  WEEK_COPY,
];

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
  const en = (list: readonly { en: string }[]) => list.map((e) => e.en);
  const required = [
    ...new Set([
      ...TABLES.flatMap((table) => en(Object.values(table))),
      ...en(WHEN_NOW),
      ...en(Object.values(WHEN_PART).flat()),
      ...en(Object.values(WHEN_STATIC)),
    ]),
  ];
  const groups = [LEAD_TEMPLATES, FOLLOW_TEMPLATES, ADVICE_TEMPLATES].flatMap(
    (templates) => Object.values(templates).map((list) => en(list)),
  );
  const uniqueTexts = [...new Set([...required, ...groups.flat()])];
  cached = { version: hashCatalog(uniqueTexts), uniqueTexts, required, groups };
  return cached;
}

/** What a pack still needs. A headline group with no phrasing at all is reported by its first one. */
export function missingTexts(
  entries: Readonly<Record<string, string>>,
): string[] {
  const { required, groups } = getSourceCatalog();
  return [
    ...required.filter((t) => !entries[t]),
    ...groups.filter((g) => !g.some((t) => entries[t])).map((g) => g[0]),
  ];
}

const placeholders = (text: string) =>
  (text.match(/\{\w+\}/g) ?? []).sort().join();
const stars = (text: string) => text.split('*').length;

/** Why a translation can't be used, or null when it is fine. */
export function packProblem(en: string, translated: string): string | null {
  if (!translated.trim()) return 'empty translation';
  if (placeholders(en) !== placeholders(translated))
    return 'placeholders differ';
  if (stars(en) !== stars(translated)) return 'emphasis marks differ';
  if (/[—–!！]/.test(translated)) return 'dash or exclamation mark';
  return null;
}
