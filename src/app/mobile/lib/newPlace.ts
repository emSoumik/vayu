import {
  isWithinBengaluruDemoBounds,
  type LocationPoint,
} from '../../data/navigation';
import type { SavedPlace } from '../../data/profile';
import {
  NAMING_V,
  isCoordinateText,
  isMyLocationName,
} from '../../lib/geo/gpsPlace';
import { isGeolocationInsecure } from '../../lib/geo/useGeolocation';

export const MAX_PLACE_NAME = 30;

export type NewPlaceResult =
  { ok: true; place: Omit<SavedPlace, 'id'> } | { ok: false; message: string };

/** Validates the add-place form. A blank name falls back to the chosen spot's own name. */
export function validateNewPlace(input: {
  name: string;
  point: LocationPoint | null;
  area?: string;
  timeZone?: string;
  country?: string;
  countryCode?: string;
}): NewPlaceResult {
  const { point } = input;
  if (!point)
    return { ok: false, message: 'Pick a spot or use your current location.' };
  if (
    !Number.isFinite(point.lat) ||
    !Number.isFinite(point.lng) ||
    Math.abs(point.lat) > 90 ||
    Math.abs(point.lng) > 180
  )
    return { ok: false, message: 'That location is not valid.' };
  const name =
    input.name.replace(/\s+/g, ' ').trim().slice(0, MAX_PLACE_NAME) ||
    point.name.slice(0, MAX_PLACE_NAME);
  return {
    ok: true,
    place: {
      name,
      area:
        input.area ??
        (isWithinBengaluruDemoBounds(point)
          ? `${point.name}, Bengaluru`
          : point.name),
      kind: 'other',
      latitude: Math.round(point.lat * 10_000) / 10_000,
      longitude: Math.round(point.lng * 10_000) / 10_000,
      ...(input.timeZone ? { timeZone: input.timeZone } : {}),
      ...(input.country ? { country: input.country } : {}),
      ...(input.countryCode ? { countryCode: input.countryCode } : {}),
    },
  };
}

/** Saved places read "Name, Region": the first segment is what the headline calls the place. A search result's own region ("England, United Kingdom") would otherwise be taken for the name. */
export function composeArea(name: string, area?: string): string {
  const rest = area?.trim();
  if (!rest) return name;
  return rest === name || rest.startsWith(`${name}, `)
    ? rest
    : `${name}, ${rest}`;
}

/** The saved-place record for a place picked in the search (`meta` is what PlaceChooser / PlaceSearch hand to onPick). Keeps the place's own zone and country so local time and day can be shown. */
export function placeFromPick(
  point: Pick<LocationPoint, 'lat' | 'lng'>,
  meta: {
    name: string;
    area?: string;
    timeZone?: string;
    country?: string;
    countryCode?: string;
    fromGps?: boolean;
    approximate?: boolean;
  },
): Omit<SavedPlace, 'id'> {
  return {
    name: meta.name,
    area: composeArea(meta.name, meta.area),
    kind: 'other',
    latitude: point.lat,
    longitude: point.lng,
    ...(meta.timeZone ? { timeZone: meta.timeZone } : {}),
    ...(meta.country ? { country: meta.country } : {}),
    ...(meta.countryCode ? { countryCode: meta.countryCode } : {}),
    ...(meta.fromGps
      ? {
          fromGps: true,
          ...(meta.approximate ? { approximate: true } : {}),
          ...(!isMyLocationName(meta.name) && !isCoordinateText(meta.name)
            ? { namedV: NAMING_V }
            : {}),
        }
      : {}),
  };
}

/** Plain-language message for a failed geolocation request. */
export function describeGeolocationError(
  error: { code?: number; message?: string } | null | undefined,
): string {
  if (isGeolocationInsecure(error)) {
    return 'Location needs a secure HTTPS connection. Open Vayu over HTTPS or localhost, or pick a spot from the list.';
  }
  switch (error?.code) {
    case 1:
      return 'Location permission was denied. Pick a spot from the list instead.';
    case 3:
      return 'Finding your location took too long. Try again or pick a spot.';
    case 2:
      return 'Your location is unavailable right now. Pick a spot from the list instead.';
    default:
      return 'Could not get your location. Pick a spot from the list instead.';
  }
}

/** Removes everything Vayu stored on this device (keys starting with "vayu"). Returns how many were removed. */
export function clearVayuStorage(
  storage: Pick<Storage, 'key' | 'length' | 'removeItem'>,
): number {
  const keys: string[] = [];
  for (let i = 0; i < storage.length; i += 1) {
    const key = storage.key(i);
    if (key && key.startsWith('vayu')) keys.push(key);
  }
  keys.forEach((key) => storage.removeItem(key));
  return keys.length;
}
