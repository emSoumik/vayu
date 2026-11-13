import type { PigmentName } from './tokens';
import type { WatchAirStatus, WatchRouteCard } from './useWatchData';

/** Chip colour per air provenance state. Colour is never the only cue: the label is always shown. */
export const STATUS_PIGMENT: Record<WatchAirStatus, PigmentName> = {
  loading: 'neel',
  modelled: 'mor',
  cached: 'haldi',
  offline: 'sindoor',
  demo: 'jamun',
  unavailable: 'neel',
};

/** Rating chip for a route. Unrated routes say Unrated and never get a "clean" label. */
export function routeRating(route: WatchRouteCard): {
  text: string;
  pigment: PigmentName;
} {
  return route.pm25 == null
    ? { text: 'Unrated', pigment: 'neel' }
    : { text: route.sourceLabel, pigment: 'mor' };
}
