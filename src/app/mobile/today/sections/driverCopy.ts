/** Variant B (Bento): local en/hi copy. Pollutant names and one-liners are not in i18n/strings.ts, so they live here (fold into strings.ts if B is chosen). */
import type { CopyTable } from '../../copy';

export const COPY = {
  section: { en: 'Air today', hi: 'आज की हवा' },
  until: { en: 'until {time}', hi: '{time} तक' },
  tomorrow: { en: 'Tomorrow', hi: 'कल' },
  dayAria: {
    en: 'Air quality across the day. The cleanest hours are highlighted.',
    hi: 'पूरे दिन की हवा की गुणवत्ता। सबसे साफ़ घंटे उभारे गए हैं।',
  },
  mainDriver: { en: 'Main driver', hi: 'मुख्य कारण' },
  noReadings: {
    en: 'No pollutant readings right now.',
    hi: 'अभी कोई प्रदूषक रीडिंग उपलब्ध नहीं।',
  },
  steady: { en: 'Steady', hi: 'स्थिर' },
  shareAria: {
    en: '{share}% of the guide value',
    hi: 'मानक मान का {share}%',
  },
  timesAria: {
    en: '{x} times the guide value',
    hi: 'मानक मान का {x} गुना',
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
