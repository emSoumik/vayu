/** Home-theme copy that is not in i18n/strings.ts yet. Every key carries en + hi. Names and one-line descriptions are what the picker, the preview bar and the toast show. */
import type { CopyTable } from '../copy';
import type { HomeTheme } from './store';

export const THEME_COPY = {
  groupTitle: { en: 'Home theme', hi: 'होम थीम' },
  groupFooter: {
    en: 'Tap a theme to try it on your real home screen first. Nothing changes until you choose it.',
    hi: 'किसी थीम पर टैप करके पहले उसे अपनी असली होम स्क्रीन पर देखें। चुनने तक कुछ नहीं बदलता।',
  },
  current: { en: 'Current', hi: 'मौजूदा' },
  calmName: { en: 'Calm', hi: 'शांत' },
  calmDesc: {
    en: "One soft wash of the air's colour, easing into the page.",
    hi: 'हवा के रंग की एक हल्की परत, जो नीचे पन्ने में घुल जाती है।',
  },
  bloomName: { en: 'Bloom', hi: 'बहार' },
  bloomDesc: {
    en: "A soft aura of the air's colour glows behind the number.",
    hi: 'हवा के रंग की एक कोमल आभा संख्या के पीछे चमकती है।',
  },
  horizonName: { en: 'Horizon', hi: 'क्षितिज' },
  horizonDesc: {
    en: 'The sky at the horizon, hour by hour. The air shows as a haze that rises higher as it worsens.',
    hi: 'हर घड़ी का क्षितिज का आसमान। हवा एक धुंध बनकर दिखती है, जो बिगड़ने पर ऊपर चढ़ती है।',
  },
  previewLabel: {
    en: 'Home theme preview',
    hi: 'होम थीम पूर्वावलोकन',
  },
  choose: { en: 'Choose', hi: 'चुनें' },
  selected: {
    en: '{name} theme selected',
    hi: '{name} थीम चुनी गई',
  },
} satisfies CopyTable<string>;

export type ThemeCopyKey = keyof typeof THEME_COPY;

/** Copy keys for each theme's name and description. */
export const THEME_KEYS: Record<
  HomeTheme,
  { name: ThemeCopyKey; desc: ThemeCopyKey }
> = {
  calm: { name: 'calmName', desc: 'calmDesc' },
  bloom: { name: 'bloomName', desc: 'bloomDesc' },
  horizon: { name: 'horizonName', desc: 'horizonDesc' },
};
