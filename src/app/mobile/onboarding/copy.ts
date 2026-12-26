/** Copy that only the first run needs. */
import type { CopyTable } from '../copy';

export const ONB = {
  value: {
    en: 'Know your air before you step out.',
    hi: 'बाहर निकलने से पहले अपनी हवा जानिए।',
  },
  approx: {
    en: 'An approximate location is enough.',
    hi: 'अनुमानित लोकेशन भी काफ़ी है।',
  },
  near: { en: 'Your approximate location', hi: 'आपकी अनुमानित लोकेशन' },
  choose: { en: 'Choose a place', hi: 'कोई जगह चुनें' },
  startIn: { en: 'Start in {city}', hi: '{city} से शुरू करें' },
  retry: { en: 'Try again', hi: 'फिर कोशिश करें' },
  finding: { en: 'Finding your air', hi: 'आपकी हवा खोज रहे हैं' },
  denied: {
    en: 'No location needed.',
    hi: 'लोकेशन ज़रूरी नहीं है।',
  },
  deniedSub: {
    en: 'Pick a place and Vayu starts there.',
    hi: 'कोई जगह चुनें, वायु वहीं से शुरू होगा।',
  },
  lost: {
    en: 'Couldn’t find you this time.',
    hi: 'इस बार आपकी लोकेशन नहीं मिली।',
  },
  lostSub: {
    en: 'Your phone didn’t share a location.',
    hi: 'आपके फ़ोन ने लोकेशन नहीं दी।',
  },
  skip: { en: 'Skip', hi: 'छोड़ें' },
  skipAria: { en: 'Skip setup', hi: 'सेटअप छोड़ें' },
  language: { en: 'Language: {name}', hi: 'भाषा: {name}' },
} satisfies CopyTable<string>;
