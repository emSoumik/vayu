/**
 * The AQI cut into the four zones the advice changes at, and when the drawn day is in each. Pure.
 * Built from the plan's own stretches, so the sheet never disagrees with the lines that open it.
 *
 *   0 - 50     clean      fine for everyone
 *   51 - 100   open       fine; sensitive people ease off long runs
 *   101 - 150  easy       easy walks, windows shut; sensitive people keep it short and wear an N95
 *   151 +      stay in    windows shut, N95 outside
 */
import { CAUTION_UP_TO, OK_UP_TO, guideLevel } from '../sections/guide';
import type { Cause, DayPlan } from './plan';

export type Zone = 0 | 1 | 2 | 3;
/** Upper bound of each zone but the last, which has none. */
export const ZONE_TOPS = [50, OK_UP_TO, CAUTION_UP_TO] as const;
/** The last zone is drawn as if it ended here. */
const DRAWN_TOP = 400;

export function zoneOf(aqi: number): Zone {
  const level = guideLevel(aqi);
  if (level === 'avoid') return 3;
  if (level === 'caution') return 2;
  return Math.round(aqi) > ZONE_TOPS[0] ? 1 : 0;
}

/** How far up its zone an AQI stands, 0 to 1. */
export function heightIn(aqi: number): number {
  const z = zoneOf(aqi);
  const low = z ? ZONE_TOPS[z - 1] : 0;
  const high = z === 3 ? DRAWN_TOP : ZONE_TOPS[z];
  return Math.max(0, Math.min(1, (aqi - low) / (high - low)));
}

const stretchOf = (plan: DayPlan, hour: number) =>
  plan.stretches.find((s) => hour >= s.from && hour < s.to) ??
  plan.stretches[0];

/** The zone of a drawn hour. */
export function hourZone(plan: DayPlan, i: number): Zone {
  const { hour, aqi } = plan.hours[i];
  const s = stretchOf(plan, hour);
  if (s.level === 'avoid') return 3;
  if (s.level === 'caution') return 2;
  return (aqi ?? s.peak) > ZONE_TOPS[0] ? 1 : 0;
}

export interface Span {
  /** Local hours; `to` is exclusive. */
  from: number;
  to: number;
  /** Holds the hour the day is counted from. */
  begun: boolean;
  /** Runs to the end of the day. */
  last: boolean;
}

/** When the day is in each zone, from hour index `start` on. */
export function zoneSpans(plan: DayPlan, start: number): Span[][] {
  const out: Span[][] = [[], [], [], []];
  const n = plan.hours.length;
  for (let i = start; i < n;) {
    const z = hourZone(plan, i);
    let j = i + 1;
    while (j < n && hourZone(plan, j) === z) j += 1;
    out[z].push({
      from: plan.hours[i].hour,
      to: plan.hours[j - 1].hour + 1,
      begun: i === start,
      last: j === n,
    });
    i = j;
  }
  return out;
}

/** What carries the hours still to come in a zone: ozone passes through a mask. */
export function zoneCause(plan: DayPlan, z: Zone, start: number): Cause {
  const i = plan.hours.findIndex(
    (_, k) => k >= start && hourZone(plan, k) === z,
  );
  return i < 0 ? null : stretchOf(plan, plan.hours[i].hour).cause;
}
