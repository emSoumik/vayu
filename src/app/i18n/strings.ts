// Built-in UI copy (English and Hindi ship by default; additional languages load from local packs).
import type { BuiltInLang, Lang } from './catalog';
export type { BuiltInLang, Lang };

export type StringEntry = {
  en: string;
  hi: string;
  [code: string]: string | undefined;
};

export const STRINGS = {
  tabToday: {
    en: 'Today',
    hi: 'आज',
  },
  tabRoutes: {
    en: 'Routes',
    hi: 'रास्ते',
  },
  tabTrends: {
    en: 'Trends',
    hi: 'रुझान',
  },
  tabYou: {
    en: 'You',
    hi: 'आप',
  },
  greetMorning: {
    en: 'Good morning, {name}',
    hi: 'सुप्रभात, {name}',
  },
  greetAfternoon: {
    en: 'Good afternoon, {name}',
    hi: 'नमस्कार, {name}',
  },
  greetEvening: {
    en: 'Good evening, {name}',
    hi: 'शुभ संध्या, {name}',
  },
  greetNight: {
    en: 'Good night, {name}',
    hi: 'शुभ रात्रि, {name}',
  },
  aqiGood: {
    en: 'Good',
    hi: 'अच्छा',
  },
  aqiModerate: {
    en: 'Moderate',
    hi: 'मध्यम',
  },
  aqiSensitive: {
    en: 'Unhealthy for sensitive groups',
    hi: 'संवेदनशील लोगों के लिए अस्वस्थ',
  },
  aqiUnhealthy: {
    en: 'Unhealthy',
    hi: 'अस्वस्थ',
  },
  aqiVeryUnhealthy: {
    en: 'Very unhealthy',
    hi: 'बहुत अस्वस्थ',
  },
  aqiHazardous: {
    en: 'Hazardous',
    hi: 'खतरनाक',
  },
  adviceGood: {
    en: 'Air is clean. Enjoy time outdoors.',
    hi: 'हवा साफ है। बाहर समय बिताइए।',
  },
  adviceModerate: {
    en: 'Acceptable for most people. Very sensitive people may want to take it easy.',
    hi: 'ज़्यादातर लोगों के लिए ठीक है। बहुत संवेदनशील लोग सावधानी रखें।',
  },
  adviceSensitive: {
    en: 'Children, older adults and people with asthma should limit long outdoor effort.',
    hi: 'बच्चे, बुज़ुर्ग और दमा के मरीज़ लंबे समय तक बाहर मेहनत से बचें।',
  },
  adviceUnhealthy: {
    en: 'Cut down on outdoor exercise. A mask can help on busy roads.',
    hi: 'बाहर की कसरत कम करें। भीड़-भाड़ वाली सड़कों पर मास्क मदद करेगा।',
  },
  adviceVeryUnhealthy: {
    en: 'Avoid outdoor activity. Keep windows closed and wear a mask if you must go out.',
    hi: 'बाहर की गतिविधि से बचें। खिड़कियाँ बंद रखें, बाहर जाना ज़रूरी हो तो मास्क पहनें।',
  },
  adviceHazardous: {
    en: 'Stay indoors. Avoid all outdoor exertion.',
    hi: 'घर के अंदर रहें। बाहर किसी भी तरह की मेहनत से बचें।',
  },
  provModelled: {
    en: 'Modelled',
    hi: 'मॉडल अनुमान',
  },
  provCached: {
    en: 'Cached',
    hi: 'सहेजा हुआ',
  },
  provOffline: {
    en: 'Offline',
    hi: 'ऑफ़लाइन',
  },
  modeWalk: {
    en: 'Walk',
    hi: 'पैदल',
  },
  modeCycle: {
    en: 'Cycle',
    hi: 'साइकिल',
  },
  routeFrom: {
    en: 'From',
    hi: 'से',
  },
  routeTo: {
    en: 'To',
    hi: 'तक',
  },
  sent: {
    en: 'Sent',
    hi: 'भेज दिया',
  },
  retry: {
    en: 'Retry',
    hi: 'दोबारा कोशिश करें',
  },
  loading: {
    en: 'Loading…',
    hi: 'लोड हो रहा है…',
  },
  now: {
    en: 'Now',
    hi: 'अभी',
  },
  peak: {
    en: 'Peak',
    hi: 'सबसे ऊँचा',
  },
  locChange: {
    en: 'Change location',
    hi: 'जगह बदलें',
  },
  locSearch: {
    en: 'Search a city',
    hi: 'शहर खोजें',
  },
  locUseMine: {
    en: 'Use my location',
    hi: 'मेरी लोकेशन इस्तेमाल करें',
  },
  locSaved: {
    en: 'Saved places',
    hi: 'सहेजे गए स्थान',
  },
  locAdd: {
    en: 'Add place',
    hi: 'स्थान जोड़ें',
  },
  locRemove: {
    en: 'Remove',
    hi: 'हटाएँ',
  },
  locLocating: {
    en: 'Finding your location…',
    hi: 'आपकी लोकेशन खोज रहे हैं…',
  },
  setLanguage: {
    en: 'Language',
    hi: 'भाषा',
  },
  setUnits: {
    en: 'Units',
    hi: 'इकाइयाँ',
  },
  setClearData: {
    en: 'Clear data',
    hi: 'डेटा मिटाएँ',
  },
  setAbout: {
    en: 'About',
    hi: 'परिचय',
  },
  refresh: {
    en: 'Refresh',
    hi: 'रीफ़्रेश करें',
  },
  close: {
    en: 'Close',
    hi: 'बंद करें',
  },
  done: {
    en: 'Done',
    hi: 'हो गया',
  },
  save: {
    en: 'Save',
    hi: 'सहेजें',
  },
  cancel: {
    en: 'Cancel',
    hi: 'रद्द करें',
  },
  rtFromGroup: {
    en: 'From and to',
    hi: 'कहाँ से कहाँ तक',
  },
  rtSwapLabel: {
    en: 'Swap start and destination',
    hi: 'शुरुआत और गंतव्य बदलें',
  },
  rtChooseStart: {
    en: 'Choose start',
    hi: 'शुरुआत चुनें',
  },
  rtChooseEnd: {
    en: 'Choose destination',
    hi: 'गंतव्य चुनें',
  },
  rtOffline: {
    en: 'Offline',
    hi: 'ऑफ़लाइन',
  },
  rtModeLabel: {
    en: 'Travel mode',
    hi: 'यात्रा का तरीका',
  },
  rtMin: {
    en: 'min',
    hi: 'मिनट',
  },
  rtLocateFail: {
    en: 'Could not use your location. Choose a start point from the list instead.',
    hi: 'आपकी लोकेशन इस्तेमाल नहीं हो सकी। सूची से शुरुआत चुनें।',
  },
  rtEmptyTitle: {
    en: 'No road route found',
    hi: 'कोई सड़क मार्ग नहीं मिला',
  },
  rtEmptyBody: {
    en: 'No road route was returned between these places for this travel mode. Try a different mode or another place.',
    hi: 'इस यात्रा तरीके के लिए इन जगहों के बीच कोई सड़क मार्ग नहीं मिला। दूसरा तरीका या दूसरी जगह आज़माएँ।',
  },
  rtErrOfflineT: {
    en: 'You are offline',
    hi: 'आप ऑफ़लाइन हैं',
  },
  rtErrOfflineB: {
    en: 'Routes need a connection to be rated. Reconnect and try again.',
    hi: 'रास्तों की रेटिंग के लिए कनेक्शन चाहिए। दोबारा जुड़ें और फिर कोशिश करें।',
  },
  rtErrSetupT: {
    en: 'Routing is not set up on this server',
    hi: 'इस सर्वर पर रूटिंग सेट नहीं है',
  },
  rtErrSetupB: {
    en: 'The route service is not configured yet, so routes cannot be loaded right now.',
    hi: 'रूट सेवा अभी कॉन्फ़िगर नहीं है, इसलिए अभी रास्ते लोड नहीं हो सकते।',
  },
  rtErrSameT: {
    en: 'Pick two different places',
    hi: 'दो अलग जगहें चुनें',
  },
  rtErrSameB: {
    en: 'The start and the destination are the same place. Change one of them to see routes.',
    hi: 'शुरुआत और गंतव्य एक ही जगह हैं। रास्ते देखने के लिए एक बदलें।',
  },
  rtErrFailT: {
    en: 'Routes could not be loaded',
    hi: 'रास्ते लोड नहीं हो सके',
  },
  rtErrLimitedT: {
    en: 'Take a short break',
    hi: 'थोड़ा रुकिए',
  },
  rtErrLimitedB: {
    en: "You've planned a lot of trips just now. Try again in a minute.",
    hi: 'अभी आपने बहुत सारे रास्ते माँगे हैं। एक मिनट बाद फिर कोशिश करें।',
  },
  rtErrBusyT: {
    en: 'Routes are busy',
    hi: 'रास्ते अभी व्यस्त हैं',
  },
  rtErrBusyB: {
    en: 'Routes are busy right now. Try again in a minute.',
    hi: 'रास्ते अभी व्यस्त हैं। एक मिनट बाद फिर कोशिश करें।',
  },
  rtErrOffT: {
    en: 'Routes are paused',
    hi: 'रास्ते अभी रुके हुए हैं',
  },
  rtErrOffB: {
    en: 'Routes are paused for now. Please check back soon.',
    hi: 'रास्ते अभी रुके हैं। कृपया थोड़ी देर बाद देखें।',
  },
  rtErrFailB: {
    en: 'Check your connection and try again.',
    hi: 'अपना कनेक्शन जाँचें और फिर कोशिश करें।',
  },
  trTitle: {
    en: 'Trends',
    hi: 'रुझान',
  },
  trCaption: {
    en: 'The last 7 days',
    hi: 'पिछले 7 दिन',
  },
  trNoData: {
    en: 'No data',
    hi: 'कोई डेटा नहीं',
  },
  trDayAria: {
    en: '{day}: mean AQI {mean}, maximum {max}',
    hi: '{day}: औसत AQI {mean}, अधिकतम {max}',
  },
  trDayAriaMean: {
    en: '{day}: mean AQI {mean}',
    hi: '{day}: औसत AQI {mean}',
  },
  trDayAriaNone: {
    en: '{day}: no data',
    hi: '{day}: कोई डेटा नहीं',
  },
  trNoDailyT: {
    en: 'No daily data',
    hi: 'कोई दैनिक डेटा नहीं',
  },
  trNoDailyB: {
    en: 'The model history has no rated days for this location yet.',
    hi: 'इस जगह के लिए मॉडल इतिहास में अभी कोई रेटेड दिन नहीं है।',
  },
  trErrT: {
    en: 'Trends unavailable',
    hi: 'रुझान उपलब्ध नहीं',
  },
  trErrB: {
    en: 'Charts need the 7-day model history. Check your connection and try again.',
    hi: 'चार्ट के लिए 7 दिन का मॉडल इतिहास चाहिए। कनेक्शन जाँचें और फिर कोशिश करें।',
  },
  trLoading: {
    en: 'Loading the weekly air quality',
    hi: 'साप्ताहिक वायु गुणवत्ता लोड हो रही है',
  },
  trSource: {
    en: 'Modelled · Open-Meteo. Estimates for a grid point, not a monitor reading.',
    hi: 'मॉडल अनुमान · Open-Meteo। यह ग्रिड बिंदु का अनुमान है, किसी मॉनिटर की रीडिंग नहीं।',
  },
  trSavedCopy: {
    en: 'Saved copy from {time}.',
    hi: '{time} की सहेजी हुई कॉपी।',
  },
  yoNameLabel: {
    en: 'Your name',
    hi: 'आपका नाम',
  },
  yoNameHint: {
    en: 'Stays on this device. Used for your initials and greeting.',
    hi: 'यह इसी डिवाइस पर रहता है। आपके नामाक्षर और अभिवादन में इस्तेमाल होता है।',
  },
  yoAlertsLabel: {
    en: 'AQI alerts',
    hi: 'AQI अलर्ट',
  },
  yoAlertWhen: {
    en: 'Alert when AQI reaches',
    hi: 'AQI यहाँ पहुँचने पर अलर्ट',
  },
  yoAqiN: {
    en: 'AQI {n}',
    hi: 'AQI {n}',
  },
  yoPlaces: {
    en: 'Places',
    hi: 'स्थान',
  },
  yoActive: {
    en: 'active',
    hi: 'सक्रिय',
  },
  yoRemovePlace: {
    en: 'Remove {name}',
    hi: '{name} हटाएँ',
  },
  yoAboutTitle: {
    en: 'Where the numbers come from',
    hi: 'आँकड़े कहाँ से आते हैं',
  },
  yoAbModH: {
    en: 'Modelled.',
    hi: 'मॉडल अनुमान।',
  },
  yoAbModB: {
    en: 'Forecasts, and air readings where no official station is near, come from the Open-Meteo atmospheric model at that point. They are estimates, not a street-level sensor.',
    hi: 'पूर्वानुमान, और जहाँ पास में सरकारी स्टेशन नहीं है वहाँ हवा की रीडिंग, उस बिंदु पर Open-Meteo वायुमंडलीय मॉडल से आते हैं। ये अनुमान हैं, गली-स्तर का सेंसर नहीं।',
  },
  yoAbSampleH: {
    en: 'Sample.',
    hi: 'नमूना।',
  },
  yoAbSampleB: {
    en: 'When Sample data is turned on, Vayu shows illustrative readings for demos and offline use. They are labelled Demo and are not live measurements.',
    hi: 'जब नमूना डेटा चालू होता है, तो Vayu डेमो और ऑफ़लाइन इस्तेमाल के लिए उदाहरण रीडिंग दिखाता है। इन्हें "डेमो" लिखा जाता है और ये लाइव माप नहीं हैं।',
  },
  yoAbFallH: {
    en: 'Fallbacks.',
    hi: 'विकल्प।',
  },
  yoAbFallB: {
    en: 'If a provider cannot be reached you will see Cached, Offline or Demo labels instead of a live look.',
    hi: 'अगर किसी स्रोत तक पहुँच न हो तो लाइव दृश्य की जगह "सहेजा हुआ", "ऑफ़लाइन" या "डेमो" लेबल दिखेंगे।',
  },
  yoAbDisclaimer: {
    en: 'Vayu is information, not a medical device or medical advice.',
    hi: 'Vayu जानकारी है, कोई चिकित्सा उपकरण या चिकित्सा सलाह नहीं।',
  },
  yoClearTitle: {
    en: 'Clear all local data?',
    hi: 'सारा लोकल डेटा मिटाएँ?',
  },
  yoClearBody: {
    en: 'This resets Vayu on this device and reloads the app. It cannot be undone.',
    hi: 'इससे इस डिवाइस पर Vayu रीसेट हो जाएगा और ऐप फिर से लोड होगा। इसे वापस नहीं किया जा सकता।',
  },
  provDemo: {
    en: 'Demo',
    hi: 'डेमो',
  },
  airNoValue: {
    en: 'No AQI value for this place right now.',
    hi: 'इस जगह के लिए अभी कोई AQI मान नहीं है।',
  },
  updatedWhen: {
    en: 'Updated {when}',
    hi: '{when} अपडेट हुआ',
  },
  hourNoData: {
    en: 'No data for this hour',
    hi: 'इस घंटे का डेटा नहीं है',
  },
  dayDialLabel: {
    en: 'Air quality by hour',
    hi: 'घंटे के अनुसार हवा की गुणवत्ता',
  },
  trendImproving: {
    en: 'Getting cleaner',
    hi: 'हवा साफ़ हो रही है',
  },
  trendWorsening: {
    en: 'Getting worse',
    hi: 'हवा बिगड़ रही है',
  },
  trendSteady: {
    en: 'Holding steady',
    hi: 'स्थिर बनी हुई है',
  },
  noWindow: {
    en: 'No clean window to suggest for the rest of today.',
    hi: 'आज के बाकी समय के लिए कोई साफ़ समय सुझाने लायक नहीं है।',
  },
  dayUnavailable: {
    en: "Hourly air data isn't available right now.",
    hi: 'घंटे-दर-घंटे का हवा डेटा अभी उपलब्ध नहीं है।',
  },
  searchHint: {
    en: 'Type at least two letters to search.',
    hi: 'खोजने के लिए कम से कम दो अक्षर लिखें।',
  },
  searchEmpty: {
    en: 'No places match "{q}".',
    hi: '"{q}" से कोई जगह नहीं मिली।',
  },
  searchError: {
    en: 'Search is unavailable. Check your connection and try again.',
    hi: 'खोज अभी उपलब्ध नहीं है। कनेक्शन जाँचकर दोबारा कोशिश करें।',
  },
  kindHome: {
    en: 'Home',
    hi: 'घर',
  },
  kindWork: {
    en: 'Work',
    hi: 'काम',
  },
  kindCollege: {
    en: 'College',
    hi: 'कॉलेज',
  },
  locUnavailable: {
    en: "Location isn't available on this device.",
    hi: 'इस डिवाइस पर लोकेशन उपलब्ध नहीं है।',
  },
  myLocation: {
    en: 'My location',
    hi: 'मेरी लोकेशन',
  },
  navMain: {
    en: 'Main navigation',
    hi: 'मुख्य नेविगेशन',
  },
  welcome: {
    en: 'Hi, welcome to Vayu',
    hi: 'नमस्ते, वायु में आपका स्वागत है',
  },
  openSky: {
    en: 'Open my sky',
    hi: 'मेरा आसमान खोलें',
  },
  langTitle: {
    en: 'Choose your language',
    hi: 'अपनी भाषा चुनें',
  },
  placeTitle: {
    en: 'Where do you breathe?',
    hi: 'आप कहाँ साँस लेते हैं?',
  },
  alertsTitle: {
    en: 'Gentle alerts',
    hi: 'हल्के अलर्ट',
  },
  alertsOn: {
    en: 'AQI alerts',
    hi: 'AQI अलर्ट',
  },
  alertsHint: {
    en: 'A nudge when the air turns heavy.',
    hi: 'हवा भारी होने पर एक हल्की सूचना।',
  },
  alertAt: {
    en: 'Alert me above',
    hi: 'इससे ऊपर अलर्ट करें',
  },
  next: {
    en: 'Next',
    hi: 'आगे',
  },
  step: {
    en: 'Step {n} of {total}',
    hi: 'चरण {n}/{total}',
  },
  whenAt: {
    en: 'at {time}',
    hi: '{time} पर',
  },
  day: {
    en: 'Your day',
    hi: 'आपका दिन',
  },
  sheetOpen: {
    en: 'Show your day',
    hi: 'अपना दिन दिखाएँ',
  },
  mapFit: {
    en: 'Fit routes in view',
    hi: 'मार्ग मानचित्र में दिखाएँ',
  },
  rtCount: {
    en: '{count} routes',
    hi: '{count} मार्ग',
  },
  trMean: {
    en: 'Average',
    hi: 'औसत',
  },
  trMax: {
    en: 'Highest',
    hi: 'सबसे ऊँचा',
  },
  trToday: {
    en: 'Today',
    hi: 'आज',
  },
  trPick: {
    en: 'Pick a day',
    hi: 'एक दिन चुनें',
  },
  hello: {
    en: 'Hi, welcome to',
    hi: 'नमस्ते, आपका स्वागत है',
  },
  brand: {
    en: 'Vayu',
    hi: 'वायु',
  },
  changeTo: {
    en: 'Choose another place',
    hi: 'कोई और जगह चुनें',
  },
  clear: {
    en: 'Clear',
    hi: 'साफ़ करें',
  },
  noPlacesHint: {
    en: 'Search for a city to save your first place.',
    hi: 'अपनी पहली जगह सहेजने के लिए शहर खोजें।',
  },
  placeAdded: {
    en: '{place} added',
    hi: '{place} जोड़ी गई',
  },
  hours: { en: 'Hours', hi: 'घंटे' },
  advice: { en: 'Advice', hi: 'सलाह' },
  scale: { en: 'AQI scale', hi: 'AQI पैमाना' },
  back: { en: 'Back', hi: 'वापस' },
  undo: { en: 'Undo', hi: 'पूर्ववत करें' },
} satisfies Record<string, StringEntry>;

export type StringKey = keyof typeof STRINGS;
