/** Copy that only the first-run flow needs. en + hi are both filled; fold into i18n/strings.ts once the design is final. */
import type { CopyTable } from '../copy';

export const ONB = {
  skip: { en: 'Skip', hi: 'छोड़ें' },
  skipAria: { en: 'Skip setup', hi: 'सेटअप छोड़ें' },
  getStarted: { en: 'Get started', hi: 'शुरू करें' },
  value: {
    en: 'Know your air before you step out.',
    hi: 'बाहर निकलने से पहले अपनी हवा जानिए।',
  },
  benHourTitle: { en: 'Hour by hour', hi: 'घंटे दर घंटे' },
  benHourSub: {
    en: 'See how the air changes through the day.',
    hi: 'देखें कि दिन भर हवा कैसे बदलती है।',
  },
  benRouteTitle: { en: 'Cleaner routes', hi: 'साफ़ रास्ते' },
  benRouteSub: {
    en: 'Pick the way with the cleanest air.',
    hi: 'सबसे साफ़ हवा वाला रास्ता चुनें।',
  },
  benAlertSub: {
    en: 'A nudge when the air turns heavy.',
    hi: 'हवा भारी होने पर एक हल्की सूचना।',
  },
  placeSub: {
    en: 'Choose the place you want to see first. You can add more later.',
    hi: 'पहले जिस जगह की हवा देखनी है, उसे चुनें। और जगहें बाद में जोड़ सकते हैं।',
  },
  alertNote100: {
    en: 'A nudge once the air turns unhealthy for sensitive groups.',
    hi: 'हवा संवेदनशील लोगों के लिए अस्वस्थ होते ही सूचना मिलेगी।',
  },
  alertNote150: {
    en: 'A nudge once the air turns unhealthy for everyone.',
    hi: 'हवा सभी के लिए अस्वस्थ होते ही सूचना मिलेगी।',
  },
  themeTitle: {
    en: 'Pick your sky',
    hi: 'अपना आसमान चुनें',
  },
  themeSub: {
    en: 'It takes the colour of your air. Change it anytime in You.',
    hi: 'यह आपकी हवा का रंग लेता है। इसे कभी भी "आप" में बदलें।',
  },
  placeFail: {
    en: 'That place could not be used. Try another one.',
    hi: 'यह जगह चुनी नहीं जा सकी। कोई और जगह आज़माएँ।',
  },
} satisfies CopyTable<string>;
