import {
  isWithinBengaluruDemoBounds,
  type LocationPoint,
} from '../../data/navigation';
import type { SavedPlace } from '../../data/profile';

export const MAX_PLACE_NAME = 30;
export const OUTSIDE_COVERAGE_MESSAGE =
  'That spot is outside Bengaluru. Vāyu only covers Bengaluru for now.';

export type NewPlaceResult =
  { ok: true; place: Omit<SavedPlace, 'id'> } | { ok: false; message: string };

/** Validates the add-place form. A blank name falls back to the chosen spot's own name. */
export function validateNewPlace(input: {
  name: string;
  point: LocationPoint | null;
  area?: string;
}): NewPlaceResult {
  const { point } = input;
  if (!point)
    return { ok: false, message: 'Pick a spot or use your current location.' };
  if (!Number.isFinite(point.lat) || !Number.isFinite(point.lng))
    return { ok: false, message: 'That location is not valid.' };
  if (!isWithinBengaluruDemoBounds(point))
    return { ok: false, message: OUTSIDE_COVERAGE_MESSAGE };
  const name =
    input.name.replace(/\s+/g, ' ').trim().slice(0, MAX_PLACE_NAME) ||
    point.name.slice(0, MAX_PLACE_NAME);
  return {
    ok: true,
    place: {
      name,
      area: input.area ?? `${point.name}, Bengaluru`,
      kind: 'other',
      latitude: Math.round(point.lat * 10_000) / 10_000,
      longitude: Math.round(point.lng * 10_000) / 10_000,
    },
  };
}

/** Plain-language message for a failed geolocation request. */
export function describeGeolocationError(
  error: { code?: number } | null | undefined,
): string {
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

/** Removes everything Vāyu stored on this device (keys starting with "vayu"). Returns how many were removed. */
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
