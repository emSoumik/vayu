/** Section titles and small labels of Today's lower half. Every key has en + hi. */
import type { CopyTable } from '../../copy';

const TABLE = {
  today: { en: 'Today', hi: 'आज' },
  days3: { en: '3 days', hi: '3 दिन' },
  days3Aria: {
    en: 'See the next 3 days in Trends',
    hi: 'ट्रेंड्स में अगले 3 दिन देखें',
  },
  next3: { en: 'Next 3 days', hi: 'अगले 3 दिन' },
  inAir: { en: 'In the air', hi: 'हवा में' },
  more: {
    en: 'Trends and details',
    hi: 'ट्रेंड्स और विवरण',
  },
  guideBar: {
    en: '{share}% of the guide value',
    hi: 'मानक मान का {share}%',
  },
} as const;

export type UKey = keyof typeof TABLE;
export const UCOPY: CopyTable<UKey> = TABLE;
