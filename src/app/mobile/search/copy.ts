/** Text for the place search that is not in i18n/strings.ts. Every key has English, Hindi and Kannada. */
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
    kn: 'ಮಾರ್ಗಗಳು ಸದ್ಯಕ್ಕೆ ಭಾರತೀಯ ನಗರಗಳಿಗೆ ಮಾತ್ರ',
  },
  body: {
    en: 'Places and air quality work anywhere. Choose a start and a destination in India to compare routes.',
    hi: 'जगहें और वायु गुणवत्ता कहीं भी काम करती हैं। रूट की तुलना के लिए भारत में शुरुआत और गंतव्य चुनें।',
    kn: 'ಸ್ಥಳಗಳು ಮತ್ತು ಗಾಳಿಯ ಗುಣಮಟ್ಟ ಎಲ್ಲಿಯಾದರೂ ಕೆಲಸ ಮಾಡುತ್ತವೆ. ಮಾರ್ಗಗಳನ್ನು ಹೋಲಿಸಲು ಭಾರತದಲ್ಲಿ ಆರಂಭ ಮತ್ತು ಗಮ್ಯವನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
  },
};

export const SEARCH_COPY: CopyTable<SearchKey> = {
  recent: { en: 'Recent', hi: 'हाल की खोजें', kn: 'ಇತ್ತೀಚಿನ ಹುಡುಕಾಟಗಳು' },
  clearRecent: {
    en: 'Clear recent searches',
    hi: 'हाल की खोजें साफ़ करें',
    kn: 'ಇತ್ತೀಚಿನ ಹುಡುಕಾಟಗಳನ್ನು ತೆರವುಗೊಳಿಸಿ',
  },
  savedTag: { en: 'Saved', hi: 'सहेजा गया', kn: 'ಉಳಿಸಲಾಗಿದೆ' },
  current: { en: 'Current place', hi: 'मौजूदा जगह', kn: 'ಪ್ರಸ್ತುತ ಸ್ಥಳ' },
  tip: {
    en: 'Check the spelling or try a nearby city.',
    hi: 'वर्तनी जाँचें या पास का कोई शहर आज़माएँ।',
    kn: 'ಕಾಗುಣಿತ ಪರಿಶೀಲಿಸಿ ಅಥವಾ ಹತ್ತಿರದ ನಗರವನ್ನು ಪ್ರಯತ್ನಿಸಿ.',
  },
  offline: {
    en: "You're offline. Saved places still work.",
    hi: 'आप ऑफ़लाइन हैं। सहेजे गए स्थान अब भी काम करते हैं।',
    kn: 'ನೀವು ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿದ್ದೀರಿ. ಉಳಿಸಿದ ಸ್ಥಳಗಳು ಈಗಲೂ ಕೆಲಸ ಮಾಡುತ್ತವೆ.',
  },
  gpsDenied: {
    en: 'Location is off for Vayu. Turn it on in your browser or phone settings, then try again.',
    hi: 'वायु के लिए लोकेशन बंद है। ब्राउज़र या फ़ोन की सेटिंग में इसे चालू करें, फिर दोबारा कोशिश करें।',
    kn: 'ವಾಯುಗೆ ಸ್ಥಳ ಸೇವೆ ಆಫ್ ಆಗಿದೆ. ಬ್ರೌಸರ್ ಅಥವಾ ಫೋನ್ ಸೆಟ್ಟಿಂಗ್‌ಗಳಲ್ಲಿ ಅದನ್ನು ಆನ್ ಮಾಡಿ, ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
  },
  gpsInsecure: {
    en: 'Location needs a secure HTTPS connection. Open Vayu over HTTPS to use your current location.',
    hi: 'लोकेशन के लिए सुरक्षित HTTPS कनेक्शन ज़रूरी है। अपनी मौजूदा जगह पाने के लिए वायु को HTTPS पर खोलें।',
    kn: 'ಸ್ಥಳ ಸೇವೆಗೆ ಸುರಕ್ಷಿತ HTTPS ಸಂಪರ್ಕ ಬೇಕು. ನಿಮ್ಮ ಪ್ರಸ್ತುತ ಸ್ಥಳವನ್ನು ಬಳಸಲು ವಾಯುವನ್ನು HTTPS ನಲ್ಲಿ ತೆರೆಯಿರಿ.',
  },
  gpsNaming: {
    en: 'Finding your area…',
    hi: 'आपका इलाका खोज रहे हैं…',
    kn: 'ನಿಮ್ಮ ಪ್ರದೇಶವನ್ನು ಹುಡುಕಲಾಗುತ್ತಿದೆ…',
  },
  foundOne: { en: '1 place found', hi: '1 जगह मिली', kn: '1 ಸ್ಥಳ ಸಿಕ್ಕಿದೆ' },
  foundMany: {
    en: '{n} places found',
    hi: '{n} जगहें मिलीं',
    kn: '{n} ಸ್ಥಳಗಳು ಸಿಕ್ಕಿವೆ',
  },
  aqi: { en: 'AQI {n}, {band}', hi: 'AQI {n}, {band}', kn: 'AQI {n}, {band}' },
  results: { en: 'Search results', hi: 'खोज के नतीजे', kn: 'ಹುಡುಕಾಟದ ಫಲಿತಾಂಶಗಳು' },
  placeholderAny: {
    en: 'Place, station or address',
    hi: 'जगह, स्टेशन या पता',
    kn: 'ಸ್ಥಳ, ನಿಲ್ದಾಣ ಅಥವಾ ವಿಳಾಸ',
  },
  tipAny: {
    en: 'Try a landmark, area or street name.',
    hi: 'कोई लैंडमार्क, इलाका या सड़क का नाम आज़माएँ।',
    kn: 'ಗುರುತು, ಪ್ರದೇಶ ಅಥವಾ ರಸ್ತೆಯ ಹೆಸರನ್ನು ಪ್ರಯತ್ನಿಸಿ.',
  },
  catStation: { en: 'Station', hi: 'स्टेशन', kn: 'ನಿಲ್ದಾಣ' },
  catBusStop: { en: 'Bus stop', hi: 'बस स्टॉप', kn: 'ಬಸ್ ನಿಲುಗಡೆ' },
  catBusStation: { en: 'Bus station', hi: 'बस स्टेशन', kn: 'ಬಸ್ ನಿಲ್ದಾಣ' },
  catAirport: { en: 'Airport', hi: 'हवाई अड्डा', kn: 'ವಿಮಾನ ನಿಲ್ದಾಣ' },
  catFood: { en: 'Food and drink', hi: 'खान-पान', kn: 'ಆಹಾರ ಮತ್ತು ಪಾನೀಯ' },
  catShop: { en: 'Shop', hi: 'दुकान', kn: 'ಅಂಗಡಿ' },
  catHealth: { en: 'Health', hi: 'स्वास्थ्य', kn: 'ಆರೋಗ್ಯ' },
  catSchool: {
    en: 'School or college',
    hi: 'स्कूल या कॉलेज',
    kn: 'ಶಾಲೆ ಅಥವಾ ಕಾಲೇಜು',
  },
  catPark: { en: 'Park', hi: 'पार्क', kn: 'ಉದ್ಯಾನ' },
  catHotel: { en: 'Hotel', hi: 'होटल', kn: 'ಹೋಟೆಲ್' },
  catWorship: { en: 'Place of worship', hi: 'पूजा स्थल', kn: 'ಪೂಜಾ ಸ್ಥಳ' },
  catStreet: { en: 'Street', hi: 'सड़क', kn: 'ರಸ್ತೆ' },
  catArea: { en: 'Area', hi: 'इलाका', kn: 'ಪ್ರದೇಶ' },
  catPlace: { en: 'Place', hi: 'जगह', kn: 'ಸ್ಥಳ' },
};
