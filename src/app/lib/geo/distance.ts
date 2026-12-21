/** Great-circle distance in km (haversine). */
export function distanceKm(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad;
  const dLon = (b.longitude - a.longitude) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.latitude * rad) *
      Math.cos(b.latitude * rad) *
      Math.sin(dLon / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** The nearest of `spots` within `km` of `point`, if any. */
export function nearestWithin<
  T extends { latitude: number; longitude: number },
>(
  spots: readonly T[],
  point: { latitude: number; longitude: number },
  km: number,
): T | undefined {
  let best: T | undefined;
  let bestKm = km;
  for (const s of spots) {
    const d = distanceKm(s, point);
    if (d <= bestKm) {
      best = s;
      bestKm = d;
    }
  }
  return best;
}
