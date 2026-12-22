/** Variant B (Bento): local en/hi copy. Pollutant names and one-liners are not in i18n/strings.ts, so they live here (fold into strings.ts if B is chosen). */
import type { CopyTable } from '../../copy';

export const COPY = {
  section: { en: 'Air today', hi: 'आज की हवा' },
  bestTime: { en: 'Best time', hi: 'सबसे अच्छा समय' },
  until: { en: 'until {time}', hi: '{time} तक' },
  tomorrow: { en: 'Tomorrow', hi: 'कल' },
  noWindow: {
    en: 'No clear window',
    hi: 'कोई साफ़ समय नहीं',
  },
  forecastOff: {
    en: 'Forecast unavailable',
    hi: 'पूर्वानुमान उपलब्ध नहीं',
  },
  bestAria: {
    en: 'Cleanest window: {from}, {until}. Air quality {band}.',
    hi: 'सबसे साफ़ समय: {from}, {until}। हवा की गुणवत्ता: {band}।',
  },
  bestAriaNone: {
    en: 'Cleanest window: none found.',
    hi: 'सबसे साफ़ समय: कोई नहीं मिला।',
  },
  dayAria: {
    en: 'Air quality across the day. The cleanest hours are highlighted.',
    hi: 'पूरे दिन की हवा की गुणवत्ता। सबसे साफ़ घंटे उभारे गए हैं।',
  },
  previewAria: {
    en: 'Show {time} in the air quality above',
    hi: 'ऊपर वायु गुणवत्ता में {time} दिखाएँ',
  },
  mainDriver: { en: 'Main driver', hi: 'मुख्य कारण' },
  noReadings: {
    en: 'No pollutant readings right now.',
    hi: 'अभी कोई प्रदूषक रीडिंग उपलब्ध नहीं।',
  },
  steady: { en: 'Steady', hi: 'स्थिर' },
  footBars: {
    en: 'Colours and bars show how close each pollutant is to its guide value.',
    hi: 'रंग और पट्टियाँ दिखाते हैं कि हर प्रदूषक अपने मानक मान के कितना क़रीब है।',
  },
  footArrows: {
    en: 'Arrows compare with {h} hours ago.',
    hi: 'तीर {h} घंटे पहले से तुलना करते हैं।',
  },
  shareAria: {
    en: '{share}% of the guide value',
    hi: 'मानक मान का {share}%',
  },
  timesAria: {
    en: '{x} times the guide value',
    hi: 'मानक मान का {x} गुना',
  },
  upAria: {
    en: 'up {n} from {h} hours ago',
    hi: '{h} घंटे पहले से {n} ज़्यादा',
  },
  downAria: {
    en: 'down {n} from {h} hours ago',
    hi: '{h} घंटे पहले से {n} कम',
  },
  steadyAria: {
    en: 'steady against {h} hours ago',
    hi: '{h} घंटे पहले जैसा',
  },
  name_pm25: { en: 'Fine particles', hi: 'महीन कण' },
  name_pm10: { en: 'Coarse dust', hi: 'मोटी धूल' },
  name_no2: { en: 'Traffic gas', hi: 'वाहनों की गैस' },
  name_o3: { en: 'Ozone', hi: 'ओज़ोन' },
  about_pm25: {
    en: 'Fine particles from smoke and traffic.',
    hi: 'धुएँ और ट्रैफ़िक से निकले महीन कण।',
  },
  about_pm10: {
    en: 'Dust from roads and building work.',
    hi: 'सड़कों और निर्माण से उठती धूल।',
  },
  about_no2: {
    en: 'Traffic gas from vehicle exhaust.',
    hi: 'वाहनों के धुएँ से निकली गैस।',
  },
  about_o3: {
    en: 'Made by sunlight on traffic fumes.',
    hi: 'धूप और वाहनों के धुएँ से बनती है।',
  },
} satisfies CopyTable<string>;
