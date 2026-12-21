/** Text for the route list that is not in i18n/strings.ts. Every key has English, Hindi and Kannada. */
import type { CopyTable } from '../copy';

export type RouteKey =
  | 'bandGood'
  | 'bandModerate'
  | 'bandPoor'
  | 'bandVeryPoor'
  | 'shortGood'
  | 'shortModerate'
  | 'shortPoor'
  | 'shortVeryPoor'
  | 'noAir'
  | 'titleCleanest'
  | 'titleFastest'
  | 'titleBoth'
  | 'titleBalanced'
  | 'arrive'
  | 'along'
  | 'alongHide'
  | 'worst'
  | 'cleanest'
  | 'cueFirst'
  | 'cueLast'
  | 'cueMid'
  | 'sBest'
  | 'sAllSame'
  | 'sSameAir'
  | 'sBut'
  | 'sWith'
  | 'sOnly'
  | 'slower'
  | 'saves'
  | 'less'
  | 'more'
  | 'moreVsClean'
  | 'similar'
  | 'noteObserved'
  | 'noteModelled'
  | 'noteMixed'
  | 'stripTitle'
  | 'routeN'
  | 'routeOnly'
  | 'sSimilar'
  | 'slowerShort'
  | 'wholeRoute'
  | 'stretchFocus'
  | 'sheetLabel'
  | 'recenter'
  | 'hlTrees'
  | 'hlParks'
  | 'hlWaterfront'
  | 'hlAvoidsHighways'
  | 'hlQuietPaths'
  | 'hlBusyRoads'
  | 'hlUnpavedDust'
  | 'hlSteepClimb'
  | 'hlFlat'
  | 'hlHighUvShade'
  | 'corridorTitle'
  | 'metricGreen'
  | 'metricHighways'
  | 'metricQuiet'
  | 'metricClimb'
  | 'metricDust'
  | 'metricContext'
  | 'noteWithCorridor';

export const ROUTE_COPY: CopyTable<RouteKey> = {
  bandGood: { en: 'Good air', hi: 'हवा अच्छी', kn: 'ಗಾಳಿ ಉತ್ತಮ' },
  bandModerate: { en: 'Moderate air', hi: 'हवा मध्यम', kn: 'ಗಾಳಿ ಮಧ್ಯಮ' },
  bandPoor: { en: 'Poor air', hi: 'हवा खराब', kn: 'ಗಾಳಿ ಕಳಪೆ' },
  bandVeryPoor: {
    en: 'Very poor air',
    hi: 'हवा बहुत खराब',
    kn: 'ಗಾಳಿ ತುಂಬಾ ಕಳಪೆ',
  },
  shortGood: { en: 'Good', hi: 'अच्छी', kn: 'ಉತ್ತಮ' },
  shortModerate: { en: 'Moderate', hi: 'मध्यम', kn: 'ಮಧ್ಯಮ' },
  shortPoor: { en: 'Poor', hi: 'खराब', kn: 'ಕಳಪೆ' },
  shortVeryPoor: { en: 'Very poor', hi: 'बहुत खराब', kn: 'ತುಂಬಾ ಕಳಪೆ' },
  noAir: { en: 'No air data', hi: 'हवा का डेटा नहीं', kn: 'ಗಾಳಿ ಡೇಟಾ ಇಲ್ಲ' },
  titleCleanest: {
    en: 'Best for your lungs',
    hi: 'फेफड़ों के लिए सबसे अच्छा',
    kn: 'ಶ್ವಾಸಕೋಶಕ್ಕೆ ಉತ್ತಮ',
  },
  titleFastest: { en: 'Fastest', hi: 'सबसे तेज़', kn: 'ಅತಿ ವೇಗ' },
  titleBoth: {
    en: 'Best for your lungs and fastest',
    hi: 'फेफड़ों के लिए सबसे अच्छा और सबसे तेज़',
    kn: 'ಶ್ವಾಸಕೋಶಕ್ಕೆ ಉತ್ತಮ ಮತ್ತು ಅತಿ ವೇಗ',
  },
  titleBalanced: { en: 'Balanced', hi: 'संतुलित', kn: 'ಸಮತೋಲಿತ' },
  arrive: { en: 'Arrive {time}', hi: 'पहुँचेंगे {time}', kn: 'ತಲುಪುವುದು {time}' },
  along: { en: 'Along the way', hi: 'रास्ते भर', kn: 'ಮಾರ್ಗದುದ್ದಕ್ಕೂ' },
  alongHide: { en: 'Hide', hi: 'छिपाएँ', kn: 'ಮರೆಮಾಡಿ' },
  worst: { en: 'Worst stretch', hi: 'सबसे खराब हिस्सा', kn: 'ಅತ್ಯಂತ ಕಳಪೆ ಭಾಗ' },
  cleanest: {
    en: 'Cleanest stretch',
    hi: 'सबसे साफ़ हिस्सा',
    kn: 'ಅತ್ಯಂತ ಶುದ್ಧ ಭಾಗ',
  },
  cueFirst: {
    en: 'Start to {unit} {b}',
    hi: 'शुरू से {unit} {b} तक',
    kn: 'ಆರಂಭದಿಂದ {unit} {b} ವರೆಗೆ',
  },
  cueLast: {
    en: 'From {unit} {a} to the end',
    hi: '{unit} {a} से अंत तक',
    kn: '{unit} {a} ರಿಂದ ಕೊನೆಯವರೆಗೆ',
  },
  cueMid: {
    en: 'From {unit} {a} to {b}',
    hi: '{unit} {a} से {b} तक',
    kn: '{unit} {a} ರಿಂದ {b} ವರೆಗೆ',
  },
  sBest: {
    en: 'Cleanest and fastest of these routes.',
    hi: 'इन रास्तों में सबसे साफ़ और सबसे तेज़।',
    kn: 'ಈ ಮಾರ್ಗಗಳಲ್ಲಿ ಅತ್ಯಂತ ಶುದ್ಧ ಮತ್ತು ಅತಿ ವೇಗ.',
  },
  sAllSame: {
    en: 'Air and time are about the same on every route.',
    hi: 'हर रास्ते पर हवा और समय लगभग एक जैसे हैं।',
    kn: 'ಎಲ್ಲ ಮಾರ್ಗಗಳಲ್ಲೂ ಗಾಳಿ ಮತ್ತು ಸಮಯ ಸುಮಾರು ಒಂದೇ.',
  },
  sSameAir: {
    en: 'Air is about the same on every route.',
    hi: 'हर रास्ते पर हवा लगभग एक जैसी है।',
    kn: 'ಎಲ್ಲ ಮಾರ್ಗಗಳಲ್ಲೂ ಗಾಳಿ ಸುಮಾರು ಒಂದೇ.',
  },
  sBut: { en: '{a}, but {b}.', hi: '{a}, लेकिन {b}।', kn: '{a}, ಆದರೆ {b}.' },
  sWith: { en: '{a}, with {b}.', hi: '{a}, और {b}।', kn: '{a}, ಮತ್ತು {b}.' },
  sOnly: { en: '{a}.', hi: '{a}।', kn: '{a}.' },
  slower: {
    en: '{n} min slower than the fastest',
    hi: 'सबसे तेज़ से {n} मिनट ज़्यादा',
    kn: 'ಅತಿ ವೇಗಕ್ಕಿಂತ {n} ನಿಮಿಷ ಹೆಚ್ಚು',
  },
  saves: { en: 'Saves {n} min', hi: '{n} मिनट की बचत', kn: '{n} ನಿಮಿಷ ಉಳಿತಾಯ' },
  less: {
    en: '{p}% less PM2.5 exposure',
    hi: 'PM2.5 {p}% कम',
    kn: 'PM2.5 {p}% ಕಡಿಮೆ',
  },
  more: {
    en: '{p}% more PM2.5 exposure',
    hi: 'PM2.5 {p}% ज़्यादा',
    kn: 'PM2.5 {p}% ಹೆಚ್ಚು',
  },
  moreVsClean: {
    en: '{p}% more PM2.5 exposure than the cleanest',
    hi: 'सबसे साफ़ से PM2.5 {p}% ज़्यादा',
    kn: 'ಅತ್ಯಂತ ಶುದ್ಧಕ್ಕಿಂತ PM2.5 {p}% ಹೆಚ್ಚು',
  },
  similar: {
    en: 'similar PM2.5 exposure',
    hi: 'PM2.5 लगभग बराबर',
    kn: 'PM2.5 ಸುಮಾರು ಸಮಾನ',
  },
  noteObserved: {
    en: 'Air from nearby monitors, not street-level readings.',
    hi: 'पास के मॉनिटरों की हवा, गली-स्तर की माप नहीं।',
    kn: 'ಹತ್ತಿರದ ಮಾನಿಟರ್‌ಗಳ ಗಾಳಿ, ಬೀದಿ ಮಟ್ಟದ ಅಳತೆ ಅಲ್ಲ.',
  },
  noteModelled: {
    en: 'Modelled air for the area, not street-level readings.',
    hi: 'इलाके का मॉडल अनुमान, गली-स्तर की माप नहीं।',
    kn: 'ಪ್ರದೇಶದ ಮಾದರಿ ಅಂದಾಜು, ಬೀದಿ ಮಟ್ಟದ ಅಳತೆ ಅಲ್ಲ.',
  },
  stripTitle: { en: 'Choose a route', hi: 'रास्ता चुनें', kn: 'ಮಾರ್ಗ ಆರಿಸಿ' },
  routeN: { en: 'Route {n}', hi: 'रास्ता {n}', kn: 'ಮಾರ್ಗ {n}' },
  routeOnly: { en: 'Route', hi: 'रास्ता', kn: 'ಮಾರ್ಗ' },
  sSimilar: {
    en: 'Similar PM2.5 exposure to the fastest route.',
    hi: 'सबसे तेज़ रास्ते जैसा ही PM2.5।',
    kn: 'ಅತಿ ವೇಗದ ಮಾರ್ಗದಂತೆಯೇ PM2.5.',
  },
  slowerShort: {
    en: '{n} min slower than the fastest',
    hi: 'सबसे तेज़ से {n} मिनट ज़्यादा',
    kn: 'ಅತಿ ವೇಗಕ್ಕಿಂತ {n} ನಿಮಿಷ ಹೆಚ್ಚು',
  },
  wholeRoute: {
    en: 'Show whole route',
    hi: 'पूरा रास्ता दिखाएँ',
    kn: 'ಪೂರ್ಣ ಮಾರ್ಗ ತೋರಿಸಿ',
  },
  stretchFocus: {
    en: '{cue}: {band}, PM2.5 {v}.',
    hi: '{cue}: {band}, PM2.5 {v}।',
    kn: '{cue}: {band}, PM2.5 {v}.',
  },
  sheetLabel: { en: 'Route details', hi: 'रास्ते का विवरण', kn: 'ಮಾರ್ಗದ ವಿವರ' },
  recenter: {
    en: 'Show the whole trip',
    hi: 'पूरी यात्रा दिखाएँ',
    kn: 'ಪೂರ್ಣ ಪ್ರಯಾಣ ತೋರಿಸಿ',
  },
  noteMixed: {
    en: 'Monitors and modelled air, not street-level readings.',
    hi: 'मॉनिटर और मॉडल अनुमान, गली-स्तर की माप नहीं।',
    kn: 'ಮಾನಿಟರ್ ಮತ್ತು ಮಾದರಿ ಅಂದಾಜು, ಬೀದಿ ಮಟ್ಟದ ಅಳತೆ ಅಲ್ಲ.',
  },
  hlTrees: { en: 'Tree-lined', hi: 'पेड़ों से भरा', kn: 'ಮರಗಳ ನೆರಳು' },
  hlParks: { en: 'Near parks', hi: 'पार्कों के पास', kn: 'ಉದ್ಯಾನಗಳ ಹತ್ತಿರ' },
  hlWaterfront: { en: 'By water', hi: 'झील के पास', kn: 'ನೀರಿನ ಪಕ್ಕ' },
  hlAvoidsHighways: {
    en: 'Avoids main roads',
    hi: 'मुख्य सड़कों से दूर',
    kn: 'ಮುಖ್ಯ ರಸ್ತೆ ತಪ್ಪಿಸುತ್ತದೆ',
  },
  hlQuietPaths: { en: 'Quiet paths', hi: 'शांत रास्ते', kn: 'ಶಾಂತ ಮಾರ್ಗಗಳು' },
  hlBusyRoads: {
    en: 'Mostly busy roads',
    hi: 'अधिकतर व्यस्त सड़कें',
    kn: 'ಹೆಚ್ಚಾಗಿ ದಟ್ಟಣೆ ರಸ್ತೆಗಳು',
  },
  hlUnpavedDust: {
    en: 'Dusty unpaved stretch',
    hi: 'कच्चा धूल भरा हिस्सा',
    kn: 'ಧೂಳಿನ ಕಚ್ಚಾ ಭಾಗ',
  },
  hlSteepClimb: { en: 'Steep climb', hi: 'खड़ी चढ़ाई', kn: 'ಕಡಿದಾದ ಏರಿಕೆ' },
  hlFlat: { en: 'Flat route', hi: 'समतल रास्ता', kn: 'ಸಮತಟ್ಟಾದ ಮಾರ್ಗ' },
  hlHighUvShade: {
    en: 'Shaded for high UV',
    hi: 'तेज़ धूप में छाया',
    kn: 'ಹೆಚ್ಚು UV ಗೆ ನೆರಳು',
  },
  corridorTitle: {
    en: 'Along the corridor',
    hi: 'रास्ते का वातावरण',
    kn: 'ಮಾರ್ಗದ ಪರಿಸರ',
  },
  metricGreen: {
    en: 'Parks and trees',
    hi: 'पार्क और पेड़',
    kn: 'ಉದ್ಯಾನ ಮತ್ತು ಮರಗಳು',
  },
  metricHighways: {
    en: 'Busy main roads',
    hi: 'व्यस्त मुख्य सड़कें',
    kn: 'ದಟ್ಟಣೆ ಮುಖ್ಯ ರಸ್ತೆಗಳು',
  },
  metricQuiet: {
    en: 'Footways and quiet streets',
    hi: 'फ़ुटपाथ और शांत गलियाँ',
    kn: 'ಪಾದಚಾರಿ ಮತ್ತು ಶಾಂತ ಬೀದಿಗಳು',
  },
  metricClimb: { en: 'Climb', hi: 'चढ़ाई', kn: 'ಏರಿಕೆ' },
  metricDust: { en: 'Unpaved stretch', hi: 'कच्चा हिस्सा', kn: 'ಕಚ್ಚಾ ಭಾಗ' },
  metricContext: { en: 'Corridor air', hi: 'गलियारे की हवा', kn: 'ಮಾರ್ಗದ ಗಾಳಿ' },
  noteWithCorridor: {
    en: 'Estimated from air data plus OpenStreetMap parks, roads, and elevation, not street-level sensors.',
    hi: 'हवा के डेटा और OpenStreetMap पार्क, सड़क व ढलान से अनुमान, गली-स्तर के सेंसर नहीं।',
    kn: 'ಗಾಳಿ ಡೇಟಾ ಮತ್ತು OpenStreetMap ಉದ್ಯಾನ, ರಸ್ತೆ ಹಾಗೂ ಎತ್ತರದಿಂದ ಅಂದಾಜು, ಬೀದಿ ಮಟ್ಟದ ಸೆನ್ಸರ್ ಅಲ್ಲ.',
  },
};
