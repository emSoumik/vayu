/**
 * Photon (OpenStreetMap) response handling, shared by the /api/places and /api/reverse Pages Functions and the app.
 * Pure functions: no network, no DOM.
 */
import { popularLocality } from './localityName';

/** What a place is, coarse enough for one icon and one translated label. */
export type PlaceCategory =
  | 'station'
  | 'busStop'
  | 'busStation'
  | 'airport'
  | 'food'
  | 'shop'
  | 'health'
  | 'school'
  | 'park'
  | 'hotel'
  | 'worship'
  | 'street'
  | 'area'
  | 'place';

export interface PlaceHit {
  id: string;
  name: string;
  /** Second line: "Street, Locality, City" without repeating the name. */
  area: string;
  latitude: number;
  longitude: number;
  category: PlaceCategory;
  country?: string;
  countryCode?: string;
}

/** The nearest named locality for a point: what to show instead of coordinates. */
export interface Locality {
  name: string;
  /** "City, State" without repeating the name. */
  area: string;
  street?: string;
}

interface PhotonProps {
  osm_type?: string;
  osm_id?: number;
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
  countrycode?: string;
}

interface PhotonFeature {
  properties?: PhotonProps;
  geometry?: { type?: string; coordinates?: unknown };
}

const str = (v: unknown): string | undefined =>
  typeof v === 'string' && v.trim() ? v.trim() : undefined;
const norm = (v: string) =>
  v
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

/** Features that are land-use polygons, map notes or parking, not somewhere a person goes. */
const NOISE_KEYS = new Set([
  'landuse',
  'information',
  'military',
  'power',
  'man_made',
  'barrier',
  'boundary_marker',
]);
const NOISE_VALUES = new Set([
  'parking',
  'parking_space',
  'parking_entrance',
  'bicycle_parking',
  'plant_nursery',
  'pond',
]);

/** OSM maps many Indian metro stations as a bus stop or a building; the name says what it is. */
const STATION_NAME = /\b(metro|railway|rail|station|junction|terminus)\b/i;
/** A result this close to the bias point is "nearby" and is listed before the rest of the world. */
const NEARBY_KM = 75;

const FOOD = new Set([
  'restaurant',
  'cafe',
  'fast_food',
  'bar',
  'pub',
  'food_court',
  'ice_cream',
  'biergarten',
]);
const HEALTH = new Set([
  'hospital',
  'clinic',
  'doctors',
  'pharmacy',
  'dentist',
]);
const SCHOOL = new Set(['school', 'college', 'university', 'kindergarten']);
const PARK = new Set([
  'park',
  'garden',
  'nature_reserve',
  'playground',
  'recreation_ground',
  'pitch',
  'stadium',
  'sports_centre',
]);
const HOTEL = new Set([
  'hotel',
  'hostel',
  'guest_house',
  'motel',
  'apartment',
  'resort',
]);

/** The category of a Photon feature, or null when it is not worth listing. */
export function categoryOf(p: PhotonProps): PlaceCategory | null {
  const key = p.osm_key ?? '';
  const value = p.osm_value ?? '';
  if (NOISE_KEYS.has(key) || NOISE_VALUES.has(value)) return null;
  if (key === 'railway')
    return value === 'station' ||
      value === 'halt' ||
      value === 'stop' ||
      value === 'tram_stop' ||
      value === 'subway_entrance'
      ? 'station'
      : null;
  if (key === 'public_transport')
    return value === 'station'
      ? 'station'
      : value === 'stop_position' || value === 'platform'
        ? 'busStop'
        : null;
  if (key === 'highway' && value === 'bus_stop')
    return p.name && STATION_NAME.test(p.name) ? 'station' : 'busStop';
  if (
    key === 'building' &&
    (value === 'train_station' || value === 'transportation')
  )
    return 'station';
  if (key === 'amenity' && value === 'bus_station') return 'busStation';
  if (key === 'aeroway')
    return value === 'aerodrome' || value === 'terminal' ? 'airport' : null;
  if (key === 'amenity' && FOOD.has(value)) return 'food';
  if (key === 'shop') return 'shop';
  if (key === 'amenity' && HEALTH.has(value)) return 'health';
  if (key === 'healthcare') return 'health';
  if (key === 'amenity' && SCHOOL.has(value)) return 'school';
  if ((key === 'leisure' && PARK.has(value)) || key === 'natural')
    return 'park';
  if (key === 'tourism') return HOTEL.has(value) ? 'hotel' : 'place';
  if (key === 'amenity' && value === 'place_of_worship') return 'worship';
  if (key === 'highway') return p.type === 'street' ? 'street' : null;
  if (key === 'place' || key === 'boundary')
    return p.type === 'city' ||
      value === 'city' ||
      value === 'town' ||
      value === 'village'
      ? 'place'
      : 'area';
  if (p.type === 'street') return 'street';
  if (p.type === 'locality' || p.type === 'district') return 'area';
  if (p.type === 'city') return 'place';
  return 'place';
}

function areaParts(p: PhotonProps, name: string, withStreet: boolean): string {
  const seen = new Set([norm(name)]);
  const out: string[] = [];
  const add = (v: string | undefined) => {
    if (!v) return;
    const k = norm(v);
    if (seen.has(k)) return;
    seen.add(k);
    out.push(v);
  };
  if (withStreet) add(str(p.street));
  add(str(p.locality) ?? str(p.district));
  add(str(p.city) ?? str(p.county));
  if (out.length < 2) add(str(p.state));
  if (out.length < 2 && !str(p.state)) add(str(p.country));
  return out.slice(0, 3).join(', ');
}

const km = (
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
) => {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.latitude - a.latitude) * rad) / 2) ** 2 +
    Math.cos(a.latitude * rad) *
      Math.cos(b.latitude * rad) *
      Math.sin(((b.longitude - a.longitude) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
};

/** Every listable row of a Photon response, in Photon's order: noise dropped, same name + kind + city merged, at most 40. */
export function parsePhoton(payload: unknown): PlaceHit[] {
  const features = (payload as { features?: unknown } | null)?.features;
  if (!Array.isArray(features)) return [];
  const out: PlaceHit[] = [];
  const seen = new Set<string>();
  for (const f of features as PhotonFeature[]) {
    const p = f?.properties;
    const c = f?.geometry?.coordinates;
    if (!p || !Array.isArray(c)) continue;
    const longitude = Number(c[0]);
    const latitude = Number(c[1]);
    const name = str(p.name);
    if (
      !name ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180
    )
      continue;
    const category = categoryOf(p);
    if (!category) continue;
    const city = str(p.city) ?? str(p.county) ?? str(p.state) ?? '';
    const dedupe = `${norm(name)}|${category}|${norm(city)}`;
    if (seen.has(dedupe)) continue;
    seen.add(dedupe);
    out.push({
      id:
        p.osm_type && p.osm_id != null
          ? `${p.osm_type}${p.osm_id}`
          : `${latitude.toFixed(5)},${longitude.toFixed(5)}`,
      name,
      area: areaParts(
        p,
        name,
        category !== 'street' && category !== 'area' && category !== 'place',
      ),
      latitude,
      longitude,
      category,
      ...(str(p.country) ? { country: str(p.country) } : {}),
      ...(str(p.countrycode)
        ? { countryCode: str(p.countrycode)!.toUpperCase() }
        : {}),
    });
    if (out.length >= 40) break;
  }
  return out;
}

/**
 * Turns a Photon search response into list rows: noise dropped, near-duplicates merged, at most `limit` rows.
 * With a `bias` point, rows within ~75 km come first (a bare "Truffles" means the one in your city), keeping Photon's order inside each group.
 * /api/places ranks with placeRank instead; this stays for simple callers.
 */
export function normalisePhoton(
  payload: unknown,
  limit = 8,
  bias?: { latitude: number; longitude: number } | null,
): PlaceHit[] {
  const out = parsePhoton(payload);
  if (!bias) return out.slice(0, limit);
  const near = out.filter((h) => km(bias, h) <= NEARBY_KM);
  // With a few nearby matches, the rest of the world is only a short tail (a bare "Truffles" is the one in your city).
  const far = out.filter((h) => !near.includes(h));
  return [...near, ...far.slice(0, near.length >= 3 ? 2 : limit)].slice(
    0,
    limit,
  );
}

/**
 * The popular area named by a Photon reverse response (nearby features vote), with an optional second response of the
 * suburbs, towns and stations around and the point itself (see localityName.ts), or null.
 */
export function localityFromPhoton(
  payload: unknown,
  context?: unknown,
  at?: { lat: number; lon: number },
): Locality | null {
  return popularLocality(payload, context, at);
}
