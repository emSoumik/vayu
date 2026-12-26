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

  /* One sentence for the chosen piece of advice. */
  sGood: {
    en: 'Good air for a walk or a run.',
    hi: 'टहलने या दौड़ने के लिए हवा अच्छी है।',
  },
  sEasy: { en: 'Walk, but keep hard runs short.', hi: 'टहलें, पर तेज़ दौड़ कम रखें।' },
  sAvoid: { en: 'Skip outdoor exercise for now.', hi: 'अभी बाहर कसरत न करें।' },
  sOpen: { en: 'Open them and let fresh air in.', hi: 'खोलें और ताज़ी हवा आने दें।' },
  sShut: { en: 'Keep them shut for now.', hi: 'अभी इन्हें बंद रखें।' },
  sShutUntil: {
    en: 'Keep them shut. Air the room around {time}.',
    hi: 'इन्हें बंद रखें। {time} के आसपास कमरे में हवा आने दें।',
  },
  sNone: { en: 'No mask needed outside.', hi: 'बाहर मास्क की ज़रूरत नहीं।' },
  sOptional: {
    en: 'A mask can help on busy roads.',
    hi: 'व्यस्त सड़कों पर मास्क मदद कर सकता है।',
  },
  sN95: { en: 'Wear an N95 if you go out.', hi: 'बाहर जाएँ तो N95 पहनें।' },
  sFine: {
    en: 'Fine for children, older adults and people with asthma.',
    hi: 'बच्चों, बुज़ुर्गों और दमे वालों के लिए ठीक है।',
  },
  sCare: {
    en: 'Children, older adults and people with asthma: take it slow outside.',
    hi: 'बच्चे, बुज़ुर्ग और दमे वाले बाहर ज़्यादा मेहनत न करें।',
  },
  sStayIn: {
    en: 'Children, older adults and people with asthma: stay indoors.',
    hi: 'बच्चे, बुज़ुर्ग और दमे वाले घर के अंदर रहें।',
  },
  noAdvice: { en: 'No advice for this hour.', hi: 'इस घंटे की कोई सलाह नहीं।' },
  adviceAria: { en: 'Advice', hi: 'सलाह' },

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
