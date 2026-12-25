/** Variant U: which short copy key each verdict uses in the "For you" strip, and the strip's four columns. Pure, so every verdict is covered by a test. */
import type { Guide, Verdict } from './guide';
import type { UKey } from './forYouCopy';

export const SHORT_VERDICT: Record<Verdict, UKey> = {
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

/** The sentence under the strip for each verdict. */
export const SENTENCE: Record<Verdict, UKey> = {
  good: 'sGood',
  easy: 'sEasy',
  avoid: 'sAvoid',
  open: 'sOpen',
  shut: 'sShut',
  none: 'sNone',
  optional: 'sOptional',
  n95: 'sN95',
  fine: 'sFine',
  care: 'sCare',
  stayIn: 'sStayIn',
};

export type StripKey = 'walk' | 'windows' | 'mask' | 'sensitive';
/** The four columns, in order. */
export const STRIP: readonly StripKey[] = [
  'walk',
  'windows',
  'mask',
  'sensitive',
];

/** The verdict shown under each column for a guide (null = no usable AQI). */
export const verdictOf = (g: Guide | null, k: StripKey): Verdict | null =>
  g ? g[k] : null;

export type Tone = 'ok' | 'warn' | 'bad';

/** How serious one verdict is, for the tag dot beside it. Each tile has its own tone: "Shut" is a mild ask at 101-150 and a firm one above it. */
export function toneOf(v: Verdict, level: Guide['level']): Tone {
  switch (v) {
    case 'good':
    case 'open':
    case 'none':
    case 'fine':
      return 'ok';
    case 'shut':
      return level === 'avoid' ? 'bad' : 'warn';
    case 'avoid':
    case 'n95':
    case 'stayIn':
      return 'bad';
    default:
      return 'warn';
  }
}
