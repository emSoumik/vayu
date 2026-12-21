/** Variant U copy: the short labels and verdict words of the "For you" strip, and the section titles. Every key has en + hi + kn. The sheet reuses C's full copy. */
import type { CopyTable } from '../../copy';

const TABLE = {
  /* Strip labels: one short word, so four columns fit at 390px in every language. */
  walk: { en: 'Walk', hi: 'टहलना', kn: 'ನಡಿಗೆ' },
  windows: { en: 'Windows', hi: 'खिड़कियाँ', kn: 'ಕಿಟಕಿ' },
  mask: { en: 'Mask', hi: 'मास्क', kn: 'ಮಾಸ್ಕ್' },
  sensitive: { en: 'Sensitive', hi: 'संवेदनशील', kn: 'ಸೂಕ್ಷ್ಮ' },

  /* Strip verdicts: one word each (two at most). */
  vGood: { en: 'Good', hi: 'अच्छा', kn: 'ಉತ್ತಮ' },
  vEasy: { en: 'Easy', hi: 'आराम से', kn: 'ನಿಧಾನ' },
  vAvoid: { en: 'Avoid', hi: 'बचें', kn: 'ತಪ್ಪಿಸಿ' },
  vOpen: { en: 'Open', hi: 'खुली', kn: 'ತೆರೆದಿರಲಿ' },
  vShut: { en: 'Shut', hi: 'बंद', kn: 'ಮುಚ್ಚಿ' },
  vNone: { en: 'No', hi: 'नहीं', kn: 'ಬೇಡ' },
  vOptional: { en: 'Optional', hi: 'वैकल्पिक', kn: 'ಐಚ್ಛಿಕ' },
  vN95: { en: 'N95', hi: 'N95', kn: 'N95' },
  vFine: { en: 'Fine', hi: 'ठीक', kn: 'ಸರಿ' },
  vCare: { en: 'Careful', hi: 'सावधान', kn: 'ಎಚ್ಚರ' },
  vStayIn: { en: 'Stay in', hi: 'घर पर', kn: 'ಒಳಗಿರಿ' },

  /* Strip as one button: what it reads out and what it opens. */
  stripAria: {
    en: 'For you: walk {walk}, windows {windows}, mask {mask}, sensitive groups {sensitive}. Opens details.',
    hi: 'आपके लिए: टहलना {walk}, खिड़कियाँ {windows}, मास्क {mask}, संवेदनशील लोग {sensitive}। विवरण खोलता है।',
    kn: 'ನಿಮಗಾಗಿ: ನಡಿಗೆ {walk}, ಕಿಟಕಿ {windows}, ಮಾಸ್ಕ್ {mask}, ಸೂಕ್ಷ್ಮ ವರ್ಗ {sensitive}. ವಿವರಗಳನ್ನು ತೆರೆಯುತ್ತದೆ.',
  },
  stripNone: {
    en: 'For you: no advice for this hour. Opens details.',
    hi: 'आपके लिए: इस घंटे की कोई सलाह नहीं। विवरण खोलता है।',
    kn: 'ನಿಮಗಾಗಿ: ಈ ಗಂಟೆಗೆ ಸಲಹೆ ಇಲ್ಲ. ವಿವರಗಳನ್ನು ತೆರೆಯುತ್ತದೆ.',
  },

  today: { en: 'Today', hi: 'आज', kn: 'ಇಂದು' },
  days3: { en: '3 days', hi: '3 दिन', kn: '3 ದಿನ' },
  days3Aria: {
    en: 'See the next 3 days in Trends',
    hi: 'ट्रेंड्स में अगले 3 दिन देखें',
    kn: 'ಟ್ರೆಂಡ್ಸ್‌ನಲ್ಲಿ ಮುಂದಿನ 3 ದಿನ ನೋಡಿ',
  },
  next3: { en: 'Next 3 days', hi: 'अगले 3 दिन', kn: 'ಮುಂದಿನ 3 ದಿನ' },
  inAir: { en: 'In the air', hi: 'हवा में', kn: 'ಗಾಳಿಯಲ್ಲಿ' },
  more: {
    en: 'Trends and details',
    hi: 'ट्रेंड्स और विवरण',
    kn: 'ಟ್ರೆಂಡ್ಸ್ ಮತ್ತು ವಿವರಗಳು',
  },
  guideBar: {
    en: '{share}% of the guide value',
    hi: 'मानक मान का {share}%',
    kn: 'ಮಾರ್ಗಸೂಚಿ ಮೌಲ್ಯದ {share}%',
  },
} as const;

export type UKey = keyof typeof TABLE;
export const UCOPY: CopyTable<UKey> = TABLE;
