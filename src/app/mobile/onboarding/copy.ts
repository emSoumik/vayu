/** Copy that only the first-run flow needs. en + hi + kn are all filled; fold into i18n/strings.ts once the design is final. */
import type { CopyTable } from '../copy';

export const ONB = {
  skip: { en: 'Skip', hi: 'छोड़ें', kn: 'ಬಿಟ್ಟುಬಿಡಿ' },
  skipAria: { en: 'Skip setup', hi: 'सेटअप छोड़ें', kn: 'ಸೆಟಪ್ ಬಿಟ್ಟುಬಿಡಿ' },
  getStarted: { en: 'Get started', hi: 'शुरू करें', kn: 'ಪ್ರಾರಂಭಿಸಿ' },
  value: {
    en: 'Know your air before you step out.',
    hi: 'बाहर निकलने से पहले अपनी हवा जानिए।',
    kn: 'ಹೊರಗೆ ಹೋಗುವ ಮೊದಲು ನಿಮ್ಮ ಗಾಳಿಯನ್ನು ತಿಳಿಯಿರಿ.',
  },
  benHourTitle: { en: 'Hour by hour', hi: 'घंटे दर घंटे', kn: 'ಗಂಟೆಯಿಂದ ಗಂಟೆಗೆ' },
  benHourSub: {
    en: 'See how the air changes through the day.',
    hi: 'देखें कि दिन भर हवा कैसे बदलती है।',
    kn: 'ದಿನವಿಡೀ ಗಾಳಿ ಹೇಗೆ ಬದಲಾಗುತ್ತದೆ ಎಂದು ನೋಡಿ.',
  },
  benRouteTitle: { en: 'Cleaner routes', hi: 'साफ़ रास्ते', kn: 'ಶುದ್ಧ ಮಾರ್ಗಗಳು' },
  benRouteSub: {
    en: 'Pick the way with the cleanest air.',
    hi: 'सबसे साफ़ हवा वाला रास्ता चुनें।',
    kn: 'ಅತ್ಯಂತ ಶುದ್ಧ ಗಾಳಿಯ ದಾರಿಯನ್ನು ಆರಿಸಿ.',
  },
  benAlertSub: {
    en: 'A nudge when the air turns heavy.',
    hi: 'हवा भारी होने पर एक हल्की सूचना।',
    kn: 'ಗಾಳಿ ಭಾರವಾದಾಗ ಒಂದು ಸೂಚನೆ.',
  },
  placeSub: {
    en: 'Choose the place you want to see first. You can add more later.',
    hi: 'पहले जिस जगह की हवा देखनी है, उसे चुनें। और जगहें बाद में जोड़ सकते हैं।',
    kn: 'ಮೊದಲು ಯಾವ ಸ್ಥಳವನ್ನು ನೋಡಬೇಕೋ ಅದನ್ನು ಆರಿಸಿ. ಇನ್ನಷ್ಟು ಸ್ಥಳಗಳನ್ನು ನಂತರ ಸೇರಿಸಬಹುದು.',
  },
  alertNote100: {
    en: 'A nudge once the air turns unhealthy for sensitive groups.',
    hi: 'हवा संवेदनशील लोगों के लिए अस्वस्थ होते ही सूचना मिलेगी।',
    kn: 'ಗಾಳಿ ಸೂಕ್ಷ್ಮ ವರ್ಗದವರಿಗೆ ಅನಾರೋಗ್ಯಕರವಾದ ತಕ್ಷಣ ಸೂಚನೆ ಸಿಗುತ್ತದೆ.',
  },
  alertNote150: {
    en: 'A nudge once the air turns unhealthy for everyone.',
    hi: 'हवा सभी के लिए अस्वस्थ होते ही सूचना मिलेगी।',
    kn: 'ಗಾಳಿ ಎಲ್ಲರಿಗೂ ಅನಾರೋಗ್ಯಕರವಾದ ತಕ್ಷಣ ಸೂಚನೆ ಸಿಗುತ್ತದೆ.',
  },
  themeTitle: {
    en: 'Pick your sky',
    hi: 'अपना आसमान चुनें',
    kn: 'ನಿಮ್ಮ ಆಕಾಶವನ್ನು ಆರಿಸಿ',
  },
  themeSub: {
    en: 'It takes the colour of your air. Change it anytime in You.',
    hi: 'यह आपकी हवा का रंग लेता है। इसे कभी भी "आप" में बदलें।',
    kn: 'ಇದು ನಿಮ್ಮ ಗಾಳಿಯ ಬಣ್ಣವನ್ನು ಪಡೆಯುತ್ತದೆ. "ನೀವು" ವಿಭಾಗದಲ್ಲಿ ಯಾವಾಗ ಬೇಕಾದರೂ ಬದಲಿಸಿ.',
  },
  placeFail: {
    en: 'That place could not be used. Try another one.',
    hi: 'यह जगह चुनी नहीं जा सकी। कोई और जगह आज़माएँ।',
    kn: 'ಆ ಸ್ಥಳವನ್ನು ಬಳಸಲಾಗಲಿಲ್ಲ. ಬೇರೆ ಸ್ಥಳವನ್ನು ಪ್ರಯತ್ನಿಸಿ.',
  },
} satisfies CopyTable<string>;
