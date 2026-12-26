/** The rows of the place search: what is offered before typing, and what answers a query. */
import type { SavedPlace } from '../../data/profile';
import type { StringKey } from '../../i18n/useI18n';
import type { Vars } from '../../i18n/translate';
import { nearestWithin } from '../../lib/geo/distance';
import { pickToPlace, type PlacePick } from '../../lib/geo/pickHistory';
import { applyAffinity } from '../../lib/geo/placeRank';
import type { RecentPlace } from '../../lib/geo/recent';
import { normaliseText, type GeoPlace } from '../../lib/geo/search';
import { placeLabel, placeTitle } from '../helpers';
import type { Item, Section } from './types';

/** A result this close to a saved place IS that place. */
const SAME_PLACE_KM = 1;
/** In place search, a station or café this close to a saved place (about the same building) is that place. */
const POI_SAME_PLACE_KM = 0.03;

const GPS: Section = {
  key: 'gps',
  items: [{ type: 'gps', key: 'gps', stale: false }],
};

/** Empty field: the visitor's own position, their places, what they looked for lately. */
export function offered({
  places,
  recents,
}: {
  places: readonly SavedPlace[];
  recents: readonly RecentPlace[];
}): Section[] {
  const saved: Item[] = places.map((place) => ({
    type: 'saved',
    key: `s:${place.id}`,
    stale: false,
    place,
  }));
  const rest: Item[] = recents
    .filter((r) => !nearestWithin(places, r, SAME_PLACE_KM))
    .map((place) => ({
      type: 'recent',
      key: `r:${place.id}`,
      stale: false,
      place,
    }));
  const out: Section[] = [];
  if (saved.length) out.push({ key: 'saved', items: saved });
  if (rest.length) out.push({ key: 'recent', items: rest });
  return out;
}

/** Typed: the visitor's own places that match, then the world's. */
export function answers({
  query,
  places,
  results,
  stale,
  any,
  picks,
  origin,
  now,
  s,
}: {
  query: string;
  places: readonly SavedPlace[];
  results: readonly GeoPlace[];
  /** The results still belong to the query before. */
  stale: boolean;
  any: boolean;
  picks: readonly PlacePick[];
  /** Where the visitor is, for ranking. */
  origin: { latitude: number; longitude: number };
  now: number;
  s: (key: StringKey, vars?: Vars) => string;
}): Section[] {
  const nq = normaliseText(query);
  const used = new Set<string>();
  const items: Item[] = [];
  // Saved places that match by name or by their first area segment come first, marked "Saved" in the row.
  for (const place of places) {
    const hood = place.area.split(',')[0] ?? '';
    if (
      [
        placeTitle(place, s).title,
        placeLabel(place.name, s),
        place.name,
        hood,
      ].some((v) => normaliseText(v).includes(nq))
    ) {
      items.push({
        type: 'saved',
        key: `s:${place.id}`,
        stale: false,
        place,
      });
      used.add(place.id);
    }
  }
  const shown = any
    ? applyAffinity(results, picks, {
        query,
        here: origin,
        now,
        toRow: pickToPlace,
      })
    : results;
  for (const place of shown) {
    // A city or area right on a saved place IS that place; a station or café next to Home is not Home.
    const settlement =
      !place.category ||
      place.category === 'place' ||
      place.category === 'area';
    const saved = nearestWithin(
      places,
      place,
      any && !settlement ? POI_SAME_PLACE_KM : SAME_PLACE_KM,
    );
    if (saved) {
      if (!used.has(saved.id)) {
        items.push({
          type: 'saved',
          key: `s:${saved.id}`,
          stale,
          place: saved,
        });
        used.add(saved.id);
      }
      continue;
    }
    items.push({
      type: 'result',
      key: `g:${place.id}`,
      stale,
      place,
    });
  }
  return [{ key: 'results', items }];
}

/** "Use my location" comes first, except in a card: there the places do, since choosing one of them is what it is mostly opened for. */
export const withGps = (sections: Section[], card: boolean): Section[] =>
  card ? [...sections, GPS] : [GPS, ...sections];
