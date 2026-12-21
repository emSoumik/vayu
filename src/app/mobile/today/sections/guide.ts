/**
 * Variant C ("Guide"): the rules behind "For you right now". Pure and dependency-free so the cut-offs live in one
 * documented place and are unit-tested.
 *
 * One level drives all four rows, because they share the same two cut-offs (AQI is rounded first, so the verdict
 * always agrees with the number the hero shows):
 *
 *   AQI        level    walk or run   windows   mask               sensitive groups
 *   0 - 100    ok       good          open      none               fine
 *   101 - 150  caution  easy          shut      optional (*)       take care
 *   151 +      avoid    avoid         shut      N95 advised        stay in
 *
 * (*) The brief gives no mask rule for 101-150. "Optional" is the mildest honest answer there: the app's own
 * advice for that band does not mention masks, and for the next band up it says a mask can help on busy roads.
 */

export type GuideLevel = 'ok' | 'caution' | 'avoid';
export type WalkVerdict = 'good' | 'easy' | 'avoid';
export type WindowsVerdict = 'open' | 'shut';
export type MaskVerdict = 'none' | 'optional' | 'n95';
export type SensitiveVerdict = 'fine' | 'care' | 'stayIn';
export type Verdict =
  WalkVerdict | WindowsVerdict | MaskVerdict | SensitiveVerdict;

export interface Guide {
  level: GuideLevel;
  walk: WalkVerdict;
  windows: WindowsVerdict;
  mask: MaskVerdict;
  sensitive: SensitiveVerdict;
}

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

const BY_LEVEL: Record<GuideLevel, Omit<Guide, 'level'>> = {
  ok: { walk: 'good', windows: 'open', mask: 'none', sensitive: 'fine' },
  caution: {
    walk: 'easy',
    windows: 'shut',
    mask: 'optional',
    sensitive: 'care',
  },
  avoid: { walk: 'avoid', windows: 'shut', mask: 'n95', sensitive: 'stayIn' },
};

import type { CKey } from './guideCopy';

/** The four verdicts for an AQI, or null when there is no usable number. */
export function guideFor(aqi: number | null | undefined): Guide | null {
  const level = guideLevel(aqi);
  return level ? { level, ...BY_LEVEL[level] } : null;
}

export const VERDICT_KEY: Record<Verdict, CKey> = {
  good: 'vGood',
  easy: 'vEasy',
  avoid: 'vAvoid',
  open: 'vOpen',
  shut: 'vShut',
  none: 'vNone',
  optional: 'vOptional',
  n95: 'vN95',
  fine: 'vFine',
  care: 'vCare',
  stayIn: 'vStayIn',
};
