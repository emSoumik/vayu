/** You-tab copy that is not in i18n/strings.ts yet. Every key carries en + hi. Fold into strings.ts once a design is chosen. */
import type { CopyTable } from '../copy';

export const YOU_COPY = {
  alertsWatch: { en: 'Alerts', hi: 'अलर्ट' },
  alertsFooter: {
    en: 'Alerts are raised only from fresh modelled AQI for the active place.',
    hi: 'अलर्ट सिर्फ़ सक्रिय जगह के ताज़ा मॉडल AQI से उठते हैं।',
  },
  edit: { en: 'Edit', hi: 'संपादित करें' },
  defaultTag: { en: 'Default', hi: 'डिफ़ॉल्ट' },
  removeQ: {
    en: 'Remove {name}?',
    hi: '{name} हटाएँ?',
  },
  langSearch: { en: 'Search languages', hi: 'भाषा खोजें' },
  langClear: { en: 'Clear search', hi: 'खोज साफ़ करें' },
  langNone: {
    en: 'No languages match',
    hi: 'कोई भाषा नहीं मिली',
  },
  langAdd: { en: 'Add language', hi: 'भाषा जोड़ें' },
  langManage: { en: 'Manage', hi: 'प्रबंधित करें' },
  langSuggested: {
    en: 'Suggested for your device',
    hi: 'आपके डिवाइस के लिए सुझाव',
  },
  langInstalled: { en: 'On this device', hi: 'इस डिवाइस पर' },
  langIndian: {
    en: 'Regional Indian',
    hi: 'भारतीय भाषाएँ',
  },
  langWorld: { en: 'World languages', hi: 'अन्य भाषाएँ' },
  langInstant: { en: 'Instant pack', hi: 'तुरंत उपलब्ध' },
  langAvailable: {
    en: 'Available to download',
    hi: 'डाउनलोड के लिए उपलब्ध',
  },
  langBuiltIn: { en: 'Built-in', hi: 'पहले से मौजूद' },
  langOfflineReady: {
    en: 'Saved on device',
    hi: 'डिवाइस पर सहेजा गया',
  },
  langDownload: { en: 'Download', hi: 'डाउनलोड' },
  langDownloading: { en: '{pct}%', hi: '{pct}%' },
  langUpdate: { en: 'Update', hi: 'अपडेट' },
  langUpdateReady: {
    en: 'Update available',
    hi: 'अपडेट उपलब्ध है',
  },
  langRemove: { en: 'Remove', hi: 'हटाएँ' },
  langRetry: { en: 'Retry', hi: 'फिर कोशिश करें' },
  langDownloadFailed: {
    en: "Couldn't download this language pack. Check your connection and try again.",
    hi: 'यह भाषा पैक डाउनलोड नहीं हो सका। अपना कनेक्शन जांचें और फिर कोशिश करें।',
  },
  langOfflineNote: {
    en: 'Saved packs work offline once downloaded.',
    hi: 'डाउनलोड होने के बाद भाषा पैक ऑफ़लाइन भी काम करते हैं।',
  },
  langBgDetails: {
    en: 'Downloading details in background ({pct}%)',
    hi: 'बाक़ी विवरण बैकग्राउंड में डाउनलोड हो रहे हैं ({pct}%)',
  },
  langFinishDetails: {
    en: 'Download remaining details',
    hi: 'बाक़ी विवरण डाउनलोड करें',
  },
  dataTitle: { en: 'Data', hi: 'डेटा' },
  sampleUse: {
    en: 'Use sample data',
    hi: 'नमूना डेटा इस्तेमाल करें',
  },
  sampleOn: {
    en: 'Sample data is on',
    hi: 'नमूना डेटा चालू है',
  },
  sampleFooter: {
    en: 'Shows illustrative readings instead of live air data, handy for demos and offline use. They are labelled Demo, and no air-quality requests are made while this is on.',
    hi: 'लाइव हवा के डेटा की जगह उदाहरण के लिए बनी रीडिंग दिखाता है। डेमो और ऑफ़लाइन इस्तेमाल के लिए उपयोगी। इन पर “डेमो” लिखा रहता है, और इसके चालू रहने तक हवा की गुणवत्ता के लिए कोई अनुरोध नहीं भेजा जाता।',
  },
  greetMorning: { en: 'Good morning', hi: 'सुप्रभात' },
  greetAfternoon: { en: 'Good afternoon', hi: 'नमस्कार' },
  greetEvening: { en: 'Good evening', hi: 'शुभ संध्या' },
  sampleCaption: {
    en: 'Demo readings. No live requests.',
    hi: 'डेमो रीडिंग। कोई लाइव अनुरोध नहीं।',
  },
  howSub: {
    en: 'Where the numbers come from.',
    hi: 'ये आँकड़े कहाँ से आते हैं।',
  },
  howMeasure: {
    en: 'How we measure',
    hi: 'हम कैसे मापते हैं',
  },
  moreTitle: { en: 'More', hi: 'और जानकारी' },
  privacyTitle: { en: 'Privacy policy', hi: 'गोपनीयता नीति' },
  privacyCaption: {
    en: 'Local-first. No account required.',
    hi: 'सब कुछ आपके डिवाइस पर। किसी खाते की ज़रूरत नहीं।',
  },
  termsTitle: { en: 'Terms of use', hi: 'उपयोग की शर्तें' },
  termsCaption: {
    en: 'Decision support, not medical advice.',
    hi: 'केवल जानकारी के लिए, चिकित्सीय सलाह नहीं।',
  },
  sourcesTitle: {
    en: 'Sources & credits',
    hi: 'स्रोत और श्रेय',
  },
  sourcesCaption: {
    en: 'Air model, routes, and maps.',
    hi: 'हवा का मॉडल, रास्ते और नक्शे।',
  },
  openFullPage: { en: 'Open full page', hi: 'पूरा पेज खोलें' },
  makerName: { en: 'I’m Soumik Halder', hi: 'मैं सौमिक हालदार हूँ' },
  makerBio: {
    en: 'A design engineer in Bengaluru. I\u00a0designed and built Vayu so you can check the air before you step out.',
    hi: 'बेंगलुरु में डिज़ाइन इंजीनियर। मैंने Vayu को डिज़ाइन किया और बनाया, ताकि आप बाहर निकलने से पहले हवा देख सकें।',
  },
  makerWork: { en: 'See my work', hi: 'मेरा काम देखें' },
  makerStory: { en: 'The story', hi: 'कहानी' },
  makerCase: { en: 'Case study', hi: 'केस स्टडी' },
  makerApp: { en: 'Live at', hi: 'ऐप का पता' },
} satisfies CopyTable<string>;
