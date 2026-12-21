/** You-tab copy that is not in i18n/strings.ts yet. Every key carries en + hi + kn. Fold into strings.ts once a design is chosen. */
import type { CopyTable } from '../copy';

export const YOU_COPY = {
  alertsWatch: { en: 'Alerts', hi: 'अलर्ट', kn: 'ಎಚ್ಚರಿಕೆಗಳು' },
  alertsFooter: {
    en: 'Alerts are raised only from fresh modelled AQI for the active place.',
    hi: 'अलर्ट सिर्फ़ सक्रिय जगह के ताज़ा मॉडल AQI से उठते हैं।',
    kn: 'ಎಚ್ಚರಿಕೆಗಳು ಸಕ್ರಿಯ ಸ್ಥಳದ ತಾಜಾ ಮಾದರಿ AQI ಆಧಾರದ ಮೇಲೆ ಮಾತ್ರ ಬರುತ್ತವೆ.',
  },
  edit: { en: 'Edit', hi: 'संपादित करें', kn: 'ಸಂಪಾದಿಸಿ' },
  defaultTag: { en: 'Default', hi: 'डिफ़ॉल्ट', kn: 'ಡೀಫಾಲ್ಟ್' },
  removeQ: {
    en: 'Remove {name}?',
    hi: '{name} हटाएँ?',
    kn: '{name} ತೆಗೆದುಹಾಕಬೇಕೆ?',
  },
  langSearch: { en: 'Search languages', hi: 'भाषा खोजें', kn: 'ಭಾಷೆ ಹುಡುಕಿ' },
  langClear: { en: 'Clear search', hi: 'खोज साफ़ करें', kn: 'ಹುಡುಕಾಟ ತೆರವುಗೊಳಿಸಿ' },
  langNone: {
    en: 'No languages match',
    hi: 'कोई भाषा नहीं मिली',
    kn: 'ಯಾವುದೇ ಭಾಷೆ ಹೊಂದಿಕೆಯಾಗಿಲ್ಲ',
  },
  langAdd: { en: 'Add language', hi: 'भाषा जोड़ें', kn: 'ಭಾಷೆ ಸೇರಿಸಿ' },
  langManage: { en: 'Manage', hi: 'प्रबंधित करें', kn: 'ನಿರ್ವಹಿಸಿ' },
  langSuggested: {
    en: 'Suggested for your device',
    hi: 'आपके डिवाइस के लिए सुझाव',
    kn: 'ನಿಮ್ಮ ಸಾಧನಕ್ಕೆ ಸೂಚಿಸಲಾಗಿದೆ',
  },
  langInstalled: { en: 'On this device', hi: 'इस डिवाइस पर', kn: 'ಈ ಸಾಧನದಲ್ಲಿ' },
  langIndian: {
    en: 'Regional Indian',
    hi: 'भारतीय भाषाएँ',
    kn: 'ಭಾರತೀಯ ಭಾಷೆಗಳು',
  },
  langWorld: { en: 'World languages', hi: 'अन्य भाषाएँ', kn: 'ಜಾಗತಿಕ ಭಾಷೆಗಳು' },
  langInstant: { en: 'Instant pack', hi: 'तुरंत उपलब्ध', kn: 'ತಕ್ಷಣ ಲಭ್ಯ' },
  langAvailable: {
    en: 'Available to download',
    hi: 'डाउनलोड के लिए उपलब्ध',
    kn: 'ಡೌನ್‌ಲೋಡ್‌ಗೆ ಲಭ್ಯ',
  },
  langBuiltIn: { en: 'Built-in', hi: 'पहले से मौजूद', kn: 'ಅಂತರ್ನಿರ್ಮಿತ' },
  langOfflineReady: {
    en: 'Saved on device',
    hi: 'डिवाइस पर सहेजा गया',
    kn: 'ಸಾಧನದಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ',
  },
  langDownload: { en: 'Download', hi: 'डाउनलोड', kn: 'ಡೌನ್‌ಲೋಡ್' },
  langDownloading: { en: '{pct}%', hi: '{pct}%', kn: '{pct}%' },
  langUpdate: { en: 'Update', hi: 'अपडेट', kn: 'ಅಪ್‌ಡೇಟ್' },
  langUpdateReady: {
    en: 'Update available',
    hi: 'अपडेट उपलब्ध है',
    kn: 'ಅಪ್‌ಡೇಟ್ ಲಭ್ಯವಿದೆ',
  },
  langRemove: { en: 'Remove', hi: 'हटाएँ', kn: 'ತೆಗೆದುಹಾಕಿ' },
  langRetry: { en: 'Retry', hi: 'फिर कोशिश करें', kn: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ' },
  langDownloadFailed: {
    en: "Couldn't download this language pack. Check your connection and try again.",
    hi: 'यह भाषा पैक डाउनलोड नहीं हो सका। अपना कनेक्शन जांचें और फिर कोशिश करें।',
    kn: 'ಈ ಭಾಷಾ ಪ್ಯಾಕ್ ಡೌನ್‌ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ನಿಮ್ಮ ಸಂಪರ್ಕವನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
  },
  langOfflineNote: {
    en: 'Saved packs work offline once downloaded.',
    hi: 'डाउनलोड होने के बाद भाषा पैक ऑफ़लाइन भी काम करते हैं।',
    kn: 'ಡೌನ್‌ಲೋಡ್ ಆದ ನಂತರ ಭಾಷಾ ಪ್ಯಾಕ್‌ಗಳು ಆಫ್‌ಲೈನ್‌ನಲ್ಲೂ ಕೆಲಸ ಮಾಡುತ್ತವೆ.',
  },
  langBgDetails: {
    en: 'Downloading details in background ({pct}%)',
    hi: 'बाक़ी विवरण बैकग्राउंड में डाउनलोड हो रहे हैं ({pct}%)',
    kn: 'ಹೆಚ್ಚುವರಿ ವಿವರಗಳು ಹಿನ್ನೆಲೆಯಲ್ಲಿ ಡೌನ್‌ಲೋಡ್ ಆಗುತ್ತಿವೆ ({pct}%)',
  },
  langFinishDetails: {
    en: 'Download remaining details',
    hi: 'बाक़ी विवरण डाउनलोड करें',
    kn: 'ಉಳಿದ ವಿವರಗಳನ್ನು ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ',
  },
  dataTitle: { en: 'Data', hi: 'डेटा', kn: 'ಡೇಟಾ' },
  sampleUse: {
    en: 'Use sample data',
    hi: 'नमूना डेटा इस्तेमाल करें',
    kn: 'ಮಾದರಿ ಡೇಟಾ ಬಳಸಿ',
  },
  sampleOn: {
    en: 'Sample data is on',
    hi: 'नमूना डेटा चालू है',
    kn: 'ಮಾದರಿ ಡೇಟಾ ಆನ್ ಆಗಿದೆ',
  },
  sampleFooter: {
    en: 'Shows illustrative readings instead of live air data, handy for demos and offline use. They are labelled Demo, and no air-quality requests are made while this is on.',
    hi: 'लाइव हवा के डेटा की जगह उदाहरण के लिए बनी रीडिंग दिखाता है। डेमो और ऑफ़लाइन इस्तेमाल के लिए उपयोगी। इन पर “डेमो” लिखा रहता है, और इसके चालू रहने तक हवा की गुणवत्ता के लिए कोई अनुरोध नहीं भेजा जाता।',
    kn: 'ಲೈವ್ ಗಾಳಿ ಡೇಟಾದ ಬದಲು ಉದಾಹರಣೆಯ ಮಾಪನಗಳನ್ನು ತೋರಿಸುತ್ತದೆ. ಡೆಮೊ ಮತ್ತು ಆಫ್‌ಲೈನ್ ಬಳಕೆಗೆ ಉಪಯುಕ್ತ. ಇವುಗಳಿಗೆ “ಡೆಮೊ” ಎಂದು ಲೇಬಲ್ ಇರುತ್ತದೆ, ಮತ್ತು ಇದು ಆನ್ ಇರುವಾಗ ಗಾಳಿಯ ಗುಣಮಟ್ಟಕ್ಕಾಗಿ ಯಾವುದೇ ವಿನಂತಿ ಕಳುಹಿಸಲಾಗುವುದಿಲ್ಲ.',
  },
  greetMorning: { en: 'Good morning', hi: 'सुप्रभात', kn: 'ಶುಭೋದಯ' },
  greetAfternoon: { en: 'Good afternoon', hi: 'नमस्कार', kn: 'ನಮಸ್ಕಾರ' },
  greetEvening: { en: 'Good evening', hi: 'शुभ संध्या', kn: 'ಶುಭ ಸಂಜೆ' },
  sampleCaption: {
    en: 'Demo readings. No live requests.',
    hi: 'डेमो रीडिंग। कोई लाइव अनुरोध नहीं।',
    kn: 'ಡೆಮೊ ಮಾಪನಗಳು. ಲೈವ್ ವಿನಂತಿಗಳಿಲ್ಲ.',
  },
  howMeasure: {
    en: 'How we measure',
    hi: 'हम कैसे मापते हैं',
    kn: 'ನಾವು ಹೇಗೆ ಅಳೆಯುತ್ತೇವೆ',
  },
  moreTitle: { en: 'More', hi: 'और जानकारी', kn: 'ಇನ್ನಷ್ಟು' },
  privacyTitle: { en: 'Privacy policy', hi: 'गोपनीयता नीति', kn: 'ಗೌಪ್ಯತಾ ನೀತಿ' },
  privacyCaption: {
    en: 'Local-first. No account required.',
    hi: 'सब कुछ आपके डिवाइस पर। किसी खाते की ज़रूरत नहीं।',
    kn: 'ಸ್ಥಳೀಯವಾಗಿ ಉಳಿಯುತ್ತದೆ. ಖಾತೆ ಅಗತ್ಯವಿಲ್ಲ.',
  },
  termsTitle: { en: 'Terms of use', hi: 'उपयोग की शर्तें', kn: 'ಬಳಕೆಯ ನಿಯಮಗಳು' },
  termsCaption: {
    en: 'Decision support, not medical advice.',
    hi: 'केवल जानकारी के लिए, चिकित्सीय सलाह नहीं।',
    kn: 'ಮಾಹಿತಿಗಾಗಿ ಮಾತ್ರ, ವೈದ್ಯಕೀಯ ಸಲಹೆಯಲ್ಲ.',
  },
  sourcesTitle: {
    en: 'Sources & credits',
    hi: 'स्रोत और श्रेय',
    kn: 'ಮೂಲಗಳು ಮತ್ತು ಕ್ರೆಡಿಟ್‌ಗಳು',
  },
  sourcesCaption: {
    en: 'Monitors, models, routes, and maps.',
    hi: 'मॉनिटर, मॉडल, रास्ते और नक्शे।',
    kn: 'ಮಾನಿಟರ್, ಮಾದರಿ, ಮಾರ್ಗಗಳು ಮತ್ತು ನಕ್ಷೆಗಳು.',
  },
  openFullPage: { en: 'Open full page', hi: 'पूरा पेज खोलें', kn: 'ಪೂರ್ಣ ಪುಟ ತೆರೆಯಿರಿ' },
} satisfies CopyTable<string>;
