export interface LocationPoint {
  name: string;
  lat: number;
  lng: number;
}

/** Rough bounding box of India; a guardrail, not a border. */
export const INDIA_BOUNDS = {
  minLat: 6.0,
  maxLat: 37.6,
  minLng: 68.0,
  maxLng: 97.5,
} as const;

export function isWithinIndiaBounds({
  lat,
  lng,
}: Pick<LocationPoint, 'lat' | 'lng'>): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= INDIA_BOUNDS.minLat &&
    lat <= INDIA_BOUNDS.maxLat &&
    lng >= INDIA_BOUNDS.minLng &&
    lng <= INDIA_BOUNDS.maxLng
  );
}
