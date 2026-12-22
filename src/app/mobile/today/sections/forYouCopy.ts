/** Variant U copy: the short labels and verdict words of the "For you" strip, and the section titles. Every key has en + hi. The sheet reuses C's full copy. */
import type { CopyTable } from '../../copy';

const TABLE = {
  /* Strip labels: one short word, so four columns fit at 390px in every language. */
  walk: { en: 'Walk', hi: 'टहलना' },
  windows: { en: 'Windows', hi: 'खिड़कियाँ' },
  mask: { en: 'Mask', hi: 'मास्क' },
  sensitive: { en: 'Sensitive', hi: 'संवेदनशील' },

  /* Strip verdicts: one word each (two at most). */
  vGood: { en: 'Good', hi: 'अच्छा' },
  vEasy: { en: 'Easy', hi: 'आराम से' },
  vAvoid: { en: 'Avoid', hi: 'बचें' },
  vOpen: { en: 'Open', hi: 'खुली' },
  vShut: { en: 'Shut', hi: 'बंद' },
  vNone: { en: 'No', hi: 'नहीं' },
  vOptional: { en: 'Optional', hi: 'वैकल्पिक' },
  vN95: { en: 'N95', hi: 'N95' },
  vFine: { en: 'Fine', hi: 'ठीक' },
  vCare: { en: 'Careful', hi: 'सावधान' },
  vStayIn: { en: 'Stay in', hi: 'घर पर' },

  /* Strip as one button: what it reads out and what it opens. */
  stripAria: {
    en: 'For you: walk {walk}, windows {windows}, mask {mask}, sensitive groups {sensitive}. Opens details.',
    hi: 'आपके लिए: टहलना {walk}, खिड़कियाँ {windows}, मास्क {mask}, संवेदनशील लोग {sensitive}। विवरण खोलता है।',
  },
  stripNone: {
    en: 'For you: no advice for this hour. Opens details.',
    hi: 'आपके लिए: इस घंटे की कोई सलाह नहीं। विवरण खोलता है।',
  },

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
