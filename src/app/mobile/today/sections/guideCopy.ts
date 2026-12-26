/** The "best time" title, shared by Today and Trends. */
import type { CopyTable } from '../../copy';

const TABLE = {
  bestTitle: {
    en: 'Best time today',
    hi: 'आज का सबसे अच्छा समय',
  },
} as const;

export type CKey = keyof typeof TABLE;
export const COPY: CopyTable<CKey> = TABLE;
