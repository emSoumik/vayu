/**
 * Names a point the way a local would: the popular area it is in (Indiranagar, Koramangala, Kengeri), not the ward,
 * block or village boundary that happens to hold it. Pure: reads Photon /reverse responses, no network.
 *
 * Two inputs:
 * - `payload`: the ten nearest features (streets, shops). Each votes for the areas named in its locality/district
 *   fields; "Indiranagar 1st Stage" votes for "Indiranagar".
 * - `context` (optional): the suburbs, quarters, towns and stations within ~5 km. Suburbs and towns become candidates
 *   even when no nearby street names them, and stations and shops named after an area ("Kengeri Bus Terminal",
 *   "BMTC Depot 12 (Kengeri)") count as mentions: the proxy for how well known the name is.
 *
 * Score = name quality x nearness x (vote share, or a base for a suburb nobody votes for) x (1 + capped mentions). Votes say the point is in the area;
 * mentions say people call the place by that name. A ward that only contains the point (Hemmigepura) loses to the
 * well-known area next door (Kengeri) when that one is named on stations and shops all around, but a far busy hub
 * cannot steal a well-mapped area, because nearness falls off with distance and mentions are capped.
 */
import { knownIndianCity } from './aliases';
import type { Locality } from './photon';

interface Props {
  osm_key?: string;
  osm_value?: string;
  type?: string;
  name?: string;
  street?: string;
  locality?: string;
  district?: string;
  city?: string;
  county?: string;
  state?: string;
  country?: string;
  /** [minLon, maxLat, maxLon, minLat] for areas Photon has a shape for. */
  extent?: number[];
}

interface Feature {
  p: Props;
  lon?: number;
  lat?: number;
}

export interface LatLon {
  lat: number;
  lon: number;
}

/** How a name reached the vote: a subdivided area's parent, a district-level area, or only a sub-locality. */
type Evidence = 'stem' | 'district' | 'locality';

interface Candidate {
  name: string;
  votes: number;
  evidence?: Evidence;
  /** Distinct nearby features that voted for it. */
  features: number;
  /** Km from the point to the nearest suburb/town feature of this name (0 inside its shape); undefined when only voted for. */
  km?: number;
  /** The candidate is a town or city, not an area inside one. */
  town: boolean;
}

const str = (v: unknown): string | undefined =>
  typeof v === 'string' && v.trim() ? v.trim().replace(/\s+/g, ' ') : undefined;
const norm = (v: string) =>
  v
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
/** The key two spellings of one area share: "Rajarajeshwari Nagara" and "Rajarajeshwari Nagar". */
const keyOf = (v: string) => norm(v).replace(/nagara\b/g, 'nagar');

const ORDINAL = String.raw`(?:\d+\s*(?:st|nd|rd|th)?|[ivx]+|first|second|third|fourth|fifth)`;
const UNIT = String.raw`(?:stage|phase|block|sector|pocket)`;
/** A trailing "1st Stage", "4th Block", "Phase 2", "Sector 1A": the part of a big area, not the area. */
const SUBDIVISION = new RegExp(
  String.raw`[\s,-]*\b(?:${ORDINAL}\s+${UNIT}|${UNIT}\s*-?\s*(?:\d+[a-z]?|[ivx]+|[a-z]))\s*$`,
  'i',
);
/** Admin units, street-like and plot-like words: names people rarely use to say where they are. */
const ADMIN =
  /\d|\b(?:stage|phase|block|sector|pocket|cross|main|ward|badavane|corporation|municipal|municipality|zone|division|taluka?|taluku|tehsil|mandal)\b/i;
const PLOT = /\b(?:layout|extension|colony|enclave|nagara|quarters)\b/i;
const DIRECTIONAL = /\s(?:north|south|east|west|central)$/i;
/** "Yelahanka taluku": a subdivision named after its main town. */
const TALUK = /\s+(?:taluka?|taluku|tehsil|mandal)$/i;
/** "Bangalore South", "Mumbai Suburban District": a district of a metro, named after it. */
const METRO_PART =
  /(?:\s+(?:north|south|east|west|central|urban|rural|suburban|city|district))+$/i;

const WEIGHT: Record<Evidence, number> = {
  stem: 1.2,
  district: 1,
  locality: 0.8,
};
const RANK: Record<Evidence, number> = { stem: 3, district: 2, locality: 1 };
/** What a mapped suburb or town no nearby street votes for counts as, so it can still win on nearness and mentions. */
const BASE = 0.4;
/** Mentions stop counting after this many: a transit hub must not drown out the area a point is in. */
const MAX_MENTIONS = 4;
/** Nearness halves at this many km from the area's edge. */
const HALF_KM = 1;
/** A town or city is broader than the area a local would name inside it. */
const TOWN_FACTOR = 0.6;
/** A well-known neighbour replaces an obscure winner when it has this many mentions plus one per km away... */
const SWAP_MENTIONS = 2;
/** ...and more than this many times the winner's. */
const SWAP_RATIO = 3;
/** Below this a name is too weak or too messy; the city reads better. */
const MIN_SCORE = 0.3;
/** Own names of these place features are area names worth voting for. */
const AREA_PLACES = new Set(['suburb', 'borough', 'quarter', 'district']);
const SUB_PLACES = new Set(['neighbourhood', 'locality']);
const CITY_PLACES = new Set(['city', 'town', 'village', 'municipality']);
const TOWN_PLACES = new Set(['city', 'town']);
/** Context features that are candidates in their own right. */
const CONTEXT_AREAS = new Set(['suburb', 'borough', 'quarter']);

/** "Indiranagar 1st Stage" -> "Indiranagar"; "Sector 1" -> "" (no parent left); other names unchanged. */
export function stripSubdivision(name: string): string {
  let out = name;
  for (let i = 0; i < 3; i++) {
    const next = out.replace(SUBDIVISION, '').trim();
    if (next === out) break;
    out = next;
  }
  return out;
}

/** 0..1: how clean a name is as a "where am I" label. */
export function nameQuality(name: string): number {
  let q = 1;
  if (ADMIN.test(name)) q *= 0.25;
  if (PLOT.test(name)) q *= 0.6;
  if (DIRECTIONAL.test(name)) q *= 0.85;
  if (name.length > 24 || name.split(' ').length > 3) q *= 0.6;
  return q;
}

/** Mentions of area names in one feature, strongest evidence per name. */
function mentions(p: Props): { name: string; evidence: Evidence }[] {
  const out: { name: string; evidence: Evidence }[] = [];
  const add = (raw: string | undefined, level: 'district' | 'locality') => {
    if (!raw) return;
    const stem = stripSubdivision(raw);
    if (!stem) return;
    out.push({ name: stem, evidence: stem !== raw ? 'stem' : level });
  };
  add(str(p.district), 'district');
  add(str(p.locality), 'locality');
  if (p.osm_key === 'place' || p.osm_key === 'boundary') {
    const value = p.osm_value ?? '';
    if (
      AREA_PLACES.has(value) ||
      (p.osm_key === 'boundary' && p.type === 'district')
    )
      add(str(p.name), 'district');
    else if (SUB_PLACES.has(value)) add(str(p.name), 'locality');
  }
  return out;
}

function features(payload: unknown): Feature[] {
  const list = (payload as { features?: unknown } | null)?.features;
  if (!Array.isArray(list)) return [];
  const out: Feature[] = [];
  for (const f of list as {
    properties?: Props;
    geometry?: { coordinates?: unknown };
  }[]) {
    const p = f?.properties;
    if (!p || typeof p !== 'object') continue;
    const c = f.geometry?.coordinates;
    const lon = Array.isArray(c) ? Number(c[0]) : NaN;
    const lat = Array.isArray(c) ? Number(c[1]) : NaN;
    out.push(
      Number.isFinite(lon) && Number.isFinite(lat) ? { p, lon, lat } : { p },
    );
  }
  return out;
}

const km = (a: LatLon, lat: number, lon: number) => {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) *
      Math.cos(lat * rad) *
      Math.sin(((lon - a.lon) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
};

/** Km from the point to a feature: 0 inside its extent, else to the extent's edge, else to its centre. */
function kmTo(at: LatLon, f: Feature): number | undefined {
  const e = f.p.extent;
  if (Array.isArray(e) && e.length === 4 && e.every(Number.isFinite)) {
    const [minLon, maxLat, maxLon, minLat] = e;
    const lat = Math.min(
      Math.max(at.lat, Math.min(minLat, maxLat)),
      Math.max(minLat, maxLat),
    );
    const lon = Math.min(
      Math.max(at.lon, Math.min(minLon, maxLon)),
      Math.max(minLon, maxLon),
    );
    return km(at, lat, lon);
  }
  return f.lat != null && f.lon != null ? km(at, f.lat, f.lon) : undefined;
}

/** Most-voted value of one field across features, weighted by nearness. */
function topValue(
  list: Props[],
  weights: number[],
  pick: (p: Props) => string | undefined,
): string | undefined {
  const tally = new Map<string, { name: string; votes: number }>();
  list.forEach((p, i) => {
    const v = pick(p);
    if (!v) return;
    const k = norm(v);
    const t = tally.get(k) ?? { name: v, votes: 0 };
    t.votes += weights[i];
    tally.set(k, t);
  });
  let best: { name: string; votes: number } | undefined;
  for (const t of tally.values()) if (!best || t.votes > best.votes) best = t;
  return best?.name;
}

const cityOf = (p: Props) =>
  str(p.city) ??
  (p.osm_key === 'place' && CITY_PLACES.has(p.osm_value ?? '')
    ? str(p.name)
    : undefined);
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The metro a district is named after ("Bangalore South" -> "Bengaluru"), for well-known Indian cities only. */
function metroOf(county: string | undefined): string | undefined {
  return county
    ? (knownIndianCity(county) ??
        knownIndianCity(county.replace(METRO_PART, '')))
    : undefined;
}

/** Scored candidates, best first: exported for tests and tuning. */
export function scoreCandidates(
  payload: unknown,
  context?: unknown,
  at?: LatLon,
) {
  const near = features(payload);
  const list = near.map((f) => f.p);
  // Photon sorts by distance: nearer features count a little more.
  const weights = list.map((_, i) => 1 / (1 + 0.15 * i));
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  const around = features(context);
  const origin =
    at ??
    (near[0]?.lat != null
      ? { lat: near[0].lat, lon: near[0].lon! }
      : undefined);

  const candidates = new Map<string, Candidate>();
  const get = (name: string) => {
    const k = keyOf(name);
    let c = candidates.get(k);
    if (!c)
      candidates.set(k, (c = { name, votes: 0, features: 0, town: false }));
    return c;
  };
  list.forEach((p, i) => {
    const seen = new Set<string>();
    for (const m of mentions(p)) {
      const c = get(m.name);
      if (!c.evidence || RANK[m.evidence] > RANK[c.evidence])
        c.evidence = m.evidence;
      const k = keyOf(m.name);
      if (!seen.has(k)) {
        seen.add(k);
        c.votes += weights[i];
        c.features += 1;
      }
    }
  });

  // Suburbs, quarters and towns around the point. A mapped shape names the area better than a street's district field.
  let townNear = false;
  for (const f of around) {
    const value = f.p.osm_value ?? '';
    const isTown = f.p.osm_key === 'place' && TOWN_PLACES.has(value);
    if (!(
      (f.p.osm_key === 'place' || f.p.osm_key === 'boundary') &&
      (CONTEXT_AREAS.has(value) || isTown)
    ))
      continue;
    const raw = str(f.p.name);
    const name = raw && stripSubdivision(raw);
    if (!name || !origin) continue;
    const d = kmTo(origin, f);
    if (d == null) continue;
    const c = get(name);
    // The mapped area's own spelling beats a street's district field ("Rajarajeshwari Nagar", not "...Nagara").
    if (raw === name) c.name = name;
    c.km = Math.min(c.km ?? Infinity, d);
    c.town ||= isTown;
    if (isTown && d <= 2) townNear = true;
  }

  // Names on stations, stops, shops and streets nearby: each distinct one that contains an area's name is a mention.
  const labels = new Set<string>();
  for (const f of [...around, ...near]) {
    if (f.p.osm_key === 'place' || f.p.osm_key === 'boundary') continue;
    for (const v of [str(f.p.name), str(f.p.street)])
      if (v) labels.add(keyOf(v));
  }
  const mentionsOf = (name: string) => {
    const core = keyOf(name).replace(DIRECTIONAL, '').trim();
    if (core.length < 3) return 0;
    const re = new RegExp(
      `(?:^|[^\\p{L}\\p{N}])${escape(core)}(?:$|[^\\p{L}\\p{N}])`,
      'u',
    );
    let n = 0;
    for (const l of labels) if (re.test(l)) n++;
    return n;
  };

  const hasDistrict = list.some((p) => str(p.district));
  return [...candidates.values()]
    .flatMap((c) => {
      // A plain sub-locality ("Allalasandra", "MIMS doctors quarters") only stands for the area when nothing broader is mapped.
      const votesCount = !(
        c.evidence === 'locality' &&
        (hasDistrict || townNear)
      );
      const share = votesCount ? c.votes / total : 0;
      if (!share && c.km == null) return [];
      const weight = c.evidence && votesCount ? WEIGHT[c.evidence] : 1;
      const d = share ? 0 : c.km!;
      const m = mentionsOf(c.name);
      let score =
        nameQuality(c.name) *
        (1 / (1 + d / HALF_KM)) *
        (share ? share * weight : BASE) *
        (1 + 0.5 * Math.min(m, MAX_MENTIONS));
      if (share && list.length >= 3 && c.features < 2 && c.km == null)
        score *= 0.5;
      if (c.town) score *= TOWN_FACTOR;
      return [{ name: c.name, score, share, km: d, mentions: m, town: c.town }];
    })
    .sort((a, b) => b.score - a.score);
}

/**
 * The popular name for a point, with "City, State". `payload` is a Photon /reverse response (nearest first),
 * `context` an optional second one with the suburbs, towns and stations around, `at` the point itself.
 * Null when nothing nearby is named (open water, empty response).
 */
export function popularLocality(
  payload: unknown,
  context?: unknown,
  at?: LatLon,
): Locality | null {
  const list = features(payload).map((f) => f.p);
  if (!list.length) return null;
  const weights = list.map((_, i) => 1 / (1 + 0.15 * i));
  const scored = scoreCandidates(payload, context, at);
  let best = scored[0] && scored[0].score >= MIN_SCORE ? scored[0] : undefined;
  // A ward or village that merely contains the point (Hemmigepura, Agara) yields to the well-known area next door
  // (Kengeri, HSR Layout) when nearby stations and shops name that one and not the winner. Most mentions wins.
  if (best) {
    const top = best;
    const swap = scored
      .filter(
        (c) =>
          c !== top &&
          !c.town &&
          nameQuality(c.name) >= 0.5 &&
          c.mentions >= SWAP_MENTIONS + c.km &&
          c.mentions > SWAP_RATIO * top.mentions,
      )
      .sort((a, b) => b.mentions - a.mentions || b.score - a.score)[0];
    if (swap) best = swap;
  }

  const metro = metroOf(topValue(list, weights, (p) => str(p.county)));
  const rawCity = topValue(list, weights, cityOf);
  // A village or satellite-town "city" (Doddabele) inside a metro's district reads as the metro.
  const city =
    metro && (!rawCity || !knownIndianCity(rawCity)) ? metro : rawCity;
  const county = topValue(list, weights, (p) => str(p.county));
  const state = topValue(list, weights, (p) => str(p.state));
  const country = topValue(list, weights, (p) => str(p.country));

  const countyTown =
    county && TALUK.test(county) ? county.replace(TALUK, '').trim() : undefined;
  const first = list[0];
  const isArea =
    first.type === 'locality' ||
    first.type === 'district' ||
    first.type === 'city';
  const fallbackSub = best ? undefined : scored.find((c) => !c.town)?.name;
  const name =
    best?.name ??
    city ??
    countyTown ??
    county ??
    fallbackSub ??
    (isArea ? str(first.name) : undefined);
  if (!name) return null;

  const seen = new Set([norm(name)]);
  const parts: string[] = [];
  const add = (v: string | undefined) => {
    if (!v || seen.has(norm(v))) return;
    seen.add(norm(v));
    parts.push(v);
  };
  add(city ?? countyTown ?? county);
  add(state);
  if (parts.length < 2 && !state) add(country);
  const street =
    str(first.street) ??
    (first.type === 'street' ? str(first.name) : undefined);
  return { name, area: parts.join(', '), ...(street ? { street } : {}) };
}
