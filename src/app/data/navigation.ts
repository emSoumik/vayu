export interface LocationPoint {
  name: string;
  lat: number;
  lng: number;
}

export type TravelMode = 'walk' | 'cycle';
export type RoutePriority = 'lower-exposure' | 'fastest' | 'balanced';

/**
 * Compatibility shape for map consumers. Runtime route data comes from
 * `src/app/lib/routes`; deterministic values below are test-only fixtures.
 */
export interface RouteDefinition {
  id: string;
  name: string;
  corridor?: string;
  durationMinutes: number;
  distanceKm: number;
  detourMinutes?: number;
  estimatedExposure?: number | null;
  exposureChange?: number;
  confidence?: 'High' | 'Medium' | 'Low' | 'Unrated';
  evidence?: string;
  exposureProvenance?: string;
  caveat?: string;
  color?: string;
  lateralBias?: number;
  points?: [number, number][];
}

export interface PresetLocation extends LocationPoint {
  type: string;
}

export const PRESET_LOCATIONS: PresetLocation[] = [
  { name: 'Indiranagar Metro', lat: 12.9784, lng: 77.6408, type: 'station' },
  { name: 'Cubbon Park', lat: 12.9763, lng: 77.5929, type: 'park' },
  { name: 'Majestic', lat: 12.9767, lng: 77.5713, type: 'station' },
  {
    name: 'Jayanagar 4th Block',
    lat: 12.925,
    lng: 77.5838,
    type: 'neighbourhood',
  },
  { name: 'Malleshwaram', lat: 13.0031, lng: 77.5643, type: 'neighbourhood' },
  { name: 'Lalbagh', lat: 12.9507, lng: 77.5848, type: 'park' },
  { name: 'Koramangala', lat: 12.9352, lng: 77.6245, type: 'business' },
  { name: 'RV University', lat: 12.9145, lng: 77.4982, type: 'college' },
];

export const HOME_LOCATION: LocationPoint = {
  name: 'Current area · Indiranagar',
  lat: 12.9784,
  lng: 77.6408,
};

/** Broad guardrail for the Bengaluru product area and location chooser. */
export const BENGALURU_DEMO_BOUNDS = {
  minLat: 12.75,
  maxLat: 13.18,
  minLng: 77.38,
  maxLng: 77.78,
} as const;

export function isWithinBengaluruDemoBounds({
  lat,
  lng,
}: LocationPoint): boolean {
  return (
    lat >= BENGALURU_DEMO_BOUNDS.minLat &&
    lat <= BENGALURU_DEMO_BOUNDS.maxLat &&
    lng >= BENGALURU_DEMO_BOUNDS.minLng &&
    lng <= BENGALURU_DEMO_BOUNDS.maxLng
  );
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

export const RECENT_LOCATIONS = PRESET_LOCATIONS.slice(0, 4);
