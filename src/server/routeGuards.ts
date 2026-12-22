/** Trips Vayu will plan: both ends inside India and not too far apart. Keeps the paid router for the trips the app is built for. */
import { isWithinIndiaBounds } from '../app/data/navigation';
import type { RoutePoint } from '../app/lib/routes';

export const MAX_TRIP_KM = 150;

export function distanceKm(a: RoutePoint, b: RoutePoint): number {
  const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad;
  const dLng = (b.longitude - a.longitude) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.latitude * rad) *
      Math.cos(b.latitude * rad) *
      Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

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
