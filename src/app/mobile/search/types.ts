/** What the place search hands back, and what its list is made of. */
import type { SavedPlace } from '../../data/profile';
import type { PlaceCategory } from '../../lib/geo/places';
import type { RecentPlace } from '../../lib/geo/recent';
import type { GeoPlace } from '../../lib/geo/search';

export interface PlacePickMeta {
  fromSaved: boolean;
  isNew: boolean;
  name: string;
  area?: string;
  timeZone?: string;
  country?: string;
  countryCode?: string;
  /** The point is the visitor's own position (named after the nearest locality). */
  fromGps?: boolean;
  /** The device only gave an approximate position (see lib/geo/position). */
  approximate?: boolean;
  category?: PlaceCategory;
}

/** 'city': cities worldwide. 'any': stations, restaurants, streets, areas and cities. */
export type SearchScope = 'city' | 'any';

export type PlaceItem =
  | { type: 'saved'; key: string; stale: boolean; place: SavedPlace }
  | { type: 'result'; key: string; stale: boolean; place: GeoPlace }
  | { type: 'recent'; key: string; stale: false; place: RecentPlace };

/** `stale`: a row left from the query before, shown while the next one loads. */
export type Item = { type: 'gps'; key: string; stale: false } | PlaceItem;

export interface Section {
  key: 'gps' | 'saved' | 'recent' | 'results';
  items: Item[];
}
