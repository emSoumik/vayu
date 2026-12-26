/** The story in order: the line that matters most, then the parts of the day still to come, then the rest of what is true now. Pure. */
import type { DayPlan } from './plan';
import type { StretchText } from './words';

export interface Beat {
  /** The large words. */
  text: string;
  /** The one line under them, moving with them. Null when there is nothing to add. */
  line: string | null;
  /** The part of the day it tells, which the sky turns to. Null for now. */
  look: number | null;
}

export function beatsOf({
  text,
  plan,
  stretches,
  only,
  more,
  aside,
}: {
  /** The paragraph for now. */
  text: string;
  plan: DayPlan | null;
  /** Title and advice of each part of the plan. */
  stretches: readonly StretchText[];
  /** When only now can be described: what is true now, in place of the parts. */
  only: readonly StretchText[] | null;
  /** What else is true now. */
  more: readonly string[];
  /** What the air does next. */
  aside: string | null;
}): Beat[] {
  if (only) {
    const [first, ...rest] = only;
    return [
      { text, line: first?.title ?? null, look: null },
      ...rest.map((x) => ({ text: x.advice, line: x.title, look: null })),
      ...more.map((x) => ({
        text: x,
        line: aside ?? first?.title ?? null,
        look: null,
      })),
    ];
  }
  const at = plan?.current ?? 0;
  const line = stretches[at]?.title ?? null;
  return [
    { text, line, look: null },
    ...stretches
      .map((x, i) => ({ text: x.advice, line: x.title, look: i }))
      .filter((x) => x.look > at),
    ...more.map((x) => ({ text: x, line: aside ?? line, look: null })),
  ];
}
