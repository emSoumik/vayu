export type PlaceKind = 'home' | 'college' | 'work' | 'other';

export interface SavedPlace {
  id: string;
  name: string;
  area: string;
  kind: PlaceKind;
  latitude: number;
  longitude: number;
  /** IANA zone of the place ("Europe/London"), when known: lets the app show its local time and day. */
  timeZone?: string;
  /** Country name as shown in search results. */
  country?: string;
  /** ISO 3166-1 alpha-2, upper case. */
  countryCode?: string;
  /** Saved from the visitor's own position: shown as "My location · <name>". */
  fromGps?: boolean;
  /** The device only gave an approximate position: the place is named after its town, not a neighbourhood. */
  approximate?: boolean;
  /** Naming rule version that produced the name of a GPS place (see gpsPlace NAMING_V). */
  namedV?: number;
}

export const DEFAULT_PLACES: SavedPlace[] = [
  {
    id: 'home',
    name: 'Home',
    area: 'Indiranagar, Bengaluru',
    kind: 'home',
    latitude: 12.9784,
    longitude: 77.6408,
  },
  {
    id: 'college',
    name: 'College',
    area: 'Malleshwaram, Bengaluru',
    kind: 'college',
    latitude: 13.0031,
    longitude: 77.5643,
  },
  {
    id: 'work',
    name: 'Work',
    area: 'Koramangala, Bengaluru',
    kind: 'work',
    latitude: 12.9352,
    longitude: 77.6245,
  },
];

export const PLACE_STORAGE_KEY = 'vayu.savedPlaces';
export const ACTIVE_PLACE_STORAGE_KEY = 'vayu.activePlace';
