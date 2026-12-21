import type { Lang } from '../../i18n/strings';
import { aliasQueries } from './aliases';
import type { PlaceCategory } from './photon';

export interface GeoPlace {
  id: string;
  name: string;
  /** Second line for a result row: "Region, Country" ("Karnataka, India"; the region is dropped when it only repeats the name). */
  area: string;
  latitude: number;
  longitude: number;
  kind?: string;
  /** Admin region (Open-Meteo admin1), e.g. "Karnataka". */
  region?: string;
  /** Country name in the search language. */
  country?: string;
  /** ISO 3166-1 alpha-2, upper case. */
  countryCode?: string;
  /** IANA zone of the place, e.g. "Europe/London". */
  timeZone?: string;
  population?: number;
  /** What kind of place a "search any place" row is (station, restaurant, street...); absent on city rows. */
  category?: PlaceCategory;
}

export const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
export const MIN_QUERY_LENGTH = 2;
/** Rows shown at most. */
export const MAX_RESULTS = 10;
/** Rows requested: asking for more than we show leaves room to drop duplicates and non-settlements. */
const REQUEST_COUNT = 20;
/** At most this many non-settlement rows (peaks, parks, heliports) trail the settlements. */
const MAX_NON_SETTLEMENTS = 2;
/** A home-country row may jump ahead of foreign rows that are less than this many times bigger. */
const HOME_POPULATION_RATIO = 10;
/** A non-matching row this big is still treated as a real alternate-name hit (Bombay -> Mumbai). */
const NOTABLE_POPULATION = 100_000;

interface RawRow {
  id?: unknown;
  name?: unknown;
  admin1?: unknown;
  country?: unknown;
  country_code?: unknown;
  timezone?: unknown;
  population?: unknown;
  latitude?: unknown;
  longitude?: unknown;
  feature_code?: unknown;
}

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() ? value.trim() : undefined;

/** Lower case, accents stripped, spaces collapsed: what two spellings are compared by. */
export function normaliseText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Turns the raw Open-Meteo response into valid GeoPlace rows, dropping bad ones. */
export function normaliseGeoResults(payload: unknown): GeoPlace[] {
  const rows = (payload as { results?: unknown } | null)?.results;
  if (!Array.isArray(rows)) return [];
  const out: GeoPlace[] = [];
  for (const row of rows as RawRow[]) {
    if (!row || typeof row.name !== 'string' || !row.name.trim()) continue;
    const latitude = Number(row.latitude);
    const longitude = Number(row.longitude);
    if (
      typeof row.latitude !== 'number' ||
      typeof row.longitude !== 'number' ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180
    )
      continue;
    const name = row.name.trim();
    const region = text(row.admin1);
    const country = text(row.country);
    const countryCode = text(row.country_code)?.toUpperCase();
    const population = Number(row.population);
    const timeZone = text(row.timezone);
    const place: GeoPlace = {
      id:
        typeof row.id === 'number' || typeof row.id === 'string'
          ? String(row.id)
          : `${latitude.toFixed(3)},${longitude.toFixed(3)}`,
      name,
      area: [
        region && normaliseText(region) !== normaliseText(name)
          ? region
          : undefined,
        country,
      ]
        .filter(Boolean)
        .join(', '),
      latitude,
      longitude,
      kind: typeof row.feature_code === 'string' ? row.feature_code : undefined,
    };
    if (region) place.region = region;
    if (country) place.country = country;
    if (countryCode) place.countryCode = countryCode;
    if (timeZone) place.timeZone = timeZone;
    if (Number.isFinite(population) && population > 0)
      place.population = population;
    out.push(place);
  }
  return out;
}

/** Towns, cities, capitals and neighbourhoods: what a person means by "a place". */
export const isSettlement = (place: Pick<GeoPlace, 'kind'>): boolean =>
  /^PPL/.test(place.kind ?? '');

type Script =
  | 'latin'
  | 'devanagari'
  | 'kannada'
  | 'indic'
  | 'cjk'
  | 'arabic'
  | 'cyrillic'
  | 'other';

const CJK_RE = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af]/;

/** True when query contains CJK characters (where a single character can name a place or station). */
export const hasCjk = (value: string): boolean => CJK_RE.test(value);

/** Minimum query length: 1 for CJK ideographs/kana, 2 for alphabetic/Indic scripts. */
export const meetsMinQuery = (value: string): boolean => {
  const len = value.trim().length;
  return len >= MIN_QUERY_LENGTH || (len >= 1 && hasCjk(value));
};

const scriptOf = (value: string): Script => {
  for (const ch of value) {
    const c = ch.codePointAt(0) ?? 0;
    if (c >= 0x0900 && c <= 0x097f) return 'devanagari';
    if (c >= 0x0c80 && c <= 0x0cff) return 'kannada';
    if (c >= 0x0980 && c <= 0x0d7f && !(c >= 0x0c80 && c <= 0x0cff))
      return 'indic';
    if (
      (c >= 0x3040 && c <= 0x30ff) ||
      (c >= 0x3400 && c <= 0x4dbf) ||
      (c >= 0x4e00 && c <= 0x9fff) ||
      (c >= 0xac00 && c <= 0xd7af)
    )
      return 'cjk';
    if (c >= 0x0600 && c <= 0x06ff) return 'arabic';
    if (c >= 0x0400 && c <= 0x04ff) return 'cyrillic';
    if (/\p{Script=Latin}/u.test(ch)) return 'latin';
  }
  return 'other';
};

/** True when the text is written in Devanagari or Kannada. */
export const isIndicScript = (value: string): boolean => {
  const s = scriptOf(value);
  return s === 'devanagari' || s === 'kannada';
};

/**
 * 0 = name starts with the query, 1 = contains it, 2 = no textual link and not a notable place.
 * A name in another script than the query ("लंदन" for "London") is the geocoder's own translation of a match: it counts as 0.
 */
function textTier(query: string, place: GeoPlace): 0 | 1 | 2 {
  const q = normaliseText(query);
  const n = normaliseText(place.name);
  if (scriptOf(q) !== scriptOf(n)) return 0;
  if (n.startsWith(q)) return 0;
  if (n.includes(q)) return 1;
  return (place.population ?? 0) >= NOTABLE_POPULATION ? 1 : 2;
}

/** Same name, same country, within ~0.1 degree: the geocoder lists one town twice (city and its admin seat). */
export function dedupePlaces(rows: GeoPlace[]): GeoPlace[] {
  const buckets = new Map<string, GeoPlace[]>();
  const out: GeoPlace[] = [];
  for (const row of rows) {
    const key = `${normaliseText(row.name)}|${row.countryCode ?? ''}`;
    const list = buckets.get(key);
    if (
      list?.some(
        (o) =>
          Math.abs(o.latitude - row.latitude) < 0.1 &&
          Math.abs(o.longitude - row.longitude) < 0.1,
      )
    ) {
      continue;
    }
    if (list) list.push(row);
    else buckets.set(key, [row]);
    out.push(row);
  }
  return out;
}

/**
 * Settlements first, then closest text match, each group in the geocoder's own order. Home-country rows
 * then step ahead of foreign rows in the same group, unless the foreign row is far bigger (London, UK
 * stays above London, Ohio even for an American). Non-settlements are capped so peaks and heliports do
 * not fill the list.
 */
export function rankPlaces(
  rows: GeoPlace[],
  query: string,
  opts: { home?: string; limit?: number } = {},
): GeoPlace[] {
  const unique = dedupePlaces(rows);
  const keyed = unique
    .map((place, index) => ({
      place,
      index,
      tier: (isSettlement(place) ? 0 : 3) + textTier(query, place),
    }))
    .sort((a, b) => a.tier - b.tier || a.index - b.index);
  const hasSettlement = keyed.some((k) => k.tier < 3);
  let trailing = 0;
  const kept = keyed.filter((k) => {
    if (!hasSettlement || k.tier < 3) return true;
    trailing += 1;
    return trailing <= MAX_NON_SETTLEMENTS;
  });
  const home = opts.home?.toUpperCase();
  if (home) {
    for (let i = 1; i < kept.length; i += 1) {
      if (kept[i].place.countryCode !== home) continue;
      const size = Math.max(kept[i].place.population ?? 0, 1000);
      let j = i;
      while (
        j > 0 &&
        kept[j - 1].tier === kept[i].tier &&
        kept[j - 1].place.countryCode !== home &&
        (kept[j - 1].place.population ?? 0) <= HOME_POPULATION_RATIO * size
      )
        j -= 1;
      if (j < i) kept.splice(j, 0, ...kept.splice(i, 1));
    }
  }
  return kept.map((k) => k.place).slice(0, opts.limit ?? MAX_RESULTS);
}

export interface SearchOptions {
  signal?: AbortSignal;
  fetch?: typeof fetch;
  /** Names come back in this language (Hindi and Kannada have local names for most cities). Default English. */
  lang?: Lang;
  /** ISO country code of the visitor: rows from there rank first, nothing is hidden. */
  home?: string;
}

const CACHE_MS = 5 * 60_000;
const MAX_SEARCH_CACHE = 64;
const cache = new Map<string, { at: number; rows: GeoPlace[] }>();
/** Test hook. */
export function clearSearchCache(): void {
  cache.clear();
}

async function fetchRows(
  name: string,
  lang: Lang,
  opts: SearchOptions,
): Promise<GeoPlace[]> {
  const key = `${lang}|${normaliseText(name)}`;
  const cached = opts.fetch ? undefined : cache.get(key);
  if (cached) {
    if (Date.now() - cached.at < CACHE_MS) return cached.rows;
    cache.delete(key);
  }
  const doFetch = opts.fetch ?? fetch;
  const url = `${GEOCODING_URL}?name=${encodeURIComponent(name)}&count=${REQUEST_COUNT}&language=${lang}&format=json`;
  const res = await doFetch(url, { signal: opts.signal });
  if (!res.ok) throw new Error(`City search failed (${res.status}).`);
  const rows = normaliseGeoResults(await res.json());
  if (!opts.fetch) {
    if (cache.size >= MAX_SEARCH_CACHE && !cache.has(key)) {
      const oldest = cache.keys().next().value;
      if (oldest !== undefined) cache.delete(oldest);
    }
    cache.set(key, { at: Date.now(), rows });
  }
  return rows;
}

/**
 * Worldwide place search. The geocoder only matches whole names, so a Hindi or Kannada spelling it does not
 * know (it files Bengaluru under "बंगलौर") is retried through a short list of well-known Indian cities.
 */
export async function searchPlaces(
  query: string,
  opts: SearchOptions = {},
): Promise<GeoPlace[]> {
  const q = query.trim();
  if (!meetsMinQuery(q)) return [];
  const lang = opts.lang ?? 'en';
  let rows = await fetchRows(q, lang, opts);
  if (isIndicScript(q) && !rows.some(isSettlement)) {
    const extra = await Promise.all(
      aliasQueries(q).map((name) =>
        fetchRows(name, lang, opts).catch(() => [] as GeoPlace[]),
      ),
    );
    rows = [...rows, ...extra.flat()];
  }
  return rankPlaces(rows, q, { home: opts.home });
}
