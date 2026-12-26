import type { SavedPlace } from '../../data/profile';
import { STRINGS } from '../../i18n/strings';

const COORDS = /^-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?$/;
const MY_LOCATION = new Set(Object.values(STRINGS.myLocation));

/** "12.902, 77.478": what an unnamed GPS place used to show. Never display it. */
export const isCoordinateText = (text: string): boolean =>
  COORDS.test(text.trim());

/** True for the fallback title "My location" in any UI language. */
export const isMyLocationName = (name: string): boolean =>
  MY_LOCATION.has(name.trim());

type PlaceLike = Pick<SavedPlace, 'name' | 'area'> & { fromGps?: boolean };

/** A place saved from the visitor's own position (new ones carry fromGps; older ones are recognised by their fallback name or coordinate area). */
export const isGpsPlace = (p: PlaceLike): boolean =>
  !!p.fromGps || isMyLocationName(p.name) || isCoordinateText(p.area);

/** Bump when the locality-naming rule changes: GPS places named by an older rule get renamed once. */
export const NAMING_V = 3;
/** A GPS place that has no locality name, or one from an older naming rule. */
export const needsNaming = (p: PlaceLike & { namedV?: number }): boolean =>
  isGpsPlace(p) &&
  (isMyLocationName(p.name) ||
    isCoordinateText(p.area) ||
    isCoordinateText(p.name) ||
    p.namedV !== NAMING_V);

/** Second line for a GPS place: "Kengeri, Bengaluru". Empty when only coordinates (or nothing) are known. */
export function gpsSubtitle(p: PlaceLike): string {
  if (isCoordinateText(p.area)) return '';
  const known = !isMyLocationName(p.name) && !isCoordinateText(p.name);
  if (!known) return p.area;
  if (!p.area || p.area === p.name) return p.name;
  return p.area.startsWith(`${p.name}, `) ? p.area : `${p.name}, ${p.area}`;
}

/**
 * What a new GPS pick may change on an already-saved place at the same spot, or null to leave it alone.
 * Only GPS places are renamed: Home, Work and searched cities keep the visitor's own names.
 */
export function gpsPatch(
  existing: SavedPlace,
  incoming: Omit<SavedPlace, 'id'>,
): Partial<Omit<SavedPlace, 'id'>> | null {
  if (!incoming.fromGps || !isGpsPlace(existing)) return null;
  const named =
    !isMyLocationName(incoming.name) && !isCoordinateText(incoming.name);
  if (!named) return existing.fromGps ? null : { fromGps: true };
  return {
    name: incoming.name,
    area: incoming.area,
    fromGps: true,
    approximate: incoming.approximate,
    namedV: NAMING_V,
  };
}
