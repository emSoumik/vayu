/** Text for the place search that is not in i18n/strings.ts. Every key has English and Hindi. */
import type { CopyTable } from '../copy';

export type SearchKey =
  | 'recent'
  | 'clearRecent'
  | 'savedTag'
  | 'current'
  | 'tip'
  | 'offline'
  | 'gpsDenied'
  | 'gpsInsecure'
  | 'gpsNaming'
  | 'foundOne'
  | 'foundMany'
  | 'aqi'
  | 'results'
  | 'placeholderAny'
  | 'tipAny'
  | 'catStation'
  | 'catBusStop'
  | 'catBusStation'
  | 'catAirport'
  | 'catFood'
  | 'catShop'
  | 'catHealth'
  | 'catSchool'
  | 'catPark'
  | 'catHotel'
  | 'catWorship'
  | 'catStreet'
  | 'catArea'
  | 'catPlace';

export type RoutesCoverageKey = 'title' | 'body';

/** Shown on the Routes tab when an end of the trip is outside India (routes rate air with Indian monitors only). */
export const ROUTES_COVERAGE_COPY: CopyTable<RoutesCoverageKey> = {
  title: {
    en: 'Routes cover Indian cities for now',
    hi: 'रूट अभी भारतीय शहरों के लिए हैं',
  },
  body: {
    en: 'Places and air quality work anywhere. Choose a start and a destination in India to compare routes.',
    hi: 'जगहें और वायु गुणवत्ता कहीं भी काम करती हैं। रूट की तुलना के लिए भारत में शुरुआत और गंतव्य चुनें।',
  },
};

export const SEARCH_COPY: CopyTable<SearchKey> = {
  recent: { en: 'Recent', hi: 'हाल की खोजें' },
  clearRecent: {
    en: 'Clear recent searches',
    hi: 'हाल की खोजें साफ़ करें',
  },
  savedTag: { en: 'Saved', hi: 'सहेजा गया' },
  current: { en: 'Current place', hi: 'मौजूदा जगह' },
  tip: {
    en: 'Check the spelling or try a nearby city.',
    hi: 'वर्तनी जाँचें या पास का कोई शहर आज़माएँ।',
  },
  offline: {
    en: "You're offline. Saved places still work.",
    hi: 'आप ऑफ़लाइन हैं। सहेजे गए स्थान अब भी काम करते हैं।',
  },
  gpsDenied: {
    en: 'Location is off for Vayu. Turn it on in your browser or phone settings, then try again.',
    hi: 'वायु के लिए लोकेशन बंद है। ब्राउज़र या फ़ोन की सेटिंग में इसे चालू करें, फिर दोबारा कोशिश करें।',
  },
  gpsInsecure: {
    en: 'Location needs a secure HTTPS connection. Open Vayu over HTTPS to use your current location.',
    hi: 'लोकेशन के लिए सुरक्षित HTTPS कनेक्शन ज़रूरी है। अपनी मौजूदा जगह पाने के लिए वायु को HTTPS पर खोलें।',
  },
  gpsNaming: {
    en: 'Finding your area…',
    hi: 'आपका इलाका खोज रहे हैं…',
  },
  foundOne: { en: '1 place found', hi: '1 जगह मिली' },
  foundMany: {
    en: '{n} places found',
    hi: '{n} जगहें मिलीं',
  },
  aqi: { en: 'AQI {n}, {band}', hi: 'AQI {n}, {band}' },
  results: { en: 'Search results', hi: 'खोज के नतीजे' },
  placeholderAny: {
    en: 'Place, station or address',
    hi: 'जगह, स्टेशन या पता',
  },
  tipAny: {
    en: 'Try a landmark, area or street name.',
    hi: 'कोई लैंडमार्क, इलाका या सड़क का नाम आज़माएँ।',
  },
  catStation: { en: 'Station', hi: 'स्टेशन' },
  catBusStop: { en: 'Bus stop', hi: 'बस स्टॉप' },
  catBusStation: { en: 'Bus station', hi: 'बस स्टेशन' },
  catAirport: { en: 'Airport', hi: 'हवाई अड्डा' },
  catFood: { en: 'Food and drink', hi: 'खान-पान' },
  catShop: { en: 'Shop', hi: 'दुकान' },
  catHealth: { en: 'Health', hi: 'स्वास्थ्य' },
  catSchool: {
    en: 'School or college',
    hi: 'स्कूल या कॉलेज',
  },
  catPark: { en: 'Park', hi: 'पार्क' },
  catHotel: { en: 'Hotel', hi: 'होटल' },
  catWorship: { en: 'Place of worship', hi: 'पूजा स्थल' },
  catStreet: { en: 'Street', hi: 'सड़क' },
  catArea: { en: 'Area', hi: 'इलाका' },
  catPlace: { en: 'Place', hi: 'जगह' },
};
