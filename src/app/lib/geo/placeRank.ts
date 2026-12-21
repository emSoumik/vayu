/**
 * Ranking for "search any place" (Routes): nearest-first tiers for a bare category word ("metro"), text match for a
 * name ("metro indiranagar"), and the visitor's own habits on top (places picked again and again). Pure: no network,
 * no storage, no clock (callers pass `now`). Shared by /api/places (tiers, text) and the app (affinity).
 */
import { distanceKm } from './distance';
import type { PlaceCategory } from './photon';
import {
  inMetroCity,
  isCategoryWord,
  nextMetroCity,
  parseQuery,
  tokensOf,
  type ParsedQuery,
  type PlaceIntent,
} from './placeIntent';

export interface RankablePlace {
  id: string;
  name: string;
  area: string;
  latitude: number;
  longitude: number;
  category?: PlaceCategory;
}

type Point = { latitude: number; longitude: number };

/** Two rows of one kind this close are one place (OSM maps a metro station as a node and as its building). */
export const SAME_SPOT_KM = 0.15;
/** "Nearby" for a named query: a bare "Truffles" means the one in your city. */
const NEAR_KM = 75;
/** Your own city for a category query; a category that reaches further (airports) widens it. */
const LOCAL_KM = 25;
/** Rows within this of a farther row's nearest member are the same far city. */
const CLUSTER_KM = 25;
/** Slots kept for the next city after your own, when there is one. */
const FAR_SLOTS = 2;
/** A far city never fills more than this many rows. */
const PER_FAR_CITY = 4;
/** With this many nearby rows for a named query, the rest of the world is a short tail of FAR_TAIL rows. */
const NEAR_ENOUGH = 3;
const FAR_TAIL = 2;

const km = (a: Point, b: Point) => distanceKm(a, b);

/** Drops repeats: the same id, or a row of the same category within SAME_SPOT_KM of one already kept. Keeps the first. */
export function dedupeNearby<T extends RankablePlace>(rows: readonly T[]): T[] {
  const out: T[] = [];
  for (const row of rows) {
    if (
      out.some(
        (o) =>
          o.id === row.id ||
          (o.category === row.category && km(o, row) <= SAME_SPOT_KM),
      )
    )
      continue;
    out.push(row);
  }
  return out;
}

/** How well one typed word matches a list of words: 1 whole word, 0.85 start of a word, 0.5 inside one. */
function wordScore(t: string, words: string[]): number {
  let best = 0;
  for (const w of words) {
    if (w === t) return 1;
    if (w.startsWith(t)) best = Math.max(best, 0.85);
    else if (t.length >= 3 && w.includes(t)) best = Math.max(best, 0.5);
  }
  // "indiranagar" typed, "Indira Nagar" on the map.
  const joined = words.join('');
  if (t.length >= 4 && words.length > 1 && joined.includes(t))
    best = Math.max(best, joined.startsWith(t) ? 0.85 : 0.6);
  return best;
}

/**
 * 0..1: the mean, over the typed words, of the best match in the name (full weight), the first area segment (0.6), or,
 * for the category words of the query, the row being of that category (0.9).
 */
export function textScore(parsed: ParsedQuery, place: RankablePlace): number {
  const words = [...parsed.rest, ...parsed.categoryWords];
  if (!words.length) return 0;
  const name = tokensOf(place.name);
  const area = tokensOf(place.area.split(',')[0] ?? '');
  const ofKind =
    !!parsed.intent &&
    !!place.category &&
    place.category !== 'place' &&
    parsed.intent.categories.includes(place.category);
  let sum = 0;
  for (const t of words) {
    const category = ofKind && parsed.categoryWords.includes(t) ? 0.9 : 0;
    sum += Math.max(wordScore(t, name), 0.6 * wordScore(t, area), category);
  }
  return sum / words.length;
}

const bucket = (score: number) =>
  score >= 0.95 ? 3 : score >= 0.75 ? 2 : score >= 0.45 ? 1 : 0;

/**
 * A named query: text match first (in coarse buckets, so near-ties do not reorder), then nearby before far, then
 * nearest first among real matches (Photon's own order when nothing matches as text, e.g. a Hindi query over English names).
 */
export function rankNamed<T extends RankablePlace>(
  rows: readonly T[],
  query: string | ParsedQuery,
  here: Point | null,
  limit = 8,
): T[] {
  const parsed = typeof query === 'string' ? parseQuery(query) : query;
  const distByRow = new Map<T, number>();
  const keyed = rows.map((row, index) => {
    const b = bucket(textScore(parsed, row));
    const d = here ? km(here, row) : null;
    if (d != null) distByRow.set(row, d);
    return { row, index, b, d, near: d != null && d <= NEAR_KM };
  });
  keyed.sort(
    (x, y) =>
      y.b - x.b ||
      Number(y.near) - Number(x.near) ||
      (x.near && y.near && x.b > 0 ? (x.d ?? 0) - (y.d ?? 0) : 0) ||
      x.index - y.index,
  );
  const unique = dedupeNearby(keyed.map((k) => k.row));
  if (!here) return unique.slice(0, limit);
  const nearCount = unique.filter(
    (r) => (distByRow.get(r) ?? Infinity) <= NEAR_KM,
  ).length;
  let far = 0;
  return unique
    .filter(
      (r) =>
        (distByRow.get(r) ?? Infinity) <= NEAR_KM ||
        nearCount < NEAR_ENOUGH ||
        (far += 1) <= FAR_TAIL,
    )
    .slice(0, limit);
}

/**
 * A bare category word ("metro", "atm"): nearest first. Tier 0 is your own city (within LOCAL_KM, or the category's
 * reach); then farther rows grouped into cities by distance (not by Photon's city name, which spells one city five
 * ways), nearest city first. The next city keeps FAR_SLOTS rows, and no far city fills more than PER_FAR_CITY.
 * Rows the category word usually does not mean (intent.demote) go last within their city. For "metro" in a town without
 * one (Mysuru), the nearby stations are mainline: the next metro city comes first.
 */
export function rankNearest<T extends RankablePlace>(
  rows: readonly T[],
  intent: PlaceIntent,
  here: Point,
  limit = 8,
): T[] {
  const ofKind = dedupeNearby(
    rows.filter((r) => !!r.category && intent.categories.includes(r.category)),
  );
  if (!ofKind.length)
    return rankNamed(rows, parseQuery(intent.text), here, limit);
  const distByRow = new Map<T, number>();
  for (const row of ofKind) distByRow.set(row, km(here, row));
  const order = (list: T[]) =>
    list
      .map((row) => ({
        row,
        d: distByRow.get(row) ?? Infinity,
        demoted: !!intent.demote?.test(row.name),
      }))
      .sort((a, b) => Number(a.demoted) - Number(b.demoted) || a.d - b.d)
      .map((k) => k.row);
  const reach = Math.max(LOCAL_KM, intent.radiusKm);
  const byDistance = [...ofKind].sort(
    (a, b) => (distByRow.get(a) ?? Infinity) - (distByRow.get(b) ?? Infinity),
  );
  const local = order(
    byDistance.filter((r) => (distByRow.get(r) ?? Infinity) <= reach),
  );
  const clusters: { seed: T; rows: T[] }[] = [];
  for (const row of byDistance) {
    if ((distByRow.get(row) ?? Infinity) <= reach) continue;
    const home = clusters.find((c) => km(c.seed, row) <= CLUSTER_KM);
    if (home) home.rows.push(row);
    else clusters.push({ seed: row, rows: [row] });
  }
  const farCount = clusters.reduce((n, c) => n + c.rows.length, 0);
  const noMetroHere =
    !!intent.nextCity &&
    farCount > 0 &&
    !inMetroCity(here) &&
    !!nextMetroCity(here);
  const out = noMetroHere
    ? []
    : local.slice(0, limit - Math.min(FAR_SLOTS, farCount));
  const seen = new Set<T>(out);
  for (const c of clusters) {
    if (out.length >= limit) break;
    for (const row of order(c.rows).slice(
      0,
      Math.min(PER_FAR_CITY, limit - out.length),
    )) {
      out.push(row);
      seen.add(row);
    }
  }
  for (const row of local) {
    if (out.length >= limit) break;
    if (!seen.has(row)) {
      out.push(row);
      seen.add(row);
    }
  }
  return out;
}

/** The server's ranking: nearest-first tiers for a bare category word near a point, text match otherwise. */
export function rankPlaceHits<T extends RankablePlace>(
  rows: readonly T[],
  query: string,
  here: Point | null,
  limit = 8,
): T[] {
  const parsed = parseQuery(query);
  if (parsed.intent && !parsed.rest.length && here)
    return rankNearest(rows, parsed.intent, here, limit);
  return rankNamed(rows, parsed, here, limit);
}

/*
 * Personal affinity. A pick keeps a decayed count ("frecency"): every pick adds 1, and the total halves every
 * HALF_LIFE_DAYS, so a habit from last month still counts but fades. Strength = 1 - 2^-frecency: one pick 0.5,
 * two 0.75, three 0.875; it multiplies the query relevance (0..1) and a distance guard (1 within NEAR_KM of you,
 * fading to 0 at FAR_GUARD_KM, so a Bengaluru habit never shows in Delhi unless the query names the place in full).
 * A row whose affinity reaches TOP goes first: three recent picks clear it for the place's own words, two do not.
 * Below that a row moves up LIFT x affinity places: one pick lifts about three rows, a little but noticeably.
 * A picked place Photon did not return joins the list (at most MAX_PROMOTED, from the bottom) only for a real
 * match: relevance >= 0.7, affinity >= PROMOTE_MIN, and a typed word that hits its name or an earlier query (a
 * category word alone only lifts a row that is already there).
 */
export const HALF_LIFE_DAYS = 30;
const HALF_LIFE_MS = HALF_LIFE_DAYS * 86_400_000;
const FAR_GUARD_KM = 300;
const TOP = 0.8;
const LIFT = 6;
const PROMOTE_MIN = 0.25;
const PROMOTE_RELEVANCE = 0.7;
const MAX_PROMOTED = 2;

/** What affinity needs to know about a past pick. */
export interface PickSignal extends RankablePlace {
  /** Decayed pick count at lastAt. */
  score: number;
  lastAt: number;
  /** Words typed before picking it ("metro", "indira"). */
  tokens: string[];
}

/** The decayed pick count now. */
export function frecency(score: number, lastAt: number, now: number): number {
  if (!Number.isFinite(score) || score <= 0) return 0;
  return score * 2 ** (-Math.max(0, now - lastAt) / HALF_LIFE_MS);
}

/**
 * 0..1: every typed word must hit the pick (start of a name word or of a word typed before picking it: 1; start of
 * its area: 0.6; its category's word, "metro" for a station: 0.7), else 0. `explicit`: the non-category words are
 * whole words of its name or area ("indiranagar", not "indira"): the visitor is naming that place, wherever they are.
 */
export function pickRelevance(
  parsed: ParsedQuery,
  pick: PickSignal,
): { relevance: number; explicit: boolean; named: boolean } {
  const words = [...parsed.rest, ...parsed.categoryWords];
  if (!words.length) return { relevance: 0, explicit: false, named: false };
  const name = tokensOf(pick.name);
  const area = tokensOf(pick.area.split(',')[0] ?? '');
  const starts = (t: string, list: string[]) =>
    list.some((w) => w.startsWith(t));
  const joined = name.join('');
  let sum = 0;
  let named = false;
  for (const t of words) {
    const s =
      starts(t, name) || starts(t, pick.tokens)
        ? 1
        : t.length >= 4 && joined.includes(t)
          ? 0.9
          : isCategoryWord(t, pick.category)
            ? 0.7
            : starts(t, area)
              ? 0.6
              : 0;
    if (!s) return { relevance: 0, explicit: false, named: false };
    if (s >= 0.9) named = true;
    sum += s;
  }
  const rest = parsed.rest;
  const explicit =
    rest.length > 0 &&
    rest.join('').length >= 4 &&
    rest.every((t) => name.includes(t) || area.includes(t) || joined === t);
  return { relevance: sum / words.length, explicit, named };
}

/** 1 within NEAR_KM, fading linearly to 0 at FAR_GUARD_KM. */
export function distanceGuard(d: number): number {
  if (d <= NEAR_KM) return 1;
  if (d >= FAR_GUARD_KM) return 0;
  return (FAR_GUARD_KM - d) / (FAR_GUARD_KM - NEAR_KM);
}

/** 0..1: how much this past pick should lift a row for this query, here and now. */
export function affinity(
  parsed: ParsedQuery,
  pick: PickSignal,
  here: Point | null,
  now: number,
): { value: number; relevance: number; named: boolean } {
  const { relevance, explicit, named } = pickRelevance(parsed, pick);
  if (!relevance) return { value: 0, relevance: 0, named: false };
  const guard = explicit || !here ? 1 : distanceGuard(km(here, pick));
  return {
    value:
      (1 - 2 ** -frecency(pick.score, pick.lastAt, now)) * relevance * guard,
    relevance,
    named,
  };
}

const samePlace = (a: RankablePlace, b: RankablePlace) =>
  a.id === b.id || (a.category === b.category && km(a, b) <= SAME_SPOT_KM);

/**
 * Re-orders search results by the visitor's past picks (see the constants above). A picked row is boosted, never
 * duplicated; a picked place missing from the results is added through `toRow`. Without a relevant pick the
 * results come back in their own order.
 */
export function applyAffinity<T extends RankablePlace, P extends PickSignal>(
  results: readonly T[],
  picks: readonly P[],
  opts: {
    query: string;
    here: Point | null;
    now: number;
    toRow: (pick: P) => T;
    limit?: number;
  },
): T[] {
  const limit = opts.limit ?? 10;
  const parsed = parseQuery(opts.query);
  if (parsed.tokens.join('').length < 2) return results.slice(0, limit);
  const scored = picks
    .map((pick) => ({ pick, ...affinity(parsed, pick, opts.here, opts.now) }))
    .filter((p) => p.value > 0);
  if (!scored.length) return results.slice(0, limit);
  const used = new Set<P>();
  const rows = results.map((row, pos) => {
    let value = 0;
    for (const s of scored) {
      if (!samePlace(s.pick, row)) continue;
      used.add(s.pick);
      value = Math.max(value, s.value);
    }
    return { row, pos, value };
  });
  const promoted = scored
    .filter(
      (s) =>
        !used.has(s.pick) &&
        s.named &&
        s.relevance >= PROMOTE_RELEVANCE &&
        s.value >= PROMOTE_MIN,
    )
    .sort((a, b) => b.value - a.value)
    .filter(
      (s, i, list) => list.findIndex((o) => samePlace(o.pick, s.pick)) === i,
    )
    .slice(0, MAX_PROMOTED);
  for (const s of promoted)
    rows.push({ row: opts.toRow(s.pick), pos: results.length, value: s.value });
  const top = (v: number) => v >= TOP;
  rows.sort((a, b) => {
    if (top(a.value) || top(b.value))
      return (
        Number(top(b.value)) - Number(top(a.value)) ||
        b.value - a.value ||
        a.pos - b.pos
      );
    return a.pos - a.value * LIFT - (b.pos - b.value * LIFT) || a.pos - b.pos;
  });
  return rows.map((r) => r.row).slice(0, limit);
}
