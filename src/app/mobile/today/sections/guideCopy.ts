/** Variant C copy that is not in i18n/strings.ts. Every key has en + hi. Existing keys (trend, window, no data...) are reused through `s`. */
import type { CopyTable } from '../../copy';

const TABLE = {
  /* "For you right now": two whole sentences, not a title plus whenAt, because hi puts the time elsewhere. */
  forNow: { en: 'For you right now', hi: 'अभी आपके लिए' },
  forAt: {
    en: 'For you at {time}',
    hi: '{time} पर आपके लिए',
  },

  walk: {
    en: 'Walk or run outside',
    hi: 'बाहर टहलना या दौड़ना',
  },
  windows: { en: 'Open the windows', hi: 'खिड़कियाँ खोलना' },
  mask: { en: 'Wear a mask', hi: 'मास्क पहनना' },
  maskOzone: {
    en: 'Masks do not filter ozone',
    hi: 'मास्क ओज़ोन को नहीं रोकता',
  },
  sensitive: { en: 'Sensitive groups', hi: 'संवेदनशील लोग' },
  sensitiveWho: {
    en: 'Children, older adults, asthma',
    hi: 'बच्चे, बुज़ुर्ग, अस्थमा',
  },
  airOutAt: {
    en: 'Air the room around {time}',
    hi: '{time} के आसपास कमरे में हवा आने दें',
  },

  /* Verdict chips: one or two words each. */
  vGood: { en: 'Good', hi: 'अच्छा' },
  vEasy: { en: 'Go easy', hi: 'आराम से' },
  vAvoid: { en: 'Avoid', hi: 'बचें' },
  vOpen: { en: 'Open', hi: 'खोलें' },
  vShut: { en: 'Keep shut', hi: 'बंद रखें' },
  vNone: { en: 'Not needed', hi: 'ज़रूरी नहीं' },
  vOptional: { en: 'Optional', hi: 'वैकल्पिक' },
  vN95: { en: 'N95 advised', hi: 'N95 पहनें' },
  vFine: { en: 'Fine', hi: 'ठीक है' },
  vCare: { en: 'Take care', hi: 'सावधानी रखें' },
  vStayIn: { en: 'Stay in', hi: 'अंदर रहें' },

  bestTitle: {
    en: 'Best time today',
    hi: 'आज का सबसे अच्छा समय',
  },

  airTitle: { en: 'What is in the air', hi: 'हवा में क्या है' },
  airMostly: { en: 'Mostly {name}', hi: 'ज़्यादातर {name}' },
  airLow: { en: 'All levels low', hi: 'सभी स्तर कम हैं' },
  airNone: { en: 'No readings yet', hi: 'अभी कोई माप नहीं' },
  airLegend: {
    en: 'Share of the guide value',
    hi: 'मानक मान का हिस्सा',
  },
  pm25Note: { en: 'Fine particles', hi: 'महीन कण' },
  pm10Note: { en: 'Coarse particles', hi: 'मोटे कण' },
  no2Note: {
    en: 'Traffic gas',
    hi: 'ट्रैफ़िक से निकली गैस',
  },
  o3Note: { en: 'Ground-level ozone', hi: 'ज़मीनी ओज़ोन' },

  footer: {
    en: 'Advice follows the US AQI scale. General guidance, not medical advice.',
    hi: 'सलाह US AQI पैमाने पर आधारित है। यह सामान्य मार्गदर्शन है, चिकित्सकीय सलाह नहीं।',
  },
} as const;

export type CKey = keyof typeof TABLE;
export const COPY: CopyTable<CKey> = TABLE;
