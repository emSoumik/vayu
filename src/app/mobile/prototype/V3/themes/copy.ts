/** Home-theme copy that is not in i18n/strings.ts yet. Every key carries en + hi + kn. Names and one-line descriptions are what the picker, the preview bar and the toast show. */
import type { CopyTable } from '../copy';
import type { HomeTheme } from './store';

export const THEME_COPY = {
  groupTitle: { en: 'Home theme', hi: 'होम थीम', kn: 'ಹೋಮ್ ಥೀಮ್' },
  groupFooter: {
    en: 'Tap a theme to try it on your real home screen first. Nothing changes until you choose it.',
    hi: 'किसी थीम पर टैप करके पहले उसे अपनी असली होम स्क्रीन पर देखें। चुनने तक कुछ नहीं बदलता।',
    kn: 'ಥೀಮ್ ಮೇಲೆ ಟ್ಯಾಪ್ ಮಾಡಿ, ಮೊದಲು ನಿಮ್ಮ ನಿಜವಾದ ಹೋಮ್ ಸ್ಕ್ರೀನ್‌ನಲ್ಲಿ ನೋಡಿ. ನೀವು ಆರಿಸುವವರೆಗೆ ಏನೂ ಬದಲಾಗುವುದಿಲ್ಲ.',
  },
  current: { en: 'Current', hi: 'मौजूदा', kn: 'ಪ್ರಸ್ತುತ' },
  calmName: { en: 'Calm', hi: 'शांत', kn: 'ಶಾಂತ' },
  calmDesc: {
    en: "One soft wash of the air's colour, easing into the page.",
    hi: 'हवा के रंग की एक हल्की परत, जो नीचे पन्ने में घुल जाती है।',
    kn: 'ಗಾಳಿಯ ಬಣ್ಣದ ಒಂದು ಮೃದು ಪದರ, ಕೆಳಗಿನ ಪುಟದಲ್ಲಿ ಕರಗುತ್ತದೆ.',
  },
  bloomName: { en: 'Bloom', hi: 'बहार', kn: 'ಅರಳು' },
  bloomDesc: {
    en: 'The colour opens from behind the number and spreads outward.',
    hi: 'रंग संख्या के पीछे से खिलकर चारों ओर फैलता है।',
    kn: 'ಬಣ್ಣ ಸಂಖ್ಯೆಯ ಹಿಂದಿನಿಂದ ಅರಳಿ ಸುತ್ತಲೂ ಹರಡುತ್ತದೆ.',
  },
  horizonName: { en: 'Horizon', hi: 'क्षितिज', kn: 'ಕ್ಷಿತಿಜ' },
  horizonDesc: {
    en: 'Fine lines of wind, calm when the air is clean and crowded when it is not.',
    hi: 'हवा की बारीक रेखाएँ, साफ़ हवा में शांत और प्रदूषित हवा में घनी।',
    kn: 'ಗಾಳಿಯ ಸೂಕ್ಷ್ಮ ಗೆರೆಗಳು, ಗಾಳಿ ಶುದ್ಧವಾಗಿದ್ದಾಗ ಶಾಂತ, ಇಲ್ಲದಿದ್ದಾಗ ದಟ್ಟ.',
  },
  previewLabel: { en: 'Home theme preview', hi: 'होम थीम पूर्वावलोकन', kn: 'ಹೋಮ್ ಥೀಮ್ ಮುನ್ನೋಟ' },
  choose: { en: 'Choose', hi: 'चुनें', kn: 'ಆಯ್ಕೆಮಾಡಿ' },
  selected: { en: '{name} theme selected', hi: '{name} थीम चुनी गई', kn: '{name} ಥೀಮ್ ಆಯ್ಕೆಮಾಡಲಾಗಿದೆ' },
} satisfies CopyTable<string>;

export type ThemeCopyKey = keyof typeof THEME_COPY;

/** Copy keys for each theme's name and description. */
export const THEME_KEYS: Record<HomeTheme, { name: ThemeCopyKey; desc: ThemeCopyKey }> = {
  calm: { name: 'calmName', desc: 'calmDesc' },
  bloom: { name: 'bloomName', desc: 'bloomDesc' },
  horizon: { name: 'horizonName', desc: 'horizonDesc' },
};
