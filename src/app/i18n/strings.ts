// Built-in UI copy (English and Hindi ship by default; additional languages load from local packs).
import type { BuiltInLang, Lang } from './catalog';
export type { BuiltInLang, Lang };

export type StringEntry = { en: string; hi: string; kn?: string; [code: string]: string | undefined };

export type StringKey =
  | 'tabToday'
  | 'tabRoutes'
  | 'tabTrends'
  | 'tabYou'
  | 'greetMorning'
  | 'greetAfternoon'
  | 'greetEvening'
  | 'greetNight'
  | 'aqiGood'
  | 'aqiModerate'
  | 'aqiSensitive'
  | 'aqiUnhealthy'
  | 'aqiVeryUnhealthy'
  | 'aqiHazardous'
  | 'adviceGood'
  | 'adviceModerate'
  | 'adviceSensitive'
  | 'adviceUnhealthy'
  | 'adviceVeryUnhealthy'
  | 'adviceHazardous'
  | 'comfortGreat'
  | 'comfortWarm'
  | 'comfortHot'
  | 'comfortCool'
  | 'comfortHumid'
  | 'provObserved'
  | 'provModelled'
  | 'provDerived'
  | 'provSample'
  | 'provCached'
  | 'provOffline'
  | 'provUnavailable'
  | 'modeWalk'
  | 'modeCycle'
  | 'roleCleanest'
  | 'roleFastest'
  | 'roleDirect'
  | 'roleStandard'
  | 'roleUnrated'
  | 'routeFrom'
  | 'routeTo'
  | 'routeSwap'
  | 'sent'
  | 'retry'
  | 'loading'
  | 'noRoutes'
  | 'routeServiceUnavailable'
  | 'daySoFar'
  | 'now'
  | 'peak'
  | 'cleanestWindow'
  | 'bestTimeOut'
  | 'locChange'
  | 'locSearch'
  | 'locUseMine'
  | 'locSaved'
  | 'locAdd'
  | 'locRemove'
  | 'locLocating'
  | 'locDenied'
  | 'setLanguage'
  | 'setUnits'
  | 'unitsMetric'
  | 'unitsImperial'
  | 'setAlerts'
  | 'setAlertLevel'
  | 'setClearData'
  | 'setAbout'
  | 'setPrivacy'
  | 'refresh'
  | 'updatedJustNow'
  | 'close'
  | 'done'
  | 'save'
  | 'cancel'
  | 'rtTitle'
  | 'rtCaption'
  | 'rtFromGroup'
  | 'rtSwapLabel'
  | 'rtChooseStart'
  | 'rtChooseEnd'
  | 'rtOffline'
  | 'rtModeLabel'
  | 'rtSuggested'
  | 'rtFooter'
  | 'rtRoutesFrom'
  | 'rtMin'
  | 'rtOnlyRoute'
  | 'rtPlusMin'
  | 'rtLowestPm'
  | 'rtAirUnavailable'
  | 'rtNoCoverage'
  | 'rtSampleMix'
  | 'rtMixObserved'
  | 'rtMixModelled'
  | 'rtMixMixed'
  | 'rtConfHigh'
  | 'rtConfMedium'
  | 'rtConfLow'
  | 'rtEvidenceUnrated'
  | 'rtSendMin'
  | 'rtSentToWatch'
  | 'rtSendHelp'
  | 'rtSendSaved'
  | 'rtSendFailed'
  | 'rtSentUnrated'
  | 'rtFirstSendTitle'
  | 'rtLocateFail'
  | 'rtEmptyTitle'
  | 'rtEmptyBody'
  | 'rtErrOfflineT'
  | 'rtErrOfflineB'
  | 'rtErrSetupT'
  | 'rtErrSetupB'
  | 'rtErrSameT'
  | 'rtErrSameB'
  | 'rtErrFailT'
  | 'rtErrFailB'
  | 'trTitle'
  | 'trCaption'
  | 'trDailyAqi'
  | 'trAverage'
  | 'trDayLine'
  | 'trDayMean'
  | 'trNoData'
  | 'trDayAria'
  | 'trDayAriaMean'
  | 'trDayAriaNone'
  | 'trLegendMean'
  | 'trLegendMax'
  | 'trCleanest'
  | 'trHighest'
  | 'trOver100'
  | 'trNoDailyT'
  | 'trNoDailyB'
  | 'trErrT'
  | 'trErrB'
  | 'trLoading'
  | 'trSource'
  | 'trSavedCopy'
  | 'trPlace'
  | 'yoTitle'
  | 'yoCaption'
  | 'yoNameLabel'
  | 'yoNameHint'
  | 'yoLangFooter'
  | 'yoPrefs'
  | 'yoPrefsFooter'
  | 'yoAlertsLabel'
  | 'yoAlertAt'
  | 'yoAlertWhen'
  | 'yoAqiN'
  | 'yoPlaces'
  | 'yoPlacesFooter'
  | 'yoActive'
  | 'yoRemovePlace'
  | 'yoAddFirst'
  | 'yoAboutTitle'
  | 'yoAbModH'
  | 'yoAbModB'
  | 'yoAbObsH'
  | 'yoAbObsB'
  | 'yoAbSampleH'
  | 'yoAbSampleB'
  | 'yoAbFallH'
  | 'yoAbFallB'
  | 'yoAbDisclaimer'
  | 'yoClearFooter'
  | 'yoClearTitle'
  | 'yoClearBody'
  | 'yoTagline'
  | 'todayGreetMorning'
  | 'todayGreetAfternoon'
  | 'todayGreetEvening'
  | 'todayGreetNight'
  | 'provDemo'
  | 'airNoValue'
  | 'updatedWhen'
  | 'hourNoData'
  | 'dayCurveLabel'
  | 'dayDialLabel'
  | 'lowLabel'
  | 'trendImproving'
  | 'trendWorsening'
  | 'trendSteady'
  | 'windowRange'
  | 'windowAqi'
  | 'noWindow'
  | 'dayUnavailable'
  | 'pollutantsTitle'
  | 'pollGuide'
  | 'pollNote'
  | 'footModelled'
  | 'footCached'
  | 'footOffline'
  | 'footDemo'
  | 'searchHint'
  | 'searchEmpty'
  | 'searchError'
  | 'addPlaceTitle'
  | 'placeNameLabel'
  | 'whatIsPlace'
  | 'kindHome'
  | 'kindWork'
  | 'kindCollege'
  | 'kindOther'
  | 'airThereNow'
  | 'locOutside'
  | 'locUnavailable'
  | 'lastPlace'
  | 'myLocation'
  | 'firstPlaceTitle'
  | 'firstPlaceBody'
  | 'navMain'
  | 'v3Welcome'
  | 'v3WelcomeSub'
  | 'v3OpenSky'
  | 'v3LangTitle'
  | 'v3PlaceTitle'
  | 'v3AlertsTitle'
  | 'v3AlertsOn'
  | 'v3AlertsHint'
  | 'v3AlertAt'
  | 'v3Next'
  | 'v3Step'
  | 'v3CleanestHours'
  | 'v3SentGood'
  | 'v3SentModerate'
  | 'v3SentSensitive'
  | 'v3SentUnhealthy'
  | 'v3SentVeryUnhealthy'
  | 'v3SentHazardous'
  | 'v3WhenNow'
  | 'v3WhenAt'
  | 'v3ProvModelled'
  | 'v3ProvCached'
  | 'v3ProvOffline'
  | 'v3ProvDemo'
  | 'v3Day'
  | 'v3SheetOpen'
  | 'v3SheetClose'
  | 'v3MapActions'
  | 'v3MapFit'
  | 'v3MapLocate'
  | 'v3MapUnavailable'
  | 'v3MapTap'
  | 'v3RtExpand'
  | 'v3RtCollapse'
  | 'v3RtCount'
  | 'v3TrMean'
  | 'v3TrMax'
  | 'v3TrAt'
  | 'v3TrToday'
  | 'v3TrPick'
  | 'v3TrWeekEye'
  | 'v3TrDayEye'
  | 'v3TrPatEye'
  | 'v3TrGoodDays'
  | 'v3TrHeavy'
  | 'v3TrWeekBody'
  | 'v3TrWeekBodyNoPeak'
  | 'v3Hello'
  | 'v3Brand'
  | 'v3bChangeTo'
  | 'v3cClear'
  | 'v3cNoPlaces'
  | 'v3cNoPlacesHint'
  | 'v3cPlaceAdded'
  | 'v3cDragClose'
  | 'v4Hours'
  | 'v4Advice'
  | 'v4Scale'
  | 'v4HourPick'
  | 'v4Back'
  | 'v4Undo'
  | 'v4WhereTo'
  | 'v4YourPlaces'
  | 'v4Healthiest'
  | 'v4SimilarAir'
  | 'v4PmGood'
  | 'v4PmFair'
  | 'v4PmModerate'
  | 'v4PmPoor'
  | 'v4ChooseRoute'
  | 'v4VerdictCleaner'
  | 'v4VerdictBest'
  | 'v4VerdictFaster';

export const STRINGS: Record<StringKey, StringEntry> = {
  tabToday: {
    en: "Today",
    hi: "आज",
    kn: "ಇಂದು",
  },
  tabRoutes: {
    en: "Routes",
    hi: "रास्ते",
    kn: "ಮಾರ್ಗಗಳು",
  },
  tabTrends: {
    en: "Trends",
    hi: "रुझान",
    kn: "ಪ್ರವೃತ್ತಿಗಳು",
  },
  tabYou: {
    en: "You",
    hi: "आप",
    kn: "ನೀವು",
  },
  greetMorning: {
    en: "Good morning, {name}",
    hi: "सुप्रभात, {name}",
    kn: "ಶುಭೋದಯ, {name}",
  },
  greetAfternoon: {
    en: "Good afternoon, {name}",
    hi: "नमस्कार, {name}",
    kn: "ಶುಭ ಮಧ್ಯಾಹ್ನ, {name}",
  },
  greetEvening: {
    en: "Good evening, {name}",
    hi: "शुभ संध्या, {name}",
    kn: "ಶುಭ ಸಂಜೆ, {name}",
  },
  greetNight: {
    en: "Good night, {name}",
    hi: "शुभ रात्रि, {name}",
    kn: "ಶುಭ ರಾತ್ರಿ, {name}",
  },
  aqiGood: {
    en: "Good",
    hi: "अच्छा",
    kn: "ಉತ್ತಮ",
  },
  aqiModerate: {
    en: "Moderate",
    hi: "मध्यम",
    kn: "ಮಧ್ಯಮ",
  },
  aqiSensitive: {
    en: "Unhealthy for sensitive groups",
    hi: "संवेदनशील लोगों के लिए अस्वस्थ",
    kn: "ಸೂಕ್ಷ್ಮ ವರ್ಗದವರಿಗೆ ಅನಾರೋಗ್ಯಕರ",
  },
  aqiUnhealthy: {
    en: "Unhealthy",
    hi: "अस्वस्थ",
    kn: "ಅನಾರೋಗ್ಯಕರ",
  },
  aqiVeryUnhealthy: {
    en: "Very unhealthy",
    hi: "बहुत अस्वस्थ",
    kn: "ತುಂಬಾ ಅನಾರೋಗ್ಯಕರ",
  },
  aqiHazardous: {
    en: "Hazardous",
    hi: "खतरनाक",
    kn: "ಅಪಾಯಕಾರಿ",
  },
  adviceGood: {
    en: "Air is clean. Enjoy time outdoors.",
    hi: "हवा साफ है। बाहर समय बिताइए।",
    kn: "ಗಾಳಿ ಶುದ್ಧವಾಗಿದೆ. ಹೊರಗೆ ಸಮಯ ಕಳೆಯಿರಿ.",
  },
  adviceModerate: {
    en: "Acceptable for most people. Very sensitive people may want to take it easy.",
    hi: "ज़्यादातर लोगों के लिए ठीक है। बहुत संवेदनशील लोग सावधानी रखें।",
    kn: "ಹೆಚ್ಚಿನವರಿಗೆ ಸರಿ. ಅತಿ ಸೂಕ್ಷ್ಮ ಜನರು ಎಚ್ಚರಿಕೆ ವಹಿಸಿ.",
  },
  adviceSensitive: {
    en: "Children, older adults and people with asthma should limit long outdoor effort.",
    hi: "बच्चे, बुज़ुर्ग और दमा के मरीज़ लंबे समय तक बाहर मेहनत से बचें।",
    kn: "ಮಕ್ಕಳು, ಹಿರಿಯರು ಮತ್ತು ಅಸ್ತಮಾ ಇರುವವರು ಹೊರಗೆ ದೀರ್ಘ ಶ್ರಮವನ್ನು ಕಡಿಮೆ ಮಾಡಿ.",
  },
  adviceUnhealthy: {
    en: "Cut down on outdoor exercise. A mask can help on busy roads.",
    hi: "बाहर की कसरत कम करें। भीड़-भाड़ वाली सड़कों पर मास्क मदद करेगा।",
    kn: "ಹೊರಗಿನ ವ್ಯಾಯಾಮ ಕಡಿಮೆ ಮಾಡಿ. ಜನನಿಬಿಡ ರಸ್ತೆಗಳಲ್ಲಿ ಮಾಸ್ಕ್ ಸಹಾಯ ಮಾಡುತ್ತದೆ.",
  },
  adviceVeryUnhealthy: {
    en: "Avoid outdoor activity. Keep windows closed and wear a mask if you must go out.",
    hi: "बाहर की गतिविधि से बचें। खिड़कियाँ बंद रखें, बाहर जाना ज़रूरी हो तो मास्क पहनें।",
    kn: "ಹೊರಗಿನ ಚಟುವಟಿಕೆ ತಪ್ಪಿಸಿ. ಕಿಟಕಿಗಳನ್ನು ಮುಚ್ಚಿ, ಹೊರಗೆ ಹೋಗಲೇಬೇಕಾದರೆ ಮಾಸ್ಕ್ ಧರಿಸಿ.",
  },
  adviceHazardous: {
    en: "Stay indoors. Avoid all outdoor exertion.",
    hi: "घर के अंदर रहें। बाहर किसी भी तरह की मेहनत से बचें।",
    kn: "ಮನೆಯೊಳಗೇ ಇರಿ. ಹೊರಗೆ ಯಾವುದೇ ಶ್ರಮ ತಪ್ಪಿಸಿ.",
  },
  comfortGreat: {
    en: "Comfortable",
    hi: "आरामदायक",
    kn: "ಆರಾಮದಾಯಕ",
  },
  comfortWarm: {
    en: "Warm",
    hi: "गर्म",
    kn: "ಬೆಚ್ಚಗಿದೆ",
  },
  comfortHot: {
    en: "Hot",
    hi: "बहुत गर्म",
    kn: "ತುಂಬಾ ಬಿಸಿ",
  },
  comfortCool: {
    en: "Cool",
    hi: "ठंडा",
    kn: "ತಂಪಾಗಿದೆ",
  },
  comfortHumid: {
    en: "Humid",
    hi: "उमस भरा",
    kn: "ಆರ್ದ್ರ",
  },
  provObserved: {
    en: "Observed",
    hi: "मापा गया",
    kn: "ಅಳೆಯಲಾಗಿದೆ",
  },
  provModelled: {
    en: "Modelled",
    hi: "मॉडल अनुमान",
    kn: "ಮಾದರಿ ಅಂದಾಜು",
  },
  provDerived: {
    en: "Derived",
    hi: "व्युत्पन्न",
    kn: "ಲೆಕ್ಕಹಾಕಿದ",
  },
  provSample: {
    en: "Sample",
    hi: "नमूना",
    kn: "ಮಾದರಿ ಡೇಟಾ",
  },
  provCached: {
    en: "Cached",
    hi: "सहेजा हुआ",
    kn: "ಉಳಿಸಿದ",
  },
  provOffline: {
    en: "Offline",
    hi: "ऑफ़लाइन",
    kn: "ಆಫ್‌ಲೈನ್",
  },
  provUnavailable: {
    en: "Unavailable",
    hi: "उपलब्ध नहीं",
    kn: "ಲಭ್ಯವಿಲ್ಲ",
  },
  modeWalk: {
    en: "Walk",
    hi: "पैदल",
    kn: "ನಡಿಗೆ",
  },
  modeCycle: {
    en: "Cycle",
    hi: "साइकिल",
    kn: "ಸೈಕಲ್",
  },
  roleCleanest: {
    en: "Cleanest",
    hi: "सबसे साफ़",
    kn: "ಅತಿ ಶುದ್ಧ",
  },
  roleFastest: {
    en: "Fastest",
    hi: "सबसे तेज़",
    kn: "ಅತಿ ವೇಗ",
  },
  roleDirect: {
    en: "Direct",
    hi: "सीधा",
    kn: "ನೇರ",
  },
  roleStandard: {
    en: "Standard",
    hi: "सामान्य",
    kn: "ಸಾಮಾನ್ಯ",
  },
  roleUnrated: {
    en: "Not rated",
    hi: "रेटिंग नहीं",
    kn: "ರೇಟಿಂಗ್ ಇಲ್ಲ",
  },
  routeFrom: {
    en: "From",
    hi: "से",
    kn: "ಇಲ್ಲಿಂದ",
  },
  routeTo: {
    en: "To",
    hi: "तक",
    kn: "ಇಲ್ಲಿಗೆ",
  },
  routeSwap: {
    en: "Swap",
    hi: "अदला-बदली",
    kn: "ಬದಲಿಸಿ",
  },
  sent: {
    en: "Sent",
    hi: "भेज दिया",
    kn: "ಕಳುಹಿಸಲಾಗಿದೆ",
  },
  retry: {
    en: "Retry",
    hi: "दोबारा कोशिश करें",
    kn: "ಮರುಪ್ರಯತ್ನಿಸಿ",
  },
  loading: {
    en: "Loading…",
    hi: "लोड हो रहा है…",
    kn: "ಲೋಡ್ ಆಗುತ್ತಿದೆ…",
  },
  noRoutes: {
    en: "No routes found",
    hi: "कोई रास्ता नहीं मिला",
    kn: "ಯಾವುದೇ ಮಾರ್ಗ ಸಿಗಲಿಲ್ಲ",
  },
  routeServiceUnavailable: {
    en: "Route service unavailable",
    hi: "रूट सेवा उपलब्ध नहीं है",
    kn: "ಮಾರ್ಗ ಸೇವೆ ಲಭ್ಯವಿಲ್ಲ",
  },
  daySoFar: {
    en: "Today so far",
    hi: "आज अब तक",
    kn: "ಇಂದು ಇಲ್ಲಿಯವರೆಗೆ",
  },
  now: {
    en: "Now",
    hi: "अभी",
    kn: "ಈಗ",
  },
  peak: {
    en: "Peak",
    hi: "सबसे ऊँचा",
    kn: "ಗರಿಷ್ಠ",
  },
  cleanestWindow: {
    en: "Cleanest window",
    hi: "सबसे साफ़ समय",
    kn: "ಅತಿ ಶುದ್ಧ ಸಮಯ",
  },
  bestTimeOut: {
    en: "Best time to go out",
    hi: "बाहर जाने का सबसे अच्छा समय",
    kn: "ಹೊರಗೆ ಹೋಗಲು ಉತ್ತಮ ಸಮಯ",
  },
  locChange: {
    en: "Change location",
    hi: "जगह बदलें",
    kn: "ಸ್ಥಳ ಬದಲಿಸಿ",
  },
  locSearch: {
    en: "Search a city",
    hi: "शहर खोजें",
    kn: "ನಗರವನ್ನು ಹುಡುಕಿ",
  },
  locUseMine: {
    en: "Use my location",
    hi: "मेरी लोकेशन इस्तेमाल करें",
    kn: "ನನ್ನ ಸ್ಥಳ ಬಳಸಿ",
  },
  locSaved: {
    en: "Saved places",
    hi: "सहेजे गए स्थान",
    kn: "ಉಳಿಸಿದ ಸ್ಥಳಗಳು",
  },
  locAdd: {
    en: "Add place",
    hi: "स्थान जोड़ें",
    kn: "ಸ್ಥಳ ಸೇರಿಸಿ",
  },
  locRemove: {
    en: "Remove",
    hi: "हटाएँ",
    kn: "ತೆಗೆದುಹಾಕಿ",
  },
  locLocating: {
    en: "Finding your location…",
    hi: "आपकी लोकेशन खोज रहे हैं…",
    kn: "ನಿಮ್ಮ ಸ್ಥಳವನ್ನು ಹುಡುಕಲಾಗುತ್ತಿದೆ…",
  },
  locDenied: {
    en: "Location permission denied",
    hi: "लोकेशन की अनुमति नहीं मिली",
    kn: "ಸ್ಥಳದ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ",
  },
  setLanguage: {
    en: "Language",
    hi: "भाषा",
    kn: "ಭಾಷೆ",
  },
  setUnits: {
    en: "Units",
    hi: "इकाइयाँ",
    kn: "ಘಟಕಗಳು",
  },
  unitsMetric: {
    en: "Metric",
    hi: "मीट्रिक",
    kn: "ಮೆಟ್ರಿಕ್",
  },
  unitsImperial: {
    en: "Imperial",
    hi: "इम्पीरियल",
    kn: "ಇಂಪೀರಿಯಲ್",
  },
  setAlerts: {
    en: "Alerts",
    hi: "अलर्ट",
    kn: "ಎಚ್ಚರಿಕೆಗಳು",
  },
  setAlertLevel: {
    en: "Alert level",
    hi: "अलर्ट स्तर",
    kn: "ಎಚ್ಚರಿಕೆ ಮಟ್ಟ",
  },
  setClearData: {
    en: "Clear data",
    hi: "डेटा मिटाएँ",
    kn: "ಡೇಟಾ ಅಳಿಸಿ",
  },
  setAbout: {
    en: "About",
    hi: "परिचय",
    kn: "ಕುರಿತು",
  },
  setPrivacy: {
    en: "Privacy",
    hi: "गोपनीयता",
    kn: "ಗೌಪ್ಯತೆ",
  },
  refresh: {
    en: "Refresh",
    hi: "रीफ़्रेश करें",
    kn: "ರಿಫ್ರೆಶ್",
  },
  updatedJustNow: {
    en: "Updated just now",
    hi: "अभी अपडेट हुआ",
    kn: "ಈಗಷ್ಟೇ ನವೀಕರಿಸಲಾಗಿದೆ",
  },
  close: {
    en: "Close",
    hi: "बंद करें",
    kn: "ಮುಚ್ಚಿ",
  },
  done: {
    en: "Done",
    hi: "हो गया",
    kn: "ಮುಗಿದಿದೆ",
  },
  save: {
    en: "Save",
    hi: "सहेजें",
    kn: "ಉಳಿಸಿ",
  },
  cancel: {
    en: "Cancel",
    hi: "रद्द करें",
    kn: "ರದ್ದುಮಾಡಿ",
  },
  rtTitle: {
    en: "Routes",
    hi: "रास्ते",
    kn: "ಮಾರ್ಗಗಳು",
  },
  rtCaption: {
    en: "Cleaner air on the way",
    hi: "रास्ते में साफ़ हवा",
    kn: "ದಾರಿಯಲ್ಲಿ ಶುದ್ಧ ಗಾಳಿ",
  },
  rtFromGroup: {
    en: "From and to",
    hi: "कहाँ से कहाँ तक",
    kn: "ಎಲ್ಲಿಂದ ಎಲ್ಲಿಗೆ",
  },
  rtSwapLabel: {
    en: "Swap start and destination",
    hi: "शुरुआत और गंतव्य बदलें",
    kn: "ಆರಂಭ ಮತ್ತು ಗಮ್ಯ ಬದಲಿಸಿ",
  },
  rtChooseStart: {
    en: "Choose start",
    hi: "शुरुआत चुनें",
    kn: "ಆರಂಭ ಆಯ್ಕೆಮಾಡಿ",
  },
  rtChooseEnd: {
    en: "Choose destination",
    hi: "गंतव्य चुनें",
    kn: "ಗಮ್ಯ ಆಯ್ಕೆಮಾಡಿ",
  },
  rtOffline: {
    en: "Offline",
    hi: "ऑफ़लाइन",
    kn: "ಆಫ್‌ಲೈನ್",
  },
  rtModeLabel: {
    en: "Travel mode",
    hi: "यात्रा का तरीका",
    kn: "ಪ್ರಯಾಣ ವಿಧಾನ",
  },
  rtSuggested: {
    en: "Suggested routes",
    hi: "सुझाए गए रास्ते",
    kn: "ಸೂಚಿತ ಮಾರ್ಗಗಳು",
  },
  rtFooter: {
    en: "Ranked by mean PM2.5 along each road route, lowest first, among the {count} returned. Labels compare only these options. Unrated routes are listed last and never called clean.",
    hi: "हर सड़क मार्ग पर औसत PM2.5 के हिसाब से क्रम, सबसे कम पहले, लौटाए गए {count} में से। लेबल सिर्फ़ इन्हीं विकल्पों की तुलना करते हैं। बिना रेटिंग वाले रास्ते अंत में आते हैं और उन्हें कभी साफ़ नहीं कहा जाता।",
    kn: "ಪ್ರತಿ ರಸ್ತೆ ಮಾರ್ಗದ ಸರಾಸರಿ PM2.5 ಆಧಾರದ ಮೇಲೆ, ಕಡಿಮೆಯದು ಮೊದಲು, ಬಂದಿರುವ {count} ಮಾರ್ಗಗಳಲ್ಲಿ. ಲೇಬಲ್‌ಗಳು ಈ ಆಯ್ಕೆಗಳನ್ನು ಮಾತ್ರ ಹೋಲಿಸುತ್ತವೆ. ರೇಟಿಂಗ್ ಇಲ್ಲದ ಮಾರ್ಗಗಳು ಕೊನೆಗೆ ಬರುತ್ತವೆ ಮತ್ತು ಅವನ್ನು ಎಂದಿಗೂ ಶುದ್ಧ ಎನ್ನುವುದಿಲ್ಲ.",
  },
  rtRoutesFrom: {
    en: "Routes: {source}.",
    hi: "रास्ते: {source}।",
    kn: "ಮಾರ್ಗಗಳು: {source}.",
  },
  rtMin: {
    en: "min",
    hi: "मिनट",
    kn: "ನಿಮಿ",
  },
  rtOnlyRoute: {
    en: "Only route returned",
    hi: "सिर्फ़ यही रास्ता मिला",
    kn: "ಇದೊಂದೇ ಮಾರ್ಗ ಸಿಕ್ಕಿದೆ",
  },
  rtPlusMin: {
    en: "+{n} min vs fastest",
    hi: "सबसे तेज़ से +{n} मिनट",
    kn: "ಅತಿ ವೇಗಕ್ಕಿಂತ +{n} ನಿಮಿ",
  },
  rtLowestPm: {
    en: "Lowest PM2.5",
    hi: "सबसे कम PM2.5",
    kn: "ಅತಿ ಕಡಿಮೆ PM2.5",
  },
  rtAirUnavailable: {
    en: "Air rating unavailable",
    hi: "हवा की रेटिंग उपलब्ध नहीं",
    kn: "ಗಾಳಿ ರೇಟಿಂಗ್ ಲಭ್ಯವಿಲ್ಲ",
  },
  rtNoCoverage: {
    en: "No air readings cover this road, so it is not ranked and is never called clean. Time and distance are still real.",
    hi: "इस सड़क पर हवा की कोई रीडिंग नहीं है, इसलिए इसे क्रम में नहीं रखा गया और इसे कभी साफ़ नहीं कहा जाता। समय और दूरी फिर भी सही हैं।",
    kn: "ಈ ರಸ್ತೆಗೆ ಗಾಳಿ ಮಾಪನ ಇಲ್ಲ, ಆದ್ದರಿಂದ ಇದನ್ನು ಶ್ರೇಣೀಕರಿಸಿಲ್ಲ ಮತ್ತು ಎಂದಿಗೂ ಶುದ್ಧ ಎನ್ನುವುದಿಲ್ಲ. ಸಮಯ ಮತ್ತು ದೂರ ಮಾತ್ರ ನಿಜ.",
  },
  rtSampleMix: {
    en: "{observed} observed · {modelled} modelled · {unrated} not rated, of {total} samples along the road. A route-level estimate, not a street-level measurement.",
    hi: "सड़क के {total} नमूनों में {observed} मापे गए · {modelled} मॉडल अनुमान · {unrated} बिना रेटिंग। यह रास्ते का अनुमान है, गली-स्तर की माप नहीं।",
    kn: "ರಸ್ತೆಯ {total} ಮಾದರಿಗಳಲ್ಲಿ {observed} ಅಳೆದದ್ದು · {modelled} ಮಾದರಿ ಅಂದಾಜು · {unrated} ರೇಟಿಂಗ್ ಇಲ್ಲ. ಇದು ಮಾರ್ಗದ ಅಂದಾಜು, ಬೀದಿ ಮಟ್ಟದ ಅಳತೆ ಅಲ್ಲ.",
  },
  rtMixObserved: {
    en: "Observed",
    hi: "मापा गया",
    kn: "ಅಳೆಯಲಾಗಿದೆ",
  },
  rtMixModelled: {
    en: "Modelled",
    hi: "मॉडल अनुमान",
    kn: "ಮಾದರಿ ಅಂದಾಜು",
  },
  rtMixMixed: {
    en: "Observed + modelled",
    hi: "मापा + मॉडल अनुमान",
    kn: "ಅಳೆದ + ಮಾದರಿ ಅಂದಾಜು",
  },
  rtConfHigh: {
    en: "{source} · High confidence",
    hi: "{source} · उच्च भरोसा",
    kn: "{source} · ಹೆಚ್ಚಿನ ವಿಶ್ವಾಸ",
  },
  rtConfMedium: {
    en: "{source} · Medium confidence",
    hi: "{source} · मध्यम भरोसा",
    kn: "{source} · ಮಧ್ಯಮ ವಿಶ್ವಾಸ",
  },
  rtConfLow: {
    en: "{source} · Low confidence",
    hi: "{source} · कम भरोसा",
    kn: "{source} · ಕಡಿಮೆ ವಿಶ್ವಾಸ",
  },
  rtEvidenceUnrated: {
    en: "Not rated · no air data along route",
    hi: "रेटिंग नहीं · रास्ते पर हवा का डेटा नहीं",
    kn: "ರೇಟಿಂಗ್ ಇಲ್ಲ · ಮಾರ್ಗದಲ್ಲಿ ಗಾಳಿ ಡೇಟಾ ಇಲ್ಲ",
  },
  rtSendMin: {
    en: "Send to watch · {n} min",
    hi: "घड़ी पर भेजें · {n} मिनट",
    kn: "ವಾಚ್‌ಗೆ ಕಳುಹಿಸಿ · {n} ನಿಮಿ",
  },
  rtSentToWatch: {
    en: "Sent to watch",
    hi: "घड़ी पर भेज दिया",
    kn: "ವಾಚ್‌ಗೆ ಕಳುಹಿಸಲಾಗಿದೆ",
  },
  rtSendHelp: {
    en: "Shares this route with the Vayu watch view on this device.",
    hi: "इस रास्ते को इस डिवाइस के Vayu घड़ी व्यू के साथ साझा करता है।",
    kn: "ಈ ಮಾರ್ಗವನ್ನು ಈ ಸಾಧನದ Vayu ವಾಚ್ ವೀಕ್ಷಣೆಯೊಂದಿಗೆ ಹಂಚಿಕೊಳ್ಳುತ್ತದೆ.",
  },
  rtSendSaved: {
    en: "Saved on this device. It shows in the Vayu watch view.",
    hi: "इस डिवाइस पर सहेजा गया। यह Vayu घड़ी व्यू में दिखेगा।",
    kn: "ಈ ಸಾಧನದಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ. ಇದು Vayu ವಾಚ್ ವೀಕ್ಷಣೆಯಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ.",
  },
  rtSendFailed: {
    en: "Could not save the route on this device. Check that browser storage is allowed.",
    hi: "इस डिवाइस पर रास्ता सहेजा नहीं जा सका। जाँचें कि ब्राउज़र स्टोरेज की अनुमति है।",
    kn: "ಈ ಸಾಧನದಲ್ಲಿ ಮಾರ್ಗವನ್ನು ಉಳಿಸಲಾಗಲಿಲ್ಲ. ಬ್ರೌಸರ್ ಸಂಗ್ರಹಣೆಗೆ ಅನುಮತಿ ಇದೆಯೇ ಎಂದು ನೋಡಿ.",
  },
  rtSentUnrated: {
    en: "Sent as not rated",
    hi: "बिना रेटिंग के भेजा गया",
    kn: "ರೇಟಿಂಗ್ ಇಲ್ಲದೆ ಕಳುಹಿಸಲಾಗಿದೆ",
  },
  rtFirstSendTitle: {
    en: "First route on your wrist",
    hi: "आपकी कलाई पर पहला रास्ता",
    kn: "ನಿಮ್ಮ ಮಣಿಕಟ್ಟಿನಲ್ಲಿ ಮೊದಲ ಮಾರ್ಗ",
  },
  rtLocateFail: {
    en: "Could not use your location. Choose a start point from the list instead.",
    hi: "आपकी लोकेशन इस्तेमाल नहीं हो सकी। सूची से शुरुआत चुनें।",
    kn: "ನಿಮ್ಮ ಸ್ಥಳ ಬಳಸಲಾಗಲಿಲ್ಲ. ಬದಲಿಗೆ ಪಟ್ಟಿಯಿಂದ ಆರಂಭ ಆಯ್ಕೆಮಾಡಿ.",
  },
  rtEmptyTitle: {
    en: "No road route found",
    hi: "कोई सड़क मार्ग नहीं मिला",
    kn: "ಯಾವುದೇ ರಸ್ತೆ ಮಾರ್ಗ ಸಿಗಲಿಲ್ಲ",
  },
  rtEmptyBody: {
    en: "No road route was returned between these places for this travel mode. Try a different mode or another place.",
    hi: "इस यात्रा तरीके के लिए इन जगहों के बीच कोई सड़क मार्ग नहीं मिला। दूसरा तरीका या दूसरी जगह आज़माएँ।",
    kn: "ಈ ಪ್ರಯಾಣ ವಿಧಾನಕ್ಕೆ ಈ ಸ್ಥಳಗಳ ನಡುವೆ ರಸ್ತೆ ಮಾರ್ಗ ಸಿಗಲಿಲ್ಲ. ಬೇರೆ ವಿಧಾನ ಅಥವಾ ಬೇರೆ ಸ್ಥಳ ಪ್ರಯತ್ನಿಸಿ.",
  },
  rtErrOfflineT: {
    en: "You are offline",
    hi: "आप ऑफ़लाइन हैं",
    kn: "ನೀವು ಆಫ್‌ಲೈನ್ ಇದ್ದೀರಿ",
  },
  rtErrOfflineB: {
    en: "Routes need a connection to be rated. Reconnect and try again.",
    hi: "रास्तों की रेटिंग के लिए कनेक्शन चाहिए। दोबारा जुड़ें और फिर कोशिश करें।",
    kn: "ಮಾರ್ಗಗಳನ್ನು ರೇಟ್ ಮಾಡಲು ಸಂಪರ್ಕ ಬೇಕು. ಮತ್ತೆ ಸಂಪರ್ಕಿಸಿ ಮತ್ತು ಪುನಃ ಪ್ರಯತ್ನಿಸಿ.",
  },
  rtErrSetupT: {
    en: "Routing is not set up on this server",
    hi: "इस सर्वर पर रूटिंग सेट नहीं है",
    kn: "ಈ ಸರ್ವರ್‌ನಲ್ಲಿ ರೂಟಿಂಗ್ ಸೆಟ್ ಆಗಿಲ್ಲ",
  },
  rtErrSetupB: {
    en: "The route service is not configured yet, so routes cannot be loaded right now.",
    hi: "रूट सेवा अभी कॉन्फ़िगर नहीं है, इसलिए अभी रास्ते लोड नहीं हो सकते।",
    kn: "ಮಾರ್ಗ ಸೇವೆ ಇನ್ನೂ ಕಾನ್ಫಿಗರ್ ಆಗಿಲ್ಲ, ಆದ್ದರಿಂದ ಈಗ ಮಾರ್ಗಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುವುದಿಲ್ಲ.",
  },
  rtErrSameT: {
    en: "Pick two different places",
    hi: "दो अलग जगहें चुनें",
    kn: "ಎರಡು ಬೇರೆ ಸ್ಥಳಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ",
  },
  rtErrSameB: {
    en: "The start and the destination are the same place. Change one of them to see routes.",
    hi: "शुरुआत और गंतव्य एक ही जगह हैं। रास्ते देखने के लिए एक बदलें।",
    kn: "ಆರಂಭ ಮತ್ತು ಗಮ್ಯ ಒಂದೇ ಸ್ಥಳ. ಮಾರ್ಗಗಳನ್ನು ನೋಡಲು ಒಂದನ್ನು ಬದಲಿಸಿ.",
  },
  rtErrFailT: {
    en: "Routes could not be loaded",
    hi: "रास्ते लोड नहीं हो सके",
    kn: "ಮಾರ್ಗಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗಲಿಲ್ಲ",
  },
  rtErrFailB: {
    en: "Check your connection and try again.",
    hi: "अपना कनेक्शन जाँचें और फिर कोशिश करें।",
    kn: "ನಿಮ್ಮ ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಪುನಃ ಪ್ರಯತ್ನಿಸಿ.",
  },
  trTitle: {
    en: "Trends",
    hi: "रुझान",
    kn: "ಪ್ರವೃತ್ತಿಗಳು",
  },
  trCaption: {
    en: "The last 7 days",
    hi: "पिछले 7 दिन",
    kn: "ಕಳೆದ 7 ದಿನಗಳು",
  },
  trDailyAqi: {
    en: "Daily AQI",
    hi: "दैनिक AQI",
    kn: "ದೈನಿಕ AQI",
  },
  trAverage: {
    en: "Average of {n} days",
    hi: "{n} दिनों का औसत",
    kn: "{n} ದಿನಗಳ ಸರಾಸರಿ",
  },
  trDayLine: {
    en: "Mean {mean}, max {max} around {hour}",
    hi: "औसत {mean}, अधिकतम {max}, लगभग {hour} पर",
    kn: "ಸರಾಸರಿ {mean}, ಗರಿಷ್ಠ {max}, ಸುಮಾರು {hour}ಕ್ಕೆ",
  },
  trDayMean: {
    en: "Mean {mean}",
    hi: "औसत {mean}",
    kn: "ಸರಾಸರಿ {mean}",
  },
  trNoData: {
    en: "No data",
    hi: "कोई डेटा नहीं",
    kn: "ಡೇಟಾ ಇಲ್ಲ",
  },
  trDayAria: {
    en: "{day}: mean AQI {mean}, maximum {max}",
    hi: "{day}: औसत AQI {mean}, अधिकतम {max}",
    kn: "{day}: ಸರಾಸರಿ AQI {mean}, ಗರಿಷ್ಠ {max}",
  },
  trDayAriaMean: {
    en: "{day}: mean AQI {mean}",
    hi: "{day}: औसत AQI {mean}",
    kn: "{day}: ಸರಾಸರಿ AQI {mean}",
  },
  trDayAriaNone: {
    en: "{day}: no data",
    hi: "{day}: कोई डेटा नहीं",
    kn: "{day}: ಡೇಟಾ ಇಲ್ಲ",
  },
  trLegendMean: {
    en: "Daily mean",
    hi: "दैनिक औसत",
    kn: "ದೈನಿಕ ಸರಾಸರಿ",
  },
  trLegendMax: {
    en: "Daily max",
    hi: "दैनिक अधिकतम",
    kn: "ದೈನಿಕ ಗರಿಷ್ಠ",
  },
  trCleanest: {
    en: "Cleanest · {day}",
    hi: "सबसे साफ़ · {day}",
    kn: "ಅತಿ ಶುದ್ಧ · {day}",
  },
  trHighest: {
    en: "Highest max · {day}",
    hi: "सबसे ऊँचा अधिकतम · {day}",
    kn: "ಅತಿ ಹೆಚ್ಚು ಗರಿಷ್ಠ · {day}",
  },
  trOver100: {
    en: "Days mean over 100",
    hi: "औसत 100 से ऊपर वाले दिन",
    kn: "ಸರಾಸರಿ 100 ಮೀರಿದ ದಿನಗಳು",
  },
  trNoDailyT: {
    en: "No daily data",
    hi: "कोई दैनिक डेटा नहीं",
    kn: "ದೈನಿಕ ಡೇಟಾ ಇಲ್ಲ",
  },
  trNoDailyB: {
    en: "The model history has no rated days for this location yet.",
    hi: "इस जगह के लिए मॉडल इतिहास में अभी कोई रेटेड दिन नहीं है।",
    kn: "ಈ ಸ್ಥಳಕ್ಕೆ ಮಾದರಿ ಇತಿಹಾಸದಲ್ಲಿ ಇನ್ನೂ ರೇಟ್ ಆದ ದಿನಗಳಿಲ್ಲ.",
  },
  trErrT: {
    en: "Trends unavailable",
    hi: "रुझान उपलब्ध नहीं",
    kn: "ಪ್ರವೃತ್ತಿಗಳು ಲಭ್ಯವಿಲ್ಲ",
  },
  trErrB: {
    en: "Charts need the 7-day model history. Check your connection and try again.",
    hi: "चार्ट के लिए 7 दिन का मॉडल इतिहास चाहिए। कनेक्शन जाँचें और फिर कोशिश करें।",
    kn: "ಚಾರ್ಟ್‌ಗಳಿಗೆ 7 ದಿನಗಳ ಮಾದರಿ ಇತಿಹಾಸ ಬೇಕು. ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಪುನಃ ಪ್ರಯತ್ನಿಸಿ.",
  },
  trLoading: {
    en: "Loading the weekly air quality",
    hi: "साप्ताहिक वायु गुणवत्ता लोड हो रही है",
    kn: "ವಾರದ ಗಾಳಿ ಗುಣಮಟ್ಟ ಲೋಡ್ ಆಗುತ್ತಿದೆ",
  },
  trSource: {
    en: "Modelled · Open-Meteo. Estimates for a grid point, not a monitor reading.",
    hi: "मॉडल अनुमान · Open-Meteo। यह ग्रिड बिंदु का अनुमान है, किसी मॉनिटर की रीडिंग नहीं।",
    kn: "ಮಾದರಿ ಅಂದಾಜು · Open-Meteo. ಇದು ಗ್ರಿಡ್ ಬಿಂದುವಿನ ಅಂದಾಜು, ಮಾನಿಟರ್ ಮಾಪನ ಅಲ್ಲ.",
  },
  trSavedCopy: {
    en: "Saved copy from {time}.",
    hi: "{time} की सहेजी हुई कॉपी।",
    kn: "{time} ರ ಉಳಿಸಿದ ಪ್ರತಿ.",
  },
  trPlace: {
    en: "For {place}",
    hi: "{place} के लिए",
    kn: "{place} ಗಾಗಿ",
  },
  yoTitle: {
    en: "You",
    hi: "आप",
    kn: "ನೀವು",
  },
  yoCaption: {
    en: "Profile and preferences",
    hi: "प्रोफ़ाइल और पसंद",
    kn: "ಪ್ರೊಫೈಲ್ ಮತ್ತು ಆದ್ಯತೆಗಳು",
  },
  yoNameLabel: {
    en: "Your name",
    hi: "आपका नाम",
    kn: "ನಿಮ್ಮ ಹೆಸರು",
  },
  yoNameHint: {
    en: "Stays on this device. Used for your initials and greeting.",
    hi: "यह इसी डिवाइस पर रहता है। आपके नामाक्षर और अभिवादन में इस्तेमाल होता है।",
    kn: "ಇದು ಈ ಸಾಧನದಲ್ಲೇ ಇರುತ್ತದೆ. ನಿಮ್ಮ ಆದ್ಯಕ್ಷರ ಮತ್ತು ಶುಭಾಶಯಕ್ಕೆ ಬಳಕೆಯಾಗುತ್ತದೆ.",
  },
  yoLangFooter: {
    en: "The whole app switches to the language you choose.",
    hi: "चुनी हुई भाषा में पूरा ऐप बदल जाता है।",
    kn: "ನೀವು ಆರಿಸಿದ ಭಾಷೆಗೆ ಇಡೀ ಆ್ಯಪ್ ಬದಲಾಗುತ್ತದೆ.",
  },
  yoPrefs: {
    en: "Preferences",
    hi: "पसंद",
    kn: "ಆದ್ಯತೆಗಳು",
  },
  yoPrefsFooter: {
    en: "Alerts are raised only from fresh modelled AQI for the active place. Units apply to distances.",
    hi: "अलर्ट सिर्फ़ सक्रिय जगह के ताज़ा मॉडल AQI से उठते हैं। इकाइयाँ दूरी पर लागू होती हैं।",
    kn: "ಎಚ್ಚರಿಕೆಗಳು ಸಕ್ರಿಯ ಸ್ಥಳದ ತಾಜಾ ಮಾದರಿ AQI ಆಧಾರದ ಮೇಲೆ ಮಾತ್ರ ಬರುತ್ತವೆ. ಘಟಕಗಳು ದೂರಕ್ಕೆ ಅನ್ವಯಿಸುತ್ತವೆ.",
  },
  yoAlertsLabel: {
    en: "AQI alerts",
    hi: "AQI अलर्ट",
    kn: "AQI ಎಚ್ಚರಿಕೆಗಳು",
  },
  yoAlertAt: {
    en: "Alert at",
    hi: "अलर्ट कब",
    kn: "ಎಚ್ಚರಿಕೆ ಯಾವಾಗ",
  },
  yoAlertWhen: {
    en: "Alert when AQI reaches",
    hi: "AQI यहाँ पहुँचने पर अलर्ट",
    kn: "AQI ಇಲ್ಲಿಗೆ ತಲುಪಿದಾಗ ಎಚ್ಚರಿಕೆ",
  },
  yoAqiN: {
    en: "AQI {n}",
    hi: "AQI {n}",
    kn: "AQI {n}",
  },
  yoPlaces: {
    en: "Places",
    hi: "स्थान",
    kn: "ಸ್ಥಳಗಳು",
  },
  yoPlacesFooter: {
    en: "The active place drives Today and Trends. Places stay on this device.",
    hi: "सक्रिय जगह आज और रुझान को चलाती है। जगहें इसी डिवाइस पर रहती हैं।",
    kn: "ಸಕ್ರಿಯ ಸ್ಥಳವು ಇಂದು ಮತ್ತು ಪ್ರವೃತ್ತಿಗಳನ್ನು ನಿಯಂತ್ರಿಸುತ್ತದೆ. ಸ್ಥಳಗಳು ಈ ಸಾಧನದಲ್ಲೇ ಉಳಿಯುತ್ತವೆ.",
  },
  yoActive: {
    en: "active",
    hi: "सक्रिय",
    kn: "ಸಕ್ರಿಯ",
  },
  yoRemovePlace: {
    en: "Remove {name}",
    hi: "{name} हटाएँ",
    kn: "{name} ತೆಗೆದುಹಾಕಿ",
  },
  yoAddFirst: {
    en: "Place added",
    hi: "जगह जुड़ गई",
    kn: "ಸ್ಥಳ ಸೇರಿಸಲಾಗಿದೆ",
  },
  yoAboutTitle: {
    en: "Where the numbers come from",
    hi: "आँकड़े कहाँ से आते हैं",
    kn: "ಅಂಕಿಅಂಶಗಳು ಎಲ್ಲಿಂದ ಬರುತ್ತವೆ",
  },
  yoAbModH: {
    en: "Modelled.",
    hi: "मॉडल अनुमान।",
    kn: "ಮಾದರಿ ಅಂದಾಜು.",
  },
  yoAbModB: {
    en: "Air quality and PM2.5 for a place come from the Open-Meteo atmospheric model at that point. They are estimates, not a street-level sensor.",
    hi: "किसी जगह की वायु गुणवत्ता और PM2.5 उस बिंदु पर Open-Meteo वायुमंडलीय मॉडल से आते हैं। ये अनुमान हैं, गली-स्तर का सेंसर नहीं।",
    kn: "ಒಂದು ಸ್ಥಳದ ಗಾಳಿ ಗುಣಮಟ್ಟ ಮತ್ತು PM2.5 ಆ ಬಿಂದುವಿನ Open-Meteo ವಾತಾವರಣ ಮಾದರಿಯಿಂದ ಬರುತ್ತವೆ. ಇವು ಅಂದಾಜುಗಳು, ಬೀದಿ ಮಟ್ಟದ ಸೆನ್ಸರ್ ಅಲ್ಲ.",
  },
  yoAbObsH: {
    en: "Observed.",
    hi: "मापा गया।",
    kn: "ಅಳೆಯಲಾಗಿದೆ.",
  },
  yoAbObsB: {
    en: "Only readings labelled Observed come from CPCB monitoring stations, and only near the stations that reported them. Modelled values are never shown as a monitor.",
    hi: "सिर्फ़ \"मापा गया\" लिखी रीडिंग CPCB मॉनिटरिंग स्टेशनों से आती हैं, और सिर्फ़ उन स्टेशनों के पास की। मॉडल अनुमान को कभी मॉनिटर की तरह नहीं दिखाया जाता।",
    kn: "\"ಅಳೆಯಲಾಗಿದೆ\" ಎಂದು ಗುರುತಿಸಿದ ಮಾಪನಗಳು ಮಾತ್ರ CPCB ಮಾನಿಟರಿಂಗ್ ಕೇಂದ್ರಗಳಿಂದ ಬರುತ್ತವೆ, ಅದೂ ಆ ಕೇಂದ್ರಗಳ ಹತ್ತಿರ ಮಾತ್ರ. ಮಾದರಿ ಅಂದಾಜನ್ನು ಎಂದಿಗೂ ಮಾನಿಟರ್ ಎಂದು ತೋರಿಸುವುದಿಲ್ಲ.",
  },
  yoAbSampleH: {
    en: "Sample.",
    hi: "नमूना।",
    kn: "ಮಾದರಿ ಡೇಟಾ.",
  },
  yoAbSampleB: {
    en: "Breath rate, lung load and SpO₂ have no sensor in Vayu. They are labelled Sample and are not measurements. Derived scores say how they are calculated.",
    hi: "साँस की दर, फेफड़ों का भार और SpO₂ के लिए Vayu में कोई सेंसर नहीं है। इन्हें \"नमूना\" लिखा जाता है और ये माप नहीं हैं। व्युत्पन्न स्कोर बताते हैं कि वे कैसे निकाले गए।",
    kn: "ಉಸಿರಾಟದ ದರ, ಶ್ವಾಸಕೋಶದ ಭಾರ ಮತ್ತು SpO₂ ಗೆ Vayu ನಲ್ಲಿ ಸೆನ್ಸರ್ ಇಲ್ಲ. ಅವನ್ನು \"ಮಾದರಿ ಡೇಟಾ\" ಎಂದು ಗುರುತಿಸಲಾಗಿದೆ ಮತ್ತು ಅವು ಅಳತೆಗಳಲ್ಲ. ಲೆಕ್ಕಹಾಕಿದ ಅಂಕಗಳು ಹೇಗೆ ಲೆಕ್ಕಿಸಿದೆ ಎಂದು ಹೇಳುತ್ತವೆ.",
  },
  yoAbFallH: {
    en: "Fallbacks.",
    hi: "विकल्प।",
    kn: "ಪರ್ಯಾಯಗಳು.",
  },
  yoAbFallB: {
    en: "If a provider cannot be reached you will see Cached, Offline or Demo labels instead of a live look.",
    hi: "अगर किसी स्रोत तक पहुँच न हो तो लाइव दृश्य की जगह \"सहेजा हुआ\", \"ऑफ़लाइन\" या \"डेमो\" लेबल दिखेंगे।",
    kn: "ಯಾವುದೇ ಮೂಲ ತಲುಪದಿದ್ದರೆ ಲೈವ್ ನೋಟದ ಬದಲು \"ಉಳಿಸಿದ\", \"ಆಫ್‌ಲೈನ್\" ಅಥವಾ \"ಡೆಮೊ\" ಲೇಬಲ್‌ಗಳು ಕಾಣಿಸುತ್ತವೆ.",
  },
  yoAbDisclaimer: {
    en: "Vayu is information, not a medical device or medical advice. Full source list: DATA_SOURCES.md in the project repository.",
    hi: "Vayu जानकारी है, कोई चिकित्सा उपकरण या चिकित्सा सलाह नहीं। पूरी स्रोत सूची: प्रोजेक्ट रिपॉज़िटरी में DATA_SOURCES.md।",
    kn: "Vayu ಮಾಹಿತಿ ಮಾತ್ರ, ವೈದ್ಯಕೀಯ ಸಾಧನ ಅಥವಾ ವೈದ್ಯಕೀಯ ಸಲಹೆ ಅಲ್ಲ. ಪೂರ್ಣ ಮೂಲ ಪಟ್ಟಿ: ಪ್ರಾಜೆಕ್ಟ್ ರೆಪೊಸಿಟರಿಯ DATA_SOURCES.md.",
  },
  yoClearFooter: {
    en: "Removes saved places, language, name, preferences and cached air data from this device.",
    hi: "इस डिवाइस से सहेजी जगहें, भाषा, नाम, पसंद और कैश किया हुआ हवा का डेटा हटाता है।",
    kn: "ಈ ಸಾಧನದಿಂದ ಉಳಿಸಿದ ಸ್ಥಳಗಳು, ಭಾಷೆ, ಹೆಸರು, ಆದ್ಯತೆಗಳು ಮತ್ತು ಕ್ಯಾಶ್ ಮಾಡಿದ ಗಾಳಿ ಡೇಟಾ ತೆಗೆದುಹಾಕುತ್ತದೆ.",
  },
  yoClearTitle: {
    en: "Clear all local data?",
    hi: "सारा लोकल डेटा मिटाएँ?",
    kn: "ಎಲ್ಲಾ ಸ್ಥಳೀಯ ಡೇಟಾ ಅಳಿಸಬೇಕೆ?",
  },
  yoClearBody: {
    en: "This resets Vayu on this device and reloads the app. It cannot be undone.",
    hi: "इससे इस डिवाइस पर Vayu रीसेट हो जाएगा और ऐप फिर से लोड होगा। इसे वापस नहीं किया जा सकता।",
    kn: "ಇದು ಈ ಸಾಧನದಲ್ಲಿ Vayu ಅನ್ನು ಮರುಹೊಂದಿಸಿ ಆ್ಯಪ್ ಅನ್ನು ಮತ್ತೆ ಲೋಡ್ ಮಾಡುತ್ತದೆ. ಇದನ್ನು ಹಿಂತಿರುಗಿಸಲಾಗುವುದಿಲ್ಲ.",
  },
  yoTagline: {
    en: "Air-aware routes",
    hi: "हवा को ध्यान में रखने वाले रास्ते",
    kn: "ಗಾಳಿಯ ಗುಣಮಟ್ಟ ಗಮನಿಸುವ ಮಾರ್ಗಗಳು",
  },
  todayGreetMorning: {
    en: "Good morning",
    hi: "सुप्रभात",
    kn: "ಶುಭೋದಯ",
  },
  todayGreetAfternoon: {
    en: "Good afternoon",
    hi: "नमस्कार",
    kn: "ಶುಭ ಮಧ್ಯಾಹ್ನ",
  },
  todayGreetEvening: {
    en: "Good evening",
    hi: "शुभ संध्या",
    kn: "ಶುಭ ಸಂಜೆ",
  },
  todayGreetNight: {
    en: "Good night",
    hi: "शुभ रात्रि",
    kn: "ಶುಭ ರಾತ್ರಿ",
  },
  provDemo: {
    en: "Demo",
    hi: "डेमो",
    kn: "ಡೆಮೊ",
  },
  airNoValue: {
    en: "No AQI value for this place right now.",
    hi: "इस जगह के लिए अभी कोई AQI मान नहीं है।",
    kn: "ಈ ಸ್ಥಳಕ್ಕೆ ಈಗ AQI ಮೌಲ್ಯ ಲಭ್ಯವಿಲ್ಲ.",
  },
  updatedWhen: {
    en: "Updated {when}",
    hi: "{when} अपडेट हुआ",
    kn: "{when} ನವೀಕರಿಸಲಾಗಿದೆ",
  },
  hourNoData: {
    en: "No data for this hour",
    hi: "इस घंटे का डेटा नहीं है",
    kn: "ಈ ಗಂಟೆಯ ಡೇಟಾ ಇಲ್ಲ",
  },
  dayCurveLabel: {
    en: "Air quality across the day. Use the arrow keys to move between hours.",
    hi: "दिन भर की हवा की गुणवत्ता। घंटे बदलने के लिए तीर कुंजियाँ दबाएँ।",
    kn: "ದಿನವಿಡೀ ಗಾಳಿಯ ಗುಣಮಟ್ಟ. ಗಂಟೆಗಳ ನಡುವೆ ಚಲಿಸಲು ಬಾಣದ ಕೀಲಿಗಳನ್ನು ಬಳಸಿ.",
  },
  dayDialLabel: {
    en: "Air quality by hour",
    hi: "घंटे के अनुसार हवा की गुणवत्ता",
    kn: "ಗಂಟೆಯ ಪ್ರಕಾರ ಗಾಳಿಯ ಗುಣಮಟ್ಟ",
  },
  lowLabel: {
    en: "Low",
    hi: "सबसे कम",
    kn: "ಕನಿಷ್ಠ",
  },
  trendImproving: {
    en: "Getting cleaner",
    hi: "हवा साफ़ हो रही है",
    kn: "ಗಾಳಿ ಶುದ್ಧವಾಗುತ್ತಿದೆ",
  },
  trendWorsening: {
    en: "Getting worse",
    hi: "हवा बिगड़ रही है",
    kn: "ಗಾಳಿ ಹದಗೆಡುತ್ತಿದೆ",
  },
  trendSteady: {
    en: "Holding steady",
    hi: "स्थिर बनी हुई है",
    kn: "ಸ್ಥಿರವಾಗಿದೆ",
  },
  windowRange: {
    en: "{from} to {to}",
    hi: "{from} से {to}",
    kn: "{from} ರಿಂದ {to}",
  },
  windowAqi: {
    en: "About AQI {aqi}, modelled",
    hi: "लगभग AQI {aqi}, मॉडल अनुमान",
    kn: "ಸುಮಾರು AQI {aqi}, ಮಾದರಿ ಅಂದಾಜು",
  },
  noWindow: {
    en: "No clean window to suggest for the rest of today.",
    hi: "आज के बाकी समय के लिए कोई साफ़ समय सुझाने लायक नहीं है।",
    kn: "ಇಂದಿನ ಉಳಿದ ಸಮಯಕ್ಕೆ ಸೂಚಿಸಲು ಶುದ್ಧ ಸಮಯ ಇಲ್ಲ.",
  },
  dayUnavailable: {
    en: "Hourly air data isn't available right now.",
    hi: "घंटे-दर-घंटे का हवा डेटा अभी उपलब्ध नहीं है।",
    kn: "ಗಂಟೆವಾರು ಗಾಳಿ ಡೇಟಾ ಈಗ ಲಭ್ಯವಿಲ್ಲ.",
  },
  pollutantsTitle: {
    en: "Pollutants",
    hi: "प्रदूषक",
    kn: "ಮಾಲಿನ್ಯಕಾರಕಗಳು",
  },
  pollGuide: {
    en: "guide {n}",
    hi: "मानक {n}",
    kn: "ಮಾರ್ಗಸೂಚಿ {n}",
  },
  pollNote: {
    en: "µg/m³ · bar shows the share of the guide value",
    hi: "µg/m³ · पट्टी मानक मान का हिस्सा दिखाती है",
    kn: "µg/m³ · ಪಟ್ಟಿಯು ಮಾರ್ಗಸೂಚಿ ಮೌಲ್ಯದ ಪಾಲನ್ನು ತೋರಿಸುತ್ತದೆ",
  },
  footModelled: {
    en: "Modelled by Open-Meteo for a point near {place}; not a monitor reading.",
    hi: "{place} के पास के एक बिंदु के लिए Open-Meteo का मॉडल अनुमान; यह मॉनिटर का मापा हुआ मान नहीं है।",
    kn: "{place} ಬಳಿಯ ಒಂದು ಬಿಂದುವಿಗೆ Open-Meteo ಮಾದರಿ ಅಂದಾಜು; ಇದು ಮಾನಿಟರ್ ಅಳತೆ ಅಲ್ಲ.",
  },
  footCached: {
    en: "Cached model result from Open-Meteo for a point near {place}.",
    hi: "{place} के पास के एक बिंदु का Open-Meteo से सहेजा हुआ मॉडल परिणाम।",
    kn: "{place} ಬಳಿಯ ಒಂದು ಬಿಂದುವಿನ Open-Meteo ಉಳಿಸಿದ ಮಾದರಿ ಫಲಿತಾಂಶ.",
  },
  footOffline: {
    en: "Offline: last saved model result for a point near {place}.",
    hi: "ऑफ़लाइन: {place} के पास के एक बिंदु का आख़िरी सहेजा हुआ मॉडल परिणाम।",
    kn: "ಆಫ್‌ಲೈನ್: {place} ಬಳಿಯ ಒಂದು ಬಿಂದುವಿನ ಕೊನೆಯ ಉಳಿಸಿದ ಮಾದರಿ ಫಲಿತಾಂಶ.",
  },
  footDemo: {
    en: "Demo fixture, not a live reading.",
    hi: "डेमो नमूना है, लाइव मान नहीं।",
    kn: "ಇದು ಡೆಮೊ ಮಾದರಿ, ಲೈವ್ ಮೌಲ್ಯ ಅಲ್ಲ.",
  },
  searchHint: {
    en: "Type at least two letters to search.",
    hi: "खोजने के लिए कम से कम दो अक्षर लिखें।",
    kn: "ಹುಡುಕಲು ಕನಿಷ್ಠ ಎರಡು ಅಕ್ಷರ ಬರೆಯಿರಿ.",
  },
  searchEmpty: {
    en: "No places match \"{q}\".",
    hi: "\"{q}\" से कोई जगह नहीं मिली।",
    kn: "\"{q}\" ಗೆ ಹೊಂದುವ ಸ್ಥಳ ಸಿಗಲಿಲ್ಲ.",
  },
  searchError: {
    en: "Search is unavailable. Check your connection and try again.",
    hi: "खोज अभी उपलब्ध नहीं है। कनेक्शन जाँचकर दोबारा कोशिश करें।",
    kn: "ಹುಡುಕಾಟ ಲಭ್ಯವಿಲ್ಲ. ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
  },
  addPlaceTitle: {
    en: "Add this place",
    hi: "यह जगह जोड़ें",
    kn: "ಈ ಸ್ಥಳ ಸೇರಿಸಿ",
  },
  placeNameLabel: {
    en: "Name",
    hi: "नाम",
    kn: "ಹೆಸರು",
  },
  whatIsPlace: {
    en: "What is this place?",
    hi: "यह कौन-सी जगह है?",
    kn: "ಇದು ಯಾವ ಸ್ಥಳ?",
  },
  kindHome: {
    en: "Home",
    hi: "घर",
    kn: "ಮನೆ",
  },
  kindWork: {
    en: "Work",
    hi: "काम",
    kn: "ಕೆಲಸ",
  },
  kindCollege: {
    en: "College",
    hi: "कॉलेज",
    kn: "ಕಾಲೇಜು",
  },
  kindOther: {
    en: "Other",
    hi: "अन्य",
    kn: "ಇತರೆ",
  },
  airThereNow: {
    en: "Air there now",
    hi: "वहाँ की हवा अभी",
    kn: "ಅಲ್ಲಿನ ಗಾಳಿ ಈಗ",
  },
  locOutside: {
    en: "Vayu covers places in India only.",
    hi: "वायु सिर्फ़ भारत की जगहों के लिए है।",
    kn: "ವಾಯು ಭಾರತದ ಸ್ಥಳಗಳಿಗೆ ಮಾತ್ರ.",
  },
  locUnavailable: {
    en: "Location isn't available on this device.",
    hi: "इस डिवाइस पर लोकेशन उपलब्ध नहीं है।",
    kn: "ಈ ಸಾಧನದಲ್ಲಿ ಸ್ಥಳ ಲಭ್ಯವಿಲ್ಲ.",
  },
  lastPlace: {
    en: "Keep at least one saved place.",
    hi: "कम से कम एक जगह सहेजी रखें।",
    kn: "ಕನಿಷ್ಠ ಒಂದು ಸ್ಥಳವನ್ನು ಉಳಿಸಿಕೊಳ್ಳಿ.",
  },
  myLocation: {
    en: "My location",
    hi: "मेरी लोकेशन",
    kn: "ನನ್ನ ಸ್ಥಳ",
  },
  firstPlaceTitle: {
    en: "{place} added",
    hi: "{place} जुड़ गया",
    kn: "{place} ಸೇರಿಸಲಾಗಿದೆ",
  },
  firstPlaceBody: {
    en: "The first place you added. Switch between places any time from the top left.",
    hi: "आपकी जोड़ी हुई पहली जगह। ऊपर बाईं ओर से कभी भी जगह बदल सकते हैं।",
    kn: "ನೀವು ಸೇರಿಸಿದ ಮೊದಲ ಸ್ಥಳ. ಮೇಲಿನ ಎಡಭಾಗದಿಂದ ಯಾವಾಗ ಬೇಕಾದರೂ ಸ್ಥಳ ಬದಲಿಸಬಹುದು.",
  },
  navMain: {
    en: "Main navigation",
    hi: "मुख्य नेविगेशन",
    kn: "ಮುಖ್ಯ ನ್ಯಾವಿಗೇಶನ್",
  },
  v3Welcome: {
    en: "Hi, welcome to Vayu",
    hi: "नमस्ते, वायु में आपका स्वागत है",
    kn: "ನಮಸ್ಕಾರ, ವಾಯುಗೆ ಸ್ವಾಗತ",
  },
  v3WelcomeSub: {
    en: "First time here? Let's check the air together.",
    hi: "पहली बार आए हैं? चलिए साथ मिलकर हवा देखें।",
    kn: "ಮೊದಲ ಬಾರಿಗೆ ಬಂದಿದ್ದೀರಾ? ಜೊತೆಯಾಗಿ ಗಾಳಿಯನ್ನು ನೋಡೋಣ.",
  },
  v3OpenSky: {
    en: "Open my sky",
    hi: "मेरा आसमान खोलें",
    kn: "ನನ್ನ ಆಕಾಶ ತೆರೆಯಿರಿ",
  },
  v3LangTitle: {
    en: "Choose your language",
    hi: "अपनी भाषा चुनें",
    kn: "ನಿಮ್ಮ ಭಾಷೆಯನ್ನು ಆರಿಸಿ",
  },
  v3PlaceTitle: {
    en: "Where do you breathe?",
    hi: "आप कहाँ साँस लेते हैं?",
    kn: "ನೀವು ಎಲ್ಲಿ ಉಸಿರಾಡುತ್ತೀರಿ?",
  },
  v3AlertsTitle: {
    en: "Gentle alerts",
    hi: "हल्के अलर्ट",
    kn: "ಮೃದು ಎಚ್ಚರಿಕೆಗಳು",
  },
  v3AlertsOn: {
    en: "AQI alerts",
    hi: "AQI अलर्ट",
    kn: "AQI ಎಚ್ಚರಿಕೆಗಳು",
  },
  v3AlertsHint: {
    en: "A nudge when the air turns heavy.",
    hi: "हवा भारी होने पर एक हल्की सूचना।",
    kn: "ಗಾಳಿ ಭಾರವಾದಾಗ ಒಂದು ಸೂಚನೆ.",
  },
  v3AlertAt: {
    en: "Alert me above",
    hi: "इससे ऊपर अलर्ट करें",
    kn: "ಇದಕ್ಕಿಂತ ಮೇಲಿದ್ದರೆ ಎಚ್ಚರಿಸಿ",
  },
  v3Next: {
    en: "Next",
    hi: "आगे",
    kn: "ಮುಂದೆ",
  },
  v3Step: {
    en: "Step {n} of {total}",
    hi: "चरण {n}/{total}",
    kn: "ಹಂತ {n}/{total}",
  },
  v3CleanestHours: {
    en: "Cleanest hours",
    hi: "सबसे साफ़ घंटे",
    kn: "ಅತ್ಯಂತ ಶುದ್ಧ ಗಂಟೆಗಳು",
  },
  v3SentGood: {
    en: "Clean air in {place} {when}.",
    hi: "{place} में {when} हवा साफ़ है।",
    kn: "{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಶುದ್ಧವಾಗಿದೆ.",
  },
  v3SentModerate: {
    en: "Fair air in {place} {when}.",
    hi: "{place} में {when} हवा ठीक-ठाक है।",
    kn: "{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಸಾಧಾರಣವಾಗಿದೆ.",
  },
  v3SentSensitive: {
    en: "Air in {place} is a little heavy {when}.",
    hi: "{place} में {when} हवा थोड़ी भारी है।",
    kn: "{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಸ್ವಲ್ಪ ಭಾರವಾಗಿದೆ.",
  },
  v3SentUnhealthy: {
    en: "Heavy air in {place} {when}.",
    hi: "{place} में {when} हवा भारी है।",
    kn: "{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಭಾರವಾಗಿದೆ.",
  },
  v3SentVeryUnhealthy: {
    en: "Very heavy air in {place} {when}.",
    hi: "{place} में {when} हवा बहुत भारी है।",
    kn: "{place}ನಲ್ಲಿ {when} ಗಾಳಿ ತುಂಬಾ ಭಾರವಾಗಿದೆ.",
  },
  v3SentHazardous: {
    en: "Hazardous air in {place} {when}.",
    hi: "{place} में {when} हवा खतरनाक है।",
    kn: "{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಅಪಾಯಕಾರಿಯಾಗಿದೆ.",
  },
  v3WhenNow: {
    en: "right now",
    hi: "अभी",
    kn: "ಈಗ",
  },
  v3WhenAt: {
    en: "at {time}",
    hi: "{time} पर",
    kn: "{time}ಕ್ಕೆ",
  },
  v3ProvModelled: {
    en: "Open-Meteo model estimate",
    hi: "Open-Meteo मॉडल अनुमान",
    kn: "Open-Meteo ಮಾದರಿ ಅಂದಾಜು",
  },
  v3ProvCached: {
    en: "Last saved model result",
    hi: "आख़िरी सहेजा गया मॉडल परिणाम",
    kn: "ಕೊನೆಯ ಉಳಿಸಿದ ಮಾದರಿ ಫಲಿತಾಂಶ",
  },
  v3ProvOffline: {
    en: "No connection, showing what this device saved",
    hi: "कनेक्शन नहीं, डिवाइस में सहेजा परिणाम दिख रहा है",
    kn: "ಸಂಪರ್ಕವಿಲ್ಲ, ಸಾಧನದಲ್ಲಿ ಉಳಿಸಿದ ಫಲಿತಾಂಶ ತೋರಿಸಲಾಗುತ್ತಿದೆ",
  },
  v3ProvDemo: {
    en: "Illustrative demo data, not a live reading",
    hi: "उदाहरण के लिए डेमो डेटा, लाइव रीडिंग नहीं",
    kn: "ಉದಾಹರಣೆಗಾಗಿ ಡೆಮೊ ಡೇಟಾ, ನೇರ ಮಾಪನವಲ್ಲ",
  },
  v3Day: {
    en: "Your day",
    hi: "आपका दिन",
    kn: "ನಿಮ್ಮ ದಿನ",
  },
  v3SheetOpen: {
    en: "Show your day",
    hi: "अपना दिन दिखाएँ",
    kn: "ನಿಮ್ಮ ದಿನ ತೋರಿಸಿ",
  },
  v3SheetClose: {
    en: "Hide details",
    hi: "विवरण छिपाएँ",
    kn: "ವಿವರ ಮರೆಮಾಡಿ",
  },
  v3MapActions: {
    en: "Map actions",
    hi: "मानचित्र विकल्प",
    kn: "ನಕ್ಷೆ ಕ್ರಿಯೆಗಳು",
  },
  v3MapFit: {
    en: "Fit routes in view",
    hi: "मार्ग मानचित्र में दिखाएँ",
    kn: "ಮಾರ್ಗಗಳನ್ನು ನಕ್ಷೆಯಲ್ಲಿ ತೋರಿಸಿ",
  },
  v3MapLocate: {
    en: "Use my location",
    hi: "मेरा स्थान उपयोग करें",
    kn: "ನನ್ನ ಸ್ಥಳ ಬಳಸಿ",
  },
  v3MapUnavailable: {
    en: "Map unavailable",
    hi: "मानचित्र उपलब्ध नहीं है",
    kn: "ನಕ್ಷೆ ಲಭ್ಯವಿಲ್ಲ",
  },
  v3MapTap: {
    en: "Tap the map to set the point",
    hi: "बिंदु तय करने के लिए मानचित्र पर टैप करें",
    kn: "ಬಿಂದು ಹೊಂದಿಸಲು ನಕ್ಷೆಯನ್ನು ಒತ್ತಿ",
  },
  v3RtExpand: {
    en: "Show all routes",
    hi: "सभी मार्ग दिखाएँ",
    kn: "ಎಲ್ಲಾ ಮಾರ್ಗಗಳನ್ನು ತೋರಿಸಿ",
  },
  v3RtCollapse: {
    en: "Hide routes",
    hi: "मार्ग छिपाएँ",
    kn: "ಮಾರ್ಗಗಳನ್ನು ಮರೆಮಾಡಿ",
  },
  v3RtCount: {
    en: "{count} routes",
    hi: "{count} मार्ग",
    kn: "{count} ಮಾರ್ಗಗಳು",
  },
  v3TrMean: {
    en: "Average",
    hi: "औसत",
    kn: "ಸರಾಸರಿ",
  },
  v3TrMax: {
    en: "Highest",
    hi: "सबसे ऊँचा",
    kn: "ಅತಿ ಹೆಚ್ಚು",
  },
  v3TrAt: {
    en: "Peak hour",
    hi: "चरम समय",
    kn: "ಗರಿಷ್ಠ ಸಮಯ",
  },
  v3TrToday: {
    en: "Today",
    hi: "आज",
    kn: "ಇಂದು",
  },
  v3TrPick: {
    en: "Pick a day",
    hi: "एक दिन चुनें",
    kn: "ಒಂದು ದಿನ ಆರಿಸಿ",
  },
  v3TrWeekEye: {
    en: "This week",
    hi: "इस सप्ताह",
    kn: "ಈ ವಾರ",
  },
  v3TrDayEye: {
    en: "The day",
    hi: "यह दिन",
    kn: "ಈ ದಿನ",
  },
  v3TrPatEye: {
    en: "Patterns",
    hi: "पैटर्न",
    kn: "ಮಾದರಿಗಳು",
  },
  v3TrGoodDays: {
    en: "Cleaner air on {n} of {m} days",
    hi: "{m} में से {n} दिन साफ़ हवा",
    kn: "{m} ದಿನಗಳಲ್ಲಿ {n} ದಿನ ಶುದ್ಧ ಗಾಳಿ",
  },
  v3TrHeavy: {
    en: "A heavy week",
    hi: "प्रदूषित सप्ताह",
    kn: "ಮಾಲಿನ್ಯದ ವಾರ",
  },
  v3TrWeekBody: {
    en: "Average AQI {avg} · Peak {hour}",
    hi: "औसत AQI {avg} · चरम {hour}",
    kn: "ಸರಾಸರಿ AQI {avg} · ಗರಿಷ್ಠ {hour}",
  },
  v3TrWeekBodyNoPeak: {
    en: "Average AQI {avg}",
    hi: "औसत AQI {avg}",
    kn: "ಸರಾಸರಿ AQI {avg}",
  },
  v3Hello: {
    en: "Hi, welcome to",
    hi: "नमस्ते, आपका स्वागत है",
    kn: "ನಮಸ್ಕಾರ, ಸ್ವಾಗತ",
  },
  v3Brand: {
    en: "Vayu",
    hi: "वायु",
    kn: "ವಾಯು",
  },
  v3bChangeTo: {
    en: "Choose another place",
    hi: "कोई और जगह चुनें",
    kn: "ಬೇರೆ ಸ್ಥಳ ಆಯ್ಕೆಮಾಡಿ",
  },
  v3cClear: {
    en: "Clear",
    hi: "साफ़ करें",
    kn: "ತೆರವುಗೊಳಿಸಿ",
  },
  v3cNoPlaces: {
    en: "No places yet",
    hi: "अभी कोई जगह नहीं",
    kn: "ಇನ್ನೂ ಯಾವುದೇ ಸ್ಥಳವಿಲ್ಲ",
  },
  v3cNoPlacesHint: {
    en: "Search for a city to save your first place.",
    hi: "अपनी पहली जगह सहेजने के लिए शहर खोजें।",
    kn: "ನಿಮ್ಮ ಮೊದಲ ಸ್ಥಳವನ್ನು ಉಳಿಸಲು ನಗರ ಹುಡುಕಿ.",
  },
  v3cPlaceAdded: {
    en: "{place} added",
    hi: "{place} जोड़ी गई",
    kn: "{place} ಸೇರಿಸಲಾಗಿದೆ",
  },
  v3cDragClose: {
    en: "Drag down to close",
    hi: "बंद करने के लिए नीचे खींचें",
    kn: "ಮುಚ್ಚಲು ಕೆಳಗೆ ಎಳೆಯಿರಿ",
  },
  v4Hours: { en: "Hours", hi: "घंटे", kn: "ಗಂಟೆಗಳು" },
  v4Advice: { en: "Advice", hi: "सलाह", kn: "ಸಲಹೆ" },
  v4Scale: { en: "AQI scale", hi: "AQI पैमाना", kn: "AQI ಮಾಪಕ" },
  v4HourPick: { en: "Pick an hour", hi: "घंटा चुनें", kn: "ಗಂಟೆ ಆಯ್ಕೆಮಾಡಿ" },
  v4Back: { en: "Back", hi: "वापस", kn: "ಹಿಂದೆ" },
  v4Undo: { en: "Undo", hi: "पूर्ववत करें", kn: "ರದ್ದುಮಾಡಿ" },
  v4WhereTo: { en: "Where to?", hi: "कहाँ जाना है?", kn: "ಎಲ್ಲಿಗೆ ಹೋಗಬೇಕು?" },
  v4YourPlaces: { en: "Your places", hi: "आपकी जगहें", kn: "ನಿಮ್ಮ ಸ್ಥಳಗಳು" },
  v4Healthiest: { en: "Healthiest", hi: "सबसे सेहतमंद", kn: "ಅತ್ಯಂತ ಆರೋಗ್ಯಕರ" },
  v4SimilarAir: { en: "Similar air on all routes", hi: "सभी रास्तों पर हवा लगभग एक जैसी", kn: "ಎಲ್ಲಾ ಮಾರ್ಗಗಳಲ್ಲಿ ಗಾಳಿ ಸುಮಾರು ಒಂದೇ" },
  v4PmGood: { en: "Clean", hi: "साफ़", kn: "ಶುದ್ಧ" },
  v4PmFair: { en: "Fair", hi: "ठीक-ठाक", kn: "ಸಾಧಾರಣ" },
  v4PmModerate: { en: "Moderate", hi: "मध्यम", kn: "ಮಧ್ಯಮ" },
  v4ChooseRoute: { en: "Choose a route", hi: "रास्ता चुनें", kn: "ಮಾರ್ಗ ಆಯ್ಕೆಮಾಡಿ" },
  v4VerdictCleaner: { en: "Breathes {pct}% less smoke · {min} min longer", hi: "{pct}% कम धुआँ · {min} मिनट ज़्यादा", kn: "{pct}% ಕಡಿಮೆ ಹೊಗೆ · {min} ನಿಮಿಷ ಹೆಚ್ಚು" },
  v4VerdictBest: { en: "Fastest and cleanest", hi: "सबसे तेज़ और सबसे साफ़", kn: "ಅತಿ ವೇಗ ಮತ್ತು ಅತಿ ಶುದ್ಧ" },
  v4VerdictFaster: { en: "Quickest, but {pct}% more smoke", hi: "सबसे तेज़, पर {pct}% ज़्यादा धुआँ", kn: "ಅತಿ ವೇಗ, ಆದರೆ {pct}% ಹೆಚ್ಚು ಹೊಗೆ" },
  v4PmPoor: { en: "Poor", hi: "खराब", kn: "ಕಳಪೆ" },
};
