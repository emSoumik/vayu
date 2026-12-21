/** Variant C copy that is not in i18n/strings.ts. Every key has en + hi + kn. Existing keys (trend, window, no data...) are reused through `s`. */
import type { CopyTable } from '../../copy';

const TABLE = {
  /* "For you right now": two whole sentences, not a title plus v3WhenAt, because hi and kn put the time elsewhere. */
  forNow: { en: 'For you right now', hi: 'अभी आपके लिए', kn: 'ಈಗ ನಿಮಗಾಗಿ' },
  forAt: {
    en: 'For you at {time}',
    hi: '{time} पर आपके लिए',
    kn: '{time}ಕ್ಕೆ ನಿಮಗಾಗಿ',
  },

  walk: {
    en: 'Walk or run outside',
    hi: 'बाहर टहलना या दौड़ना',
    kn: 'ಹೊರಗೆ ನಡಿಗೆ ಅಥವಾ ಓಟ',
  },
  windows: { en: 'Open the windows', hi: 'खिड़कियाँ खोलना', kn: 'ಕಿಟಕಿ ತೆರೆಯುವುದು' },
  mask: { en: 'Wear a mask', hi: 'मास्क पहनना', kn: 'ಮಾಸ್ಕ್ ಧರಿಸುವುದು' },
  sensitive: { en: 'Sensitive groups', hi: 'संवेदनशील लोग', kn: 'ಸೂಕ್ಷ್ಮ ವರ್ಗದವರು' },
  sensitiveWho: {
    en: 'Children, older adults, asthma',
    hi: 'बच्चे, बुज़ुर्ग, अस्थमा',
    kn: 'ಮಕ್ಕಳು, ಹಿರಿಯರು, ಆಸ್ತಮಾ',
  },
  airOutAt: {
    en: 'Air the room around {time}',
    hi: '{time} के आसपास कमरे में हवा आने दें',
    kn: '{time} ಸುಮಾರಿಗೆ ಕೋಣೆಗೆ ಗಾಳಿ ಬರಲು ಬಿಡಿ',
  },

  /* Verdict chips: one or two words each. */
  vGood: { en: 'Good', hi: 'अच्छा', kn: 'ಉತ್ತಮ' },
  vEasy: { en: 'Go easy', hi: 'आराम से', kn: 'ನಿಧಾನವಾಗಿ' },
  vAvoid: { en: 'Avoid', hi: 'बचें', kn: 'ತಪ್ಪಿಸಿ' },
  vOpen: { en: 'Open', hi: 'खोलें', kn: 'ತೆರೆಯಿರಿ' },
  vShut: { en: 'Keep shut', hi: 'बंद रखें', kn: 'ಮುಚ್ಚಿಡಿ' },
  vNone: { en: 'Not needed', hi: 'ज़रूरी नहीं', kn: 'ಬೇಕಿಲ್ಲ' },
  vOptional: { en: 'Optional', hi: 'वैकल्पिक', kn: 'ಐಚ್ಛಿಕ' },
  vN95: { en: 'N95 advised', hi: 'N95 पहनें', kn: 'N95 ಧರಿಸಿ' },
  vFine: { en: 'Fine', hi: 'ठीक है', kn: 'ಸರಿ' },
  vCare: { en: 'Take care', hi: 'सावधानी रखें', kn: 'ಎಚ್ಚರ ವಹಿಸಿ' },
  vStayIn: { en: 'Stay in', hi: 'अंदर रहें', kn: 'ಮನೆಯೊಳಗಿರಿ' },

  bestTitle: {
    en: 'Best time today',
    hi: 'आज का सबसे अच्छा समय',
    kn: 'ಇಂದಿನ ಅತ್ಯುತ್ತಮ ಸಮಯ',
  },

  airTitle: { en: 'What is in the air', hi: 'हवा में क्या है', kn: 'ಗಾಳಿಯಲ್ಲಿ ಏನಿದೆ' },
  airMostly: { en: 'Mostly {name}', hi: 'ज़्यादातर {name}', kn: 'ಹೆಚ್ಚಾಗಿ {name}' },
  airLow: { en: 'All levels low', hi: 'सभी स्तर कम हैं', kn: 'ಎಲ್ಲ ಮಟ್ಟಗಳೂ ಕಡಿಮೆ' },
  airNone: { en: 'No readings yet', hi: 'अभी कोई माप नहीं', kn: 'ಇನ್ನೂ ಅಳತೆ ಇಲ್ಲ' },
  airLegend: {
    en: 'Share of the guide value',
    hi: 'मानक मान का हिस्सा',
    kn: 'ಮಾರ್ಗಸೂಚಿ ಮೌಲ್ಯದ ಪಾಲು',
  },
  pm25Note: { en: 'Fine particles', hi: 'महीन कण', kn: 'ಸೂಕ್ಷ್ಮ ಕಣಗಳು' },
  pm10Note: { en: 'Coarse particles', hi: 'मोटे कण', kn: 'ದೊಡ್ಡ ಕಣಗಳು' },
  no2Note: {
    en: 'Traffic gas',
    hi: 'ट्रैफ़िक से निकली गैस',
    kn: 'ವಾಹನಗಳಿಂದ ಬರುವ ಅನಿಲ',
  },
  o3Note: { en: 'Ground-level ozone', hi: 'ज़मीनी ओज़ोन', kn: 'ನೆಲಮಟ್ಟದ ಓಜೋನ್' },

  footer: {
    en: 'Advice follows the US AQI scale. General guidance, not medical advice.',
    hi: 'सलाह US AQI पैमाने पर आधारित है। यह सामान्य मार्गदर्शन है, चिकित्सकीय सलाह नहीं।',
    kn: 'ಸಲಹೆಗಳು US AQI ಮಾಪಕವನ್ನು ಆಧರಿಸಿವೆ. ಇದು ಸಾಮಾನ್ಯ ಮಾರ್ಗದರ್ಶನ, ವೈದ್ಯಕೀಯ ಸಲಹೆ ಅಲ್ಲ.',
  },
} as const;

export type CKey = keyof typeof TABLE;
export const COPY: CopyTable<CKey> = TABLE;
