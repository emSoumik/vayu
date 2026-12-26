/**
 * What each hour of the drawn day is good for: walking, running, open windows, a mask. Pure.
 * Built from the plan's own stretches, so this sheet never disagrees with the lines that open it. The cut-offs are guide.ts's:
 *
 *   AQI        walk      run              windows   mask
 *   0 - 50     yes       yes              open      no
 *   51 - 100   yes       yes (gently *)   open      no
 *   101 - 150  gently    no               shut      optional (N95 *)
 *   151 +      no        no               shut      N95
 *
 * (*) For children, older adults and people with asthma or a heart condition.
 * Ozone passes through a mask, so an hour carried by ozone never asks for one.
 */
import { guideLevel, type GuideLevel } from '../sections/guide';
import type { Cause, DayPlan } from './plan';

export const ACTS = ['walk', 'run', 'windows', 'mask'] as const;
export type Act = (typeof ACTS)[number];
/** 0: no. 1: with care. 2: yes. */
export type Amount = 0 | 1 | 2;

const CLEAN_UP_TO = 50;

export function amountOf(
  act: Act,
  level: GuideLevel,
  { sensitive, aqi, cause }: { sensitive: boolean; aqi: number; cause: Cause },
): Amount {
  if (act === 'walk') return level === 'ok' ? 2 : level === 'caution' ? 1 : 0;
  if (act === 'run')
    return level !== 'ok' ? 0 : sensitive && aqi > CLEAN_UP_TO ? 1 : 2;
  if (act === 'windows') return level === 'ok' ? 2 : 0;
  if (level === 'ok' || cause === 'ozone') return 0;
  return level === 'avoid' || sensitive ? 2 : 1;
}

export type ActHours = Record<Act, Amount[]>;

const stretchAt = (plan: DayPlan, i: number) => {
  const h = plan.hours[i].hour;
  return (
    plan.stretches.find((s) => h >= s.from && h < s.to) ?? plan.stretches[0]
  );
};

/** One amount per drawn hour, for each act. */
export function actHours(plan: DayPlan, sensitive: boolean): ActHours {
  const of = (act: Act) =>
    plan.hours.map((h, i) => {
      const s = stretchAt(plan, i);
      return amountOf(act, s.level, {
        sensitive,
        aqi: h.aqi ?? s.peak,
        cause: s.cause,
      });
    });
  return {
    walk: of('walk'),
    run: of('run'),
    windows: of('windows'),
    mask: of('mask'),
  };
}

/** Ozone is why no mask is asked for in this hour. */
export const maskIsUseless = (plan: DayPlan, i: number) => {
  const s = stretchAt(plan, i);
  return s.level !== 'ok' && s.cause === 'ozone';
};

export interface Spell {
  amount: Amount;
  /** Index of the hour it changes, or null when it holds to the end of the day. */
  end: number | null;
  /** This amount all day. */
  always: boolean;
}

/** The run of equal hours around `i`. */
export function spellAt(amounts: readonly Amount[], i: number): Spell {
  const amount = amounts[i];
  const end = amounts.findIndex((v, k) => k > i && v !== amount);
  return {
    amount,
    end: end < 0 ? null : end,
    always: amounts.every((v) => v === amount),
  };
}

export type Headline =
  | { kind: 'before' | 'wait' | 'cleaner'; at: number }
  | { kind: 'good' | 'gentle' | 'stay' };

/** The one thing to plan around, from hour `i` on: `at` is the index of the hour it turns. */
export function headlineOf(walk: readonly Amount[], i: number): Headline {
  const { amount, end } = spellAt(walk, i);
  if (end == null)
    return {
      kind: amount === 2 ? 'good' : amount === 1 ? 'gentle' : 'stay',
    };
  if (amount === 0) return { kind: 'wait', at: end };
  return { kind: walk[end] > amount ? 'cleaner' : 'before', at: end };
}

/** Width of one step on the AQI scale. The cut-offs are all multiples of it. */
export const AQI_STEP = 10;

/** The step that holds an AQI: 1 to 10 is step 0. */
export const stepOf = (aqi: number, steps: number) =>
  Math.max(0, Math.min(steps - 1, Math.ceil(Math.round(aqi) / AQI_STEP) - 1));

/** The AQI each step ends at, far enough to hold `aqi`. */
export const aqiScale = (aqi: number | null): number[] =>
  Array.from(
    { length: ((aqi ?? 0) > 300 ? 500 : 300) / AQI_STEP },
    (_, i) => (i + 1) * AQI_STEP,
  );

/**
 * One amount per step of the AQI, for when no forecast can be trusted beside the number: it says how far the air is
 * from being fine instead of when it will be. A station that leads measures particles.
 */
export function actLimits(scale: readonly number[], sensitive: boolean) {
  const of = (act: Act) =>
    scale.map((aqi) =>
      amountOf(act, guideLevel(aqi) ?? 'avoid', {
        sensitive,
        aqi,
        cause: 'pm',
      }),
    );
  return {
    walk: of('walk'),
    run: of('run'),
    windows: of('windows'),
    mask: of('mask'),
  } satisfies ActHours;
}
