/** Variant B (Bento): local en/hi/kn copy. Pollutant names and one-liners are not in i18n/strings.ts, so they live here (fold into strings.ts if B is chosen). */
import type { CopyTable } from '../../copy';

export const COPY = {
  section: { en: 'Air today', hi: 'आज की हवा', kn: 'ಇಂದಿನ ಗಾಳಿ' },
  bestTime: { en: 'Best time', hi: 'सबसे अच्छा समय', kn: 'ಉತ್ತಮ ಸಮಯ' },
  until: { en: 'until {time}', hi: '{time} तक', kn: '{time} ವರೆಗೆ' },
  tomorrow: { en: 'Tomorrow', hi: 'कल', kn: 'ನಾಳೆ' },
  noWindow: {
    en: 'No clear window',
    hi: 'कोई साफ़ समय नहीं',
    kn: 'ಸ್ಪಷ್ಟ ಉತ್ತಮ ಸಮಯವಿಲ್ಲ',
  },
  forecastOff: {
    en: 'Forecast unavailable',
    hi: 'पूर्वानुमान उपलब्ध नहीं',
    kn: 'ಮುನ್ಸೂಚನೆ ಲಭ್ಯವಿಲ್ಲ',
  },
  bestAria: {
    en: 'Cleanest window: {from}, {until}. Air quality {band}.',
    hi: 'सबसे साफ़ समय: {from}, {until}। हवा की गुणवत्ता: {band}।',
    kn: 'ಅತಿ ಶುದ್ಧ ಸಮಯ: {from}, {until}. ಗಾಳಿಯ ಗುಣಮಟ್ಟ: {band}.',
  },
  bestAriaNone: {
    en: 'Cleanest window: none found.',
    hi: 'सबसे साफ़ समय: कोई नहीं मिला।',
    kn: 'ಅತಿ ಶುದ್ಧ ಸಮಯ: ಯಾವುದೂ ಸಿಗಲಿಲ್ಲ.',
  },
  dayAria: {
    en: 'Air quality across the day. The cleanest hours are highlighted.',
    hi: 'पूरे दिन की हवा की गुणवत्ता। सबसे साफ़ घंटे उभारे गए हैं।',
    kn: 'ದಿನವಿಡೀ ಗಾಳಿಯ ಗುಣಮಟ್ಟ. ಅತಿ ಶುದ್ಧ ಗಂಟೆಗಳನ್ನು ಹೈಲೈಟ್ ಮಾಡಲಾಗಿದೆ.',
  },
  previewAria: {
    en: 'Show {time} in the air quality above',
    hi: 'ऊपर वायु गुणवत्ता में {time} दिखाएँ',
    kn: 'ಮೇಲಿನ ಗಾಳಿಯ ಗುಣಮಟ್ಟದಲ್ಲಿ {time} ತೋರಿಸಿ',
  },
  mainDriver: { en: 'Main driver', hi: 'मुख्य कारण', kn: 'ಮುಖ್ಯ ಕಾರಣ' },
  noReadings: {
    en: 'No pollutant readings right now.',
    hi: 'अभी कोई प्रदूषक रीडिंग उपलब्ध नहीं।',
    kn: 'ಈಗ ಮಾಲಿನ್ಯಕಾರಕ ಓದುಗಳು ಲಭ್ಯವಿಲ್ಲ.',
  },
  steady: { en: 'Steady', hi: 'स्थिर', kn: 'ಸ್ಥಿರ' },
  footBars: {
    en: 'Colours and bars show how close each pollutant is to its guide value.',
    hi: 'रंग और पट्टियाँ दिखाते हैं कि हर प्रदूषक अपने मानक मान के कितना क़रीब है।',
    kn: 'ಬಣ್ಣ ಮತ್ತು ಪಟ್ಟಿಗಳು ಪ್ರತಿ ಮಾಲಿನ್ಯಕಾರಕ ತನ್ನ ಮಾರ್ಗಸೂಚಿ ಮೌಲ್ಯಕ್ಕೆ ಎಷ್ಟು ಹತ್ತಿರವಿದೆ ಎಂದು ತೋರಿಸುತ್ತವೆ.',
  },
  footArrows: {
    en: 'Arrows compare with {h} hours ago.',
    hi: 'तीर {h} घंटे पहले से तुलना करते हैं।',
    kn: 'ಬಾಣಗಳು {h} ಗಂಟೆಗಳ ಹಿಂದಿನದರೊಂದಿಗೆ ಹೋಲಿಸುತ್ತವೆ.',
  },
  shareAria: {
    en: '{share}% of the guide value',
    hi: 'मानक मान का {share}%',
    kn: 'ಮಾರ್ಗಸೂಚಿ ಮೌಲ್ಯದ {share}%',
  },
  timesAria: {
    en: '{x} times the guide value',
    hi: 'मानक मान का {x} गुना',
    kn: 'ಮಾರ್ಗಸೂಚಿ ಮೌಲ್ಯದ {x} ಪಟ್ಟು',
  },
  upAria: {
    en: 'up {n} from {h} hours ago',
    hi: '{h} घंटे पहले से {n} ज़्यादा',
    kn: '{h} ಗಂಟೆ ಹಿಂದಿಗಿಂತ {n} ಹೆಚ್ಚು',
  },
  downAria: {
    en: 'down {n} from {h} hours ago',
    hi: '{h} घंटे पहले से {n} कम',
    kn: '{h} ಗಂಟೆ ಹಿಂದಿಗಿಂತ {n} ಕಡಿಮೆ',
  },
  steadyAria: {
    en: 'steady against {h} hours ago',
    hi: '{h} घंटे पहले जैसा',
    kn: '{h} ಗಂಟೆ ಹಿಂದಿನಂತೆಯೇ',
  },
  name_pm25: { en: 'Fine particles', hi: 'महीन कण', kn: 'ಸೂಕ್ಷ್ಮ ಕಣಗಳು' },
  name_pm10: { en: 'Coarse dust', hi: 'मोटी धूल', kn: 'ಒರಟು ಧೂಳು' },
  name_no2: { en: 'Traffic gas', hi: 'वाहनों की गैस', kn: 'ವಾಹನ ಅನಿಲ' },
  name_o3: { en: 'Ozone', hi: 'ओज़ोन', kn: 'ಓಝೋನ್' },
  about_pm25: {
    en: 'Fine particles from smoke and traffic.',
    hi: 'धुएँ और ट्रैफ़िक से निकले महीन कण।',
    kn: 'ಹೊಗೆ ಮತ್ತು ವಾಹನಗಳಿಂದ ಬರುವ ಸೂಕ್ಷ್ಮ ಕಣಗಳು.',
  },
  about_pm10: {
    en: 'Dust from roads and building work.',
    hi: 'सड़कों और निर्माण से उठती धूल।',
    kn: 'ರಸ್ತೆ ಮತ್ತು ನಿರ್ಮಾಣದಿಂದ ಏಳುವ ಧೂಳು.',
  },
  about_no2: {
    en: 'Traffic gas from vehicle exhaust.',
    hi: 'वाहनों के धुएँ से निकली गैस।',
    kn: 'ವಾಹನಗಳ ಹೊಗೆಯಿಂದ ಬರುವ ಅನಿಲ.',
  },
  about_o3: {
    en: 'Made by sunlight on traffic fumes.',
    hi: 'धूप और वाहनों के धुएँ से बनती है।',
    kn: 'ಬಿಸಿಲು ಮತ್ತು ವಾಹನ ಹೊಗೆಯಿಂದ ಉಂಟಾಗುತ್ತದೆ.',
  },
} satisfies CopyTable<string>;
