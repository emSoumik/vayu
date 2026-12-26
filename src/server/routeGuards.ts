/** Trips Vayu will plan: both ends inside India and not too far apart. Keeps the paid router for the trips the app is built for. */
import { isWithinIndiaBounds } from '../app/data/navigation';
import { distanceKm } from '../app/lib/geo/distance';
import type { RoutePoint } from '../app/lib/routes';

const MAX_TRIP_KM = 150;

/** A plain-words reason to refuse the trip, or null. */
export function tripProblem(
  origin: RoutePoint,
  destination: RoutePoint,
): string | null {
  const inIndia = (p: RoutePoint) =>
    isWithinIndiaBounds({ lat: p.latitude, lng: p.longitude });
  if (!inIndia(origin) || !inIndia(destination))
    return 'Routes cover places inside India.';
  if (distanceKm(origin, destination) > MAX_TRIP_KM)
    return `Routes cover trips up to ${MAX_TRIP_KM} km.`;
  return null;
}
