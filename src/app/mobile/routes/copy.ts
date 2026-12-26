/** Text for the route list that is not in i18n/strings.ts. Every key has English and Hindi. */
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
  | 'factsMore'
  | 'factsLess'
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
  | 'noteModelled'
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
  | 'noteWithCorridor'
  | 'setupTitle'
  | 'setupStartTitle'
  | 'setupLocate'
  | 'setupLocating'
  | 'comparing'
  | 'startAria'
  | 'fieldTo'
  | 'whereFrom'
  | 'approximateStart'
  | 'outside';

export const ROUTE_COPY: CopyTable<RouteKey> = {
  bandGood: { en: 'Good air', hi: 'हवा अच्छी' },
  bandModerate: { en: 'Moderate air', hi: 'हवा मध्यम' },
  bandPoor: { en: 'Poor air', hi: 'हवा खराब' },
  bandVeryPoor: {
    en: 'Very poor air',
    hi: 'हवा बहुत खराब',
  },
  shortGood: { en: 'Good', hi: 'अच्छी' },
  shortModerate: { en: 'Moderate', hi: 'मध्यम' },
  shortPoor: { en: 'Poor', hi: 'खराब' },
  shortVeryPoor: { en: 'Very poor', hi: 'बहुत खराब' },
  noAir: { en: 'No air data', hi: 'हवा का डेटा नहीं' },
  titleCleanest: {
    en: 'Cleanest',
    hi: 'सबसे साफ़',
  },
  titleFastest: { en: 'Fastest', hi: 'सबसे तेज़' },
  titleBoth: {
    en: 'Cleanest and fastest',
    hi: 'सबसे साफ़ और सबसे तेज़',
  },
  factsMore: { en: 'Details', hi: 'विवरण' },
  factsLess: { en: 'Less', hi: 'कम' },
  titleBalanced: { en: 'Balanced', hi: 'संतुलित' },
  arrive: { en: 'Arrive {time}', hi: 'पहुँचेंगे {time}' },
  along: { en: 'Along the way', hi: 'रास्ते भर' },
  alongHide: { en: 'Hide', hi: 'छिपाएँ' },
  worst: { en: 'Worst stretch', hi: 'सबसे खराब हिस्सा' },
  cleanest: {
    en: 'Cleanest stretch',
    hi: 'सबसे साफ़ हिस्सा',
  },
  cueFirst: {
    en: 'Start to {unit} {b}',
    hi: 'शुरू से {unit} {b} तक',
  },
  cueLast: {
    en: 'From {unit} {a} to the end',
    hi: '{unit} {a} से अंत तक',
  },
  cueMid: {
    en: 'From {unit} {a} to {b}',
    hi: '{unit} {a} से {b} तक',
  },
  sBest: {
    en: 'Cleanest and fastest of these routes.',
    hi: 'इन रास्तों में सबसे साफ़ और सबसे तेज़।',
  },
  sAllSame: {
    en: 'Air and time are about the same on every route.',
    hi: 'हर रास्ते पर हवा और समय लगभग एक जैसे हैं।',
  },
  sSameAir: {
    en: 'Air is about the same on every route.',
    hi: 'हर रास्ते पर हवा लगभग एक जैसी है।',
  },
  sBut: { en: '{a}, but {b}.', hi: '{a}, लेकिन {b}।' },
  sWith: { en: '{a}, with {b}.', hi: '{a}, और {b}।' },
  sOnly: { en: '{a}.', hi: '{a}।' },
  slower: {
    en: '{n} min slower than the fastest',
    hi: 'सबसे तेज़ से {n} मिनट ज़्यादा',
  },
  saves: { en: 'Saves {n} min', hi: '{n} मिनट की बचत' },
  less: {
    en: '{p}% less PM2.5 exposure',
    hi: 'PM2.5 {p}% कम',
  },
  more: {
    en: '{p}% more PM2.5 exposure',
    hi: 'PM2.5 {p}% ज़्यादा',
  },
  moreVsClean: {
    en: '{p}% more PM2.5 exposure than the cleanest',
    hi: 'सबसे साफ़ से PM2.5 {p}% ज़्यादा',
  },
  similar: {
    en: 'similar PM2.5 exposure',
    hi: 'PM2.5 लगभग बराबर',
  },
  noteModelled: {
    en: 'Modelled air for the area, not street-level readings.',
    hi: 'इलाके का मॉडल अनुमान, गली-स्तर की माप नहीं।',
  },
  stripTitle: { en: 'Choose a route', hi: 'रास्ता चुनें' },
  routeN: { en: 'Route {n}', hi: 'रास्ता {n}' },
  routeOnly: { en: 'Route', hi: 'रास्ता' },
  sSimilar: {
    en: 'Similar PM2.5 exposure to the fastest route.',
    hi: 'सबसे तेज़ रास्ते जैसा ही PM2.5।',
  },
  slowerShort: {
    en: '{n} min slower than the fastest',
    hi: 'सबसे तेज़ से {n} मिनट ज़्यादा',
  },
  wholeRoute: {
    en: 'Show whole route',
    hi: 'पूरा रास्ता दिखाएँ',
  },
  stretchFocus: {
    en: '{cue}: {band}, PM2.5 {v}.',
    hi: '{cue}: {band}, PM2.5 {v}।',
  },
  sheetLabel: { en: 'Route details', hi: 'रास्ते का विवरण' },
  recenter: {
    en: 'Show the whole trip',
    hi: 'पूरी यात्रा दिखाएँ',
  },
  hlTrees: { en: 'Tree-lined', hi: 'पेड़ों से भरा' },
  hlParks: { en: 'Near parks', hi: 'पार्कों के पास' },
  hlWaterfront: { en: 'By water', hi: 'झील के पास' },
  hlAvoidsHighways: {
    en: 'Avoids main roads',
    hi: 'मुख्य सड़कों से दूर',
  },
  hlQuietPaths: { en: 'Quiet paths', hi: 'शांत रास्ते' },
  hlBusyRoads: {
    en: 'Mostly busy roads',
    hi: 'अधिकतर व्यस्त सड़कें',
  },
  hlUnpavedDust: {
    en: 'Dusty unpaved stretch',
    hi: 'कच्चा धूल भरा हिस्सा',
  },
  hlSteepClimb: { en: 'Steep climb', hi: 'खड़ी चढ़ाई' },
  hlFlat: { en: 'Flat route', hi: 'समतल रास्ता' },
  hlHighUvShade: {
    en: 'Shaded for high UV',
    hi: 'तेज़ धूप में छाया',
  },
  corridorTitle: {
    en: 'Along the corridor',
    hi: 'रास्ते का वातावरण',
  },
  metricGreen: {
    en: 'Parks and trees',
    hi: 'पार्क और पेड़',
  },
  metricHighways: {
    en: 'Busy main roads',
    hi: 'व्यस्त मुख्य सड़कें',
  },
  metricQuiet: {
    en: 'Footways and quiet streets',
    hi: 'फ़ुटपाथ और शांत गलियाँ',
  },
  metricClimb: { en: 'Climb', hi: 'चढ़ाई' },
  metricDust: { en: 'Unpaved stretch', hi: 'कच्चा हिस्सा' },
  metricContext: { en: 'Corridor air', hi: 'गलियारे की हवा' },
  noteWithCorridor: {
    en: 'Estimated from air data plus OpenStreetMap parks, roads, and elevation, not street-level sensors.',
    hi: 'हवा के डेटा और OpenStreetMap पार्क, सड़क व ढलान से अनुमान, गली-स्तर के सेंसर नहीं।',
  },
  setupTitle: { en: 'Where to?', hi: 'कहाँ जाना है?' },
  setupStartTitle: { en: 'Where from?', hi: 'कहाँ से?' },
  setupLocate: { en: 'Use my location', hi: 'मेरी लोकेशन इस्तेमाल करें' },
  setupLocating: { en: 'Finding you', hi: 'आपको ढूँढ रहे हैं' },
  fieldTo: { en: 'Choose a destination', hi: 'गंतव्य चुनें' },
  whereFrom: { en: 'Choose a start', hi: 'शुरुआत चुनें' },
  approximateStart: {
    en: 'Your location is approximate, so check the start before you go.',
    hi: 'आपकी लोकेशन अनुमानित है, निकलने से पहले शुरुआत जाँच लें।',
  },
  outside: {
    en: 'Routes cover places in India for now. Choose a point inside India.',
    hi: 'रास्ते अभी सिर्फ़ भारत में मिलते हैं। भारत के अंदर की जगह चुनें।',
  },
  comparing: {
    en: 'Comparing the air on each road',
    hi: 'हर रास्ते की हवा की तुलना हो रही है',
  },
  startAria: { en: 'Start:', hi: 'शुरुआत:' },
};
