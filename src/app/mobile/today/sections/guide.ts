/**
 * The two cut-offs behind every piece of advice on Today, in one unit-tested place. AQI is rounded first, so the
 * advice always agrees with the number the hero shows. What each level means for a walk, a run, the windows or a mask
 * is in day/outdoors.ts.
 *
 *   0 - 100    ok
 *   101 - 150  caution
 *   151 +      avoid
 */

export type GuideLevel = 'ok' | 'caution' | 'avoid';

/** Inclusive upper bound of "fine": at or below this AQI nothing needs changing. */
export const OK_UP_TO = 100;
/** Inclusive upper bound of "take care": above this AQI the advice is to avoid or stay in. */
export const CAUTION_UP_TO = 150;

/** Level for an AQI, or null when there is no usable number. */
export function guideLevel(aqi: number | null | undefined): GuideLevel | null {
  if (aqi == null || !Number.isFinite(aqi)) return null;
  const n = Math.round(aqi);
  if (n <= OK_UP_TO) return 'ok';
  if (n <= CAUTION_UP_TO) return 'caution';
  return 'avoid';
}
