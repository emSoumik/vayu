/** Words for the freshness line and its sheet. */
import type { CopyTable } from '../copy';

export const FRESH_COPY = {
  title: { en: 'About this reading', hi: 'इस रीडिंग के बारे में' },
  fetched: { en: 'Fetched', hi: 'लिया गया' },
  readingFor: { en: 'Reading for', hi: 'रीडिंग का समय' },
  source: { en: 'Source', hi: 'स्रोत' },
  place: { en: 'Covers', hi: 'क्षेत्र' },
  trustModelled: {
    en: 'An estimate, not a street sensor',
    hi: 'अनुमान है, सड़क का सेंसर नहीं',
  },
  modelled: {
    en: 'Worked out from weather and air models for this spot. A monitor right next to you may read a little differently.',
    hi: 'इस जगह के लिए मौसम और हवा के मॉडल से निकाला गया। आपके ठीक पास का मॉनिटर थोड़ा अलग पढ़ सकता है।',
  },
  headCached: {
    en: 'Saved on this device',
    hi: 'इस डिवाइस पर सहेजा गया',
  },
  headOffline: {
    en: 'You are offline',
    hi: 'आप ऑफ़लाइन हैं',
  },
  headDemo: { en: 'Sample data', hi: 'नमूना डेटा' },
  cached: {
    en: 'The last good reading, kept for when there is no signal. It may be out of date.',
    hi: 'आख़िरी अच्छी रीडिंग, बिना सिग्नल के लिए रखी गई। यह पुरानी हो सकती है।',
  },
  offline: {
    en: 'The last saved reading is shown until you are back online.',
    hi: 'ऑनलाइन होने तक आख़िरी सहेजी गई रीडिंग दिखाई जा रही है।',
  },
  demo: {
    en: 'Illustrative sample data. Not a real reading.',
    hi: 'उदाहरण के लिए नमूना डेटा, असली रीडिंग नहीं।',
  },
  aheadBody: {
    en: 'Hours after now are forecasts and can change.',
    hi: 'अभी के बाद के घंटे पूर्वानुमान हैं और बदल सकते हैं।',
  },
  refresh: { en: 'Refresh now', hi: 'अभी रिफ़्रेश करें' },
  updating: { en: 'Updating…', hi: 'अपडेट हो रहा है…' },
  disclaimer: {
    en: 'General information, not medical advice.',
    hi: 'सामान्य जानकारी, चिकित्सकीय सलाह नहीं।',
  },
  unknown: { en: 'Not available', hi: 'उपलब्ध नहीं' },
  ariaLine: {
    en: 'Data freshness. Opens details.',
    hi: 'डेटा कितना ताज़ा है। विवरण खोलता है।',
  },
  forecastAt: {
    en: 'Forecast for {time}',
    hi: '{time} का पूर्वानुमान',
  },
  earlierAt: {
    en: 'Earlier today at {time}',
    hi: 'आज पहले {time} पर',
  },
} satisfies CopyTable<string>;
