import { type LocationPoint } from '../../data/navigation';
import type { SavedPlace } from '../../data/profile';
import {
  NAMING_V,
  isCoordinateText,
  isMyLocationName,
} from '../../lib/geo/gpsPlace';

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
