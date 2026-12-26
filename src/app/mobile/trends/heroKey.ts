import { bandIndex } from '../theme';

type HeroKey = 'heroB0' | 'heroB1' | 'heroB2' | 'heroB3' | 'heroB4' | 'heroB5';

/** Trends headline key for the average still ahead: one sentence per band. */
export const heroKey = (avg: number | null): HeroKey =>
  ('heroB' + bandIndex(avg)) as HeroKey;
