import type { Lang } from '../../../i18n/useI18n';
import { resolvePackEntry } from '../../../i18n/packs';
import type { Vars } from '../../../i18n/translate';

export type Trilingual = {
  en: string;
  hi: string;
  [code: string]: string | undefined;
};
export type VariantList = readonly Trilingual[];

export const WHEN_NOW: VariantList = [
  { en: 'right now', hi: 'अभी' },
  { en: 'at the moment', hi: 'इस समय' },
];

export const WHEN_PART = {
  dawn: [
    { en: 'this morning', hi: 'आज सुबह' },
    { en: 'right now', hi: 'अभी' },
  ],
  morning: [
    { en: 'this morning', hi: 'आज सुबह' },
    { en: 'right now', hi: 'अभी' },
  ],
  afternoon: [
    { en: 'this afternoon', hi: 'दोपहर में' },
    { en: 'right now', hi: 'अभी' },
  ],
  evening: [
    { en: 'this evening', hi: 'शाम को' },
    { en: 'right now', hi: 'अभी' },
  ],
  night: [
    { en: 'tonight', hi: 'रात में' },
    { en: 'right now', hi: 'अभी' },
  ],
  lateNight: [
    { en: 'overnight', hi: 'देर रात' },
    { en: 'right now', hi: 'अभी' },
  ],
} as const satisfies Record<string, VariantList>;

export const WHEN_STATIC = {
  atTime: { en: 'at {time}', hi: '{time} पर' },
  tomorrowAt: { en: '{time} tomorrow', hi: 'कल {time}' },
} as const satisfies Record<string, Trilingual>;

/**
 * Short, human lead lines (1–2 lines at 24px). Plain everyday words, warm tone,
 * zero jargon, and no English possessives on {place} so any city or label reads naturally.
 */
export const LEAD_TEMPLATES = {
  crisp: [
    {
      en: 'Crisp, clear air in {place} {when}.',
      hi: '{place} में {when} हवा बिल्कुल साफ़ है।',
    },
    {
      en: 'Fresh as it gets in {place} {when}.',
      hi: '{place} में {when} बेहद ताज़ी हवा है।',
    },
    {
      en: 'Wide-open, fresh air in {place} {when}.',
      hi: '{place} में {when} खुली और साफ़ हवा है।',
    },
    {
      en: 'Clear skies and crisp air in {place} {when}.',
      hi: '{place} में {when} साफ़ और ताज़ी हवा चल रही है।',
    },
  ],
  clean: [
    {
      en: 'Clean, easy air in {place} {when}.',
      hi: '{place} में {when} हवा साफ़ और हल्की है।',
    },
    {
      en: 'Fresh air across {place} {when}.',
      hi: '{place} में {when} ताज़ी हवा है।',
    },
    {
      en: 'Easy breathing in {place} {when}.',
      hi: '{place} में {when} सांस लेने में बढ़िया हवा है।',
    },
    {
      en: 'Clear and light in {place} {when}.',
      hi: '{place} में {when} हवा साफ़ है।',
    },
  ],
  light: [
    {
      en: 'Fair, easy air in {place} {when}.',
      hi: '{place} में {when} हवा ठीक-ठाक है।',
    },
    {
      en: 'Mostly clear air in {place} {when}.',
      hi: '{place} में {when} हवा काफ़ी हद तक साफ़ है।',
    },
    {
      en: 'Comfortable air across {place} {when}.',
      hi: '{place} में {when} हवा आरामदायक है।',
    },
    {
      en: 'Light, steady air in {place} {when}.',
      hi: '{place} में {when} हल्की और सामान्य हवा है।',
    },
  ],
  borderline: [
    {
      en: 'A touch of haze in {place} {when}.',
      hi: '{place} में {when} हल्की धुंध है।',
    },
    {
      en: 'Slightly hazy across {place} {when}.',
      hi: '{place} में {when} हवा थोड़ी धुंधली है।',
    },
    {
      en: 'Mild haze sitting over {place} {when}.',
      hi: '{place} के ऊपर {when} हल्की धुंध छाई है।',
    },
    {
      en: 'Fair air, turning a bit thick in {place} {when}.',
      hi: '{place} में {when} हवा थोड़ी भारी लग रही है।',
    },
  ],
  elevated: [
    {
      en: 'Air in {place} feels a bit heavy {when}.',
      hi: '{place} में {when} हवा थोड़ी भारी लग रही है।',
    },
    {
      en: 'Noticeable haze across {place} {when}.',
      hi: '{place} में {when} साफ़ धुंध दिख रही है।',
    },
    {
      en: 'Hazy enough to feel in {place} {when}.',
      hi: '{place} में {when} हवा का भारीपन महसूस हो रहा है।',
    },
    {
      en: 'A heavy stretch of air in {place} {when}.',
      hi: '{place} में {when} हवा कुछ भारी चल रही है।',
    },
  ],
  heavy: [
    {
      en: 'Heavy, unhealthy air in {place} {when}.',
      hi: '{place} में {when} हवा भारी और अस्वस्थ है।',
    },
    {
      en: 'Thick haze hanging over {place} {when}.',
      hi: '{place} के ऊपर {when} घनी धुंध छाई है।',
    },
    {
      en: 'Rough air across {place} {when}.',
      hi: '{place} में {when} हवा काफ़ी भारी है।',
    },
    {
      en: 'Unhealthy air settling in {place} {when}.',
      hi: '{place} में {when} हवा अस्वस्थ स्तर पर है।',
    },
  ],
  severe: [
    {
      en: 'Very heavy air across {place} {when}.',
      hi: '{place} में {when} हवा बहुत भारी है।',
    },
    {
      en: 'Dense smog hanging over {place} {when}.',
      hi: '{place} के ऊपर {when} घना धुआँ छाया है।',
    },
    {
      en: 'Hard-to-breathe air in {place} {when}.',
      hi: '{place} में {when} सांस लेने में हवा बेहद भारी है।',
    },
  ],
  extreme: [
    {
      en: 'Hazardous air across {place} {when}.',
      hi: '{place} में {when} हवा खतरनाक है।',
    },
    {
      en: 'Severe pollution blanketing {place} {when}.',
      hi: '{place} में {when} गंभीर प्रदूषण छाया हुआ है।',
    },
    {
      en: 'Dangerously thick air in {place} {when}.',
      hi: '{place} में {when} हवा खतरनाक स्तर पर है।',
    },
  ],
  pm25Mod: [
    {
      en: 'Light fine haze in {place} {when}.',
      hi: '{place} में {when} बारीक कणों से हल्की धुंध है।',
    },
    {
      en: 'Fine particles dull the air in {place} {when}.',
      hi: '{place} में {when} बारीक कण हवा को थोड़ा भारी बना रहे हैं।',
    },
    {
      en: 'Mild PM2.5 haze over {place} {when}.',
      hi: '{place} में {when} PM2.5 की हल्की परत है।',
    },
  ],
  pm25High: [
    {
      en: 'Fine haze makes {place} feel heavy {when}.',
      hi: '{place} में {when} बारीक कणों से हवा भारी लग रही है।',
    },
    {
      en: 'Thick PM2.5 haze over {place} {when}.',
      hi: '{place} में {when} PM2.5 की घनी धुंध छाई है।',
    },
    {
      en: 'Fine particles weigh on {place} {when}.',
      hi: '{place} में {when} बारीक कण हवा को भारी बना रहे हैं।',
    },
  ],
  pm25Severe: [
    {
      en: 'Dense fine-particle haze in {place} {when}.',
      hi: '{place} में {when} बारीक कणों की घनी धुंध है।',
    },
    {
      en: 'Heavy PM2.5 smog across {place} {when}.',
      hi: '{place} में {when} PM2.5 का स्तर बेहद ऊँचा है।',
    },
    {
      en: 'Thick particle haze over {place} {when}.',
      hi: '{place} में {when} बारीक कणों से हवा बेहद भारी है।',
    },
  ],
  pm10Mod: [
    {
      en: 'A bit of dust in {place} {when}.',
      hi: '{place} में {when} हवा में हल्की धूल है।',
    },
    {
      en: 'Lightly dusty across {place} {when}.',
      hi: '{place} में {when} हवा थोड़ी धूल भरी है।',
    },
    {
      en: 'Dust softens the air in {place} {when}.',
      hi: '{place} में {when} धूल से हवा थोड़ी भारी हुई है।',
    },
  ],
  pm10High: [
    {
      en: 'Dusty, heavy air across {place} {when}.',
      hi: '{place} में {when} धूल भरी भारी हवा है।',
    },
    {
      en: 'Thick dust hanging over {place} {when}.',
      hi: '{place} में {when} हवा में धूल काफ़ी ज़्यादा है।',
    },
    {
      en: 'Dust makes {place} feel heavy {when}.',
      hi: '{place} में {when} धूल के कारण हवा भारी है।',
    },
  ],
  pm10Severe: [
    {
      en: 'Heavy dust clouding {place} {when}.',
      hi: '{place} में {when} हवा में घनी धूल छाई है।',
    },
    {
      en: 'Dense dust sweeping over {place} {when}.',
      hi: '{place} में {when} धूल का स्तर बेहद ऊँचा है।',
    },
    {
      en: 'Severe airborne dust in {place} {when}.',
      hi: '{place} में {when} भारी धूल फैली हुई है।',
    },
  ],
  o3Mod: [
    {
      en: 'Ozone is creeping up in {place} {when}.',
      hi: '{place} में {when} हवा में ओज़ोन बढ़ रही है।',
    },
    {
      en: 'A slight ozone bite in {place} {when}.',
      hi: '{place} में {when} ओज़ोन से हवा थोड़ी तीखी है।',
    },
    {
      en: 'Mild ozone buildup in {place} {when}.',
      hi: '{place} में {when} ओज़ोन का स्तर कुछ बढ़ा है।',
    },
  ],
  o3High: [
    {
      en: 'High ozone makes {place} feel harsh {when}.',
      hi: '{place} में {when} ज़्यादा ओज़ोन से हवा तीखी है।',
    },
    {
      en: 'Strong ozone buildup in {place} {when}.',
      hi: '{place} में {when} ओज़ोन का स्तर काफ़ी ऊँचा है।',
    },
    {
      en: 'Heavy ground ozone across {place} {when}.',
      hi: '{place} में {when} ज़मीनी ओज़ोन बहुत बढ़ी हुई है।',
    },
  ],
  no2Mod: [
    {
      en: 'Traffic haze creeping up in {place} {when}.',
      hi: '{place} में {when} ट्रैफ़िक का धुआँ बढ़ रहा है।',
    },
    {
      en: 'A trace of street exhaust in {place} {when}.',
      hi: '{place} में {when} वाहनों की गैस से हवा थोड़ी भारी है।',
    },
    {
      en: 'Busy-road fumes nudging {place} {when}.',
      hi: '{place} के आसपास {when} हवा में NO₂ बढ़ा है।',
    },
  ],
  no2High: [
    {
      en: 'Heavy traffic fumes over {place} {when}.',
      hi: '{place} में {when} वाहनों के धुएँ से हवा भारी है।',
    },
    {
      en: 'Street exhaust weighs on {place} {when}.',
      hi: '{place} में {when} ट्रैफ़िक का प्रदूषण ज़्यादा है।',
    },
    {
      en: 'High NO₂ making {place} heavy {when}.',
      hi: '{place} में {when} NO₂ बढ़ने से हवा भारी हुई है।',
    },
  ],
  clearingGood: [
    {
      en: 'Air in {place} has cleared nicely {when}.',
      hi: '{place} में {when} हवा अच्छी तरह साफ़ हो गई है।',
    },
    {
      en: 'Fresh air is back in {place} {when}.',
      hi: '{place} में {when} फिर से ताज़ी हवा लौट आई है।',
    },
    {
      en: 'Clean, clearing air in {place} {when}.',
      hi: '{place} में {when} हवा साफ़ और हल्की हो गई है।',
    },
  ],
  clearingMod: [
    {
      en: 'Air in {place} is lightening up {when}.',
      hi: '{place} में {when} हवा हल्की हो रही है।',
    },
    {
      en: 'Haze is thinning out in {place} {when}.',
      hi: '{place} में {when} धुंध धीरे-धीरे कम हो रही है।',
    },
    {
      en: 'Things are clearing up in {place} {when}.',
      hi: '{place} में {when} हवा पहले से बेहतर हो रही है।',
    },
  ],
  fresherClean: [
    {
      en: 'Unusually crisp air in {place} {when}.',
      hi: '{place} में {when} आम दिनों से ज़्यादा साफ़ हवा है।',
    },
    {
      en: 'A noticeably fresh stretch in {place} {when}.',
      hi: '{place} में {when} हवा काफ़ी ताज़ी लग रही है।',
    },
    {
      en: 'Cleaner air than usual in {place} {when}.',
      hi: '{place} में {when} रोज़ की तुलना में हवा साफ़ है।',
    },
  ],
  fresherMod: [
    {
      en: 'Lighter air than usual in {place} {when}.',
      hi: '{place} में {when} आम दिनों से हल्की हवा है।',
    },
    {
      en: 'A gentler stretch of air in {place} {when}.',
      hi: '{place} में {when} हवा पिछले दिनों से बेहतर है।',
    },
    {
      en: 'Fair and fresher than usual in {place} {when}.',
      hi: '{place} में {when} हवा सामान्य से ज़्यादा ताज़ी है।',
    },
  ],
  pastClean: [
    {
      en: 'Air in {place} was crisp {when}.',
      hi: '{place} में {when} हवा बिल्कुल साफ़ थी।',
    },
    {
      en: 'Clean, fresh air in {place} {when}.',
      hi: '{place} में {when} ताज़ी और साफ़ हवा थी।',
    },
    {
      en: 'Easy, clear air in {place} {when}.',
      hi: '{place} में {when} हवा हल्की और साफ़ थी।',
    },
  ],
  pastMod: [
    {
      en: 'Fair air in {place} {when}.',
      hi: '{place} में {when} हवा ठीक-ठाक थी।',
    },
    {
      en: 'Air in {place} felt light {when}.',
      hi: '{place} में {when} हवा हल्की थी।',
    },
    {
      en: 'Mild, moderate air in {place} {when}.',
      hi: '{place} में {when} हवा मध्यम थी।',
    },
  ],
  pastElevated: [
    {
      en: 'Air in {place} felt a bit heavy {when}.',
      hi: '{place} में {when} हवा थोड़ी भारी थी।',
    },
    {
      en: 'Light haze sat over {place} {when}.',
      hi: '{place} में {when} हल्की धुंध थी।',
    },
    {
      en: 'Hazy air lingered in {place} {when}.',
      hi: '{place} में {when} हवा कुछ धुंधली थी।',
    },
  ],
  pastHeavy: [
    {
      en: 'Heavy air sat over {place} {when}.',
      hi: '{place} में {when} हवा भारी थी।',
    },
    {
      en: 'Unhealthy air lingered in {place} {when}.',
      hi: '{place} में {when} हवा अस्वस्थ थी।',
    },
    {
      en: 'Thick haze hung over {place} {when}.',
      hi: '{place} में {when} घनी धुंध थी।',
    },
  ],
  pastSevere: [
    {
      en: 'Very heavy air sat over {place} {when}.',
      hi: '{place} में {when} हवा बहुत भारी थी।',
    },
    {
      en: 'Dense smog hung over {place} {when}.',
      hi: '{place} में {when} घना प्रदूषण था।',
    },
  ],
  pastExtreme: [
    {
      en: 'Hazardous air covered {place} {when}.',
      hi: '{place} में {when} हवा खतरनाक थी।',
    },
    {
      en: 'Severe pollution sat over {place} {when}.',
      hi: '{place} में {when} गंभीर प्रदूषण था।',
    },
  ],
} as const satisfies Record<string, VariantList>;

export type LeadBucket = keyof typeof LEAD_TEMPLATES;

export const FOLLOW_TEMPLATES = {
  betterClear: [
    {
      en: 'Cleaner from {time}.',
      hi: '{time} से हवा और साफ़ होगी।',
    },
    {
      en: 'Clearing up from {time}.',
      hi: '{time} से हवा खुलने लगेगी।',
    },
    {
      en: 'Fresher air moves in from {time}.',
      hi: '{time} से ताज़ी हवा आने लगेगी।',
    },
    {
      en: 'Should clear nicely from {time}.',
      hi: '{time} के बाद हवा साफ़ रहने की उम्मीद है।',
    },
  ],
  betterEase: [
    {
      en: 'Easing up a bit from {time}.',
      hi: '{time} से हवा थोड़ी हल्की होगी।',
    },
    {
      en: 'A little lighter from {time}.',
      hi: '{time} से दबाव कुछ कम होगा।',
    },
    {
      en: 'Slightly less heavy from {time}.',
      hi: '{time} से हवा कुछ कम भारी होगी।',
    },
  ],
  worseMild: [
    {
      en: 'A bit less crisp from {time}.',
      hi: '{time} से हवा थोड़ी कम साफ़ रहेगी।',
    },
    {
      en: 'Slightly heavier from {time}.',
      hi: '{time} से हवा थोड़ी भारी होगी।',
    },
    {
      en: 'Settling to fair from {time}.',
      hi: '{time} से हवा सामान्य स्तर पर आ जाएगी।',
    },
  ],
  worseHeavy: [
    {
      en: 'Heavier from {time}.',
      hi: '{time} से हवा और भारी होगी।',
    },
    {
      en: 'Turning thicker around {time}.',
      hi: '{time} के आसपास हवा घनी होने लगेगी।',
    },
    {
      en: 'Expect heavier air from {time}.',
      hi: '{time} से हवा भारी होने की उम्मीद है।',
    },
    {
      en: 'Haze builds from {time}.',
      hi: '{time} से धुंध बढ़ने लगेगी।',
    },
  ],
  intraBetter: [
    {
      en: 'Slowly easing after {time}.',
      hi: '{time} के बाद हवा धीरे-धीरे हल्की होगी।',
    },
    {
      en: 'Getting lighter from {time}.',
      hi: '{time} से हवा में सुधार दिखेगा।',
    },
    {
      en: 'Starting to lift around {time}.',
      hi: '{time} के आसपास धुंध हल्की पड़ेगी।',
    },
  ],
  intraWorse: [
    {
      en: 'Slowly building from {time}.',
      hi: '{time} से हवा धीरे-धीरे भारी होगी।',
    },
    {
      en: 'Edging heavier after {time}.',
      hi: '{time} के बाद हवा थोड़ी और भारी होगी।',
    },
    {
      en: 'Haze thickens a bit from {time}.',
      hi: '{time} से धुंध धीरे-धीरे बढ़ेगी।',
    },
  ],
  baselineCleaner: [
    {
      en: 'Fresher than recent days at this hour.',
      hi: 'इस समय पिछले दिनों से हवा ज़्यादा ताज़ी है।',
    },
    {
      en: 'Cleaner than usual for this hour.',
      hi: 'इस घंटे के लिए हवा रोज़ से ज़्यादा साफ़ है।',
    },
    {
      en: 'A lighter day than usual here.',
      hi: 'पिछले दिनों के मुकाबले आज हवा हल्की है।',
    },
  ],
  baselineHeavier: [
    {
      en: 'Heavier than recent days at this hour.',
      hi: 'इस समय पिछले दिनों से हवा ज़्यादा भारी है।',
    },
    {
      en: 'Thicker than usual for this time of day.',
      hi: 'दिन के इस समय के लिए हवा आम तौर से भारी है।',
    },
    {
      en: 'More haze than recent days here.',
      hi: 'पिछले दिनों से आज धुंध ज़्यादा है।',
    },
  ],
  momentumClearing: [
    {
      en: 'Clearing nicely since earlier.',
      hi: 'पहले से हवा लगातार साफ़ हो रही है।',
    },
    {
      en: 'Lighter than a few hours ago.',
      hi: 'कुछ घंटे पहले से हवा हल्की हुई है।',
    },
    {
      en: 'Steadily improving from earlier.',
      hi: 'पहले के मुकाबले हवा में अच्छा सुधार है।',
    },
  ],
  momentumBuilding: [
    {
      en: 'Building up since earlier.',
      hi: 'पहले की तुलना में हवा भारी हो रही है।',
    },
    {
      en: 'Thicker than a few hours ago.',
      hi: 'कुछ घंटे पहले से हवा ज़्यादा घनी हुई है।',
    },
    {
      en: 'Creeping up over the last few hours.',
      hi: 'पिछले कुछ घंटों में स्तर लगातार बढ़ा है।',
    },
  ],
  stabilityVolatile: [
    {
      en: 'Expect ups and downs over the next few hours.',
      hi: 'अगले कुछ घंटों में उतार-चढ़ाव रह सकता है।',
    },
    {
      en: 'Conditions will shift over the coming hours.',
      hi: 'आने वाले घंटों में हवा का हाल बदलेगा।',
    },
    {
      en: 'Air will swing a bit through the next hours.',
      hi: 'अगले घंटों में हवा के स्तर में बदलाव संभव है।',
    },
  ],
  calmGoodDay: [
    {
      en: 'Holding clear for the next few hours.',
      hi: 'अगले कुछ घंटों तक हवा साफ़ बनी रहेगी।',
    },
    {
      en: 'A great stretch to be outside.',
      hi: 'बाहर समय बिताने का बढ़िया समय है।',
    },
    {
      en: 'Steady and clear for outdoor plans.',
      hi: 'बाहर की योजनाओं के लिए स्थिर और साफ़ हवा है।',
    },
    {
      en: 'Staying crisp over the coming hours.',
      hi: 'आने वाले घंटों में हवा ताज़ी बनी रहेगी।',
    },
  ],
  calmGoodNight: [
    {
      en: 'Holding clear through the night.',
      hi: 'रात भर हवा साफ़ रहने की उम्मीद है।',
    },
    {
      en: 'Good air to let in a night breeze.',
      hi: 'रात की ताज़ी हवा अंदर आने देने के लिए बढ़िया समय है।',
    },
    {
      en: 'Staying crisp over the coming hours.',
      hi: 'आने वाले घंटों में हवा ताज़ी बनी रहेगी।',
    },
  ],
  calmFairLight: [
    {
      en: 'Holding steady and comfortable.',
      hi: 'हवा स्थिर और आरामदायक बनी रहेगी।',
    },
    {
      en: 'Easy enough for everyday plans.',
      hi: 'रोज़मर्रा के कामों के लिए ठीक है।',
    },
    {
      en: 'Steady conditions for the next few hours.',
      hi: 'अगले कुछ घंटों तक हालात स्थिर रहेंगे।',
    },
  ],
  calmFairBorder: [
    {
      en: 'Fine for most, though sensitive lungs may notice.',
      hi: 'ज़्यादातर के लिए ठीक, संवेदनशील लोगों को असर लग सकता है।',
    },
    {
      en: 'Holding steady with a light haze.',
      hi: 'हवा स्थिर है, बस हल्की धुंध बनी रहेगी।',
    },
    {
      en: 'Okay for most, though slightly hazy ahead.',
      hi: 'ज़्यादातर लोगों के लिए ठीक, आगे भी थोड़ी धुंध रहेगी।',
    },
  ],
  calmElevated: [
    {
      en: 'Holding steady for the next few hours.',
      hi: 'अगले कुछ घंटों तक हवा ऐसी ही भारी रहेगी।',
    },
    {
      en: 'Little change expected for now.',
      hi: 'फ़िलहाल ज़्यादा बदलाव की उम्मीद नहीं है।',
    },
    {
      en: 'Staying heavy for now.',
      hi: 'अभी हवा भारी बनी रहेगी।',
    },
  ],
  steadyGoodDay: [
    {
      en: 'A good time to be outside.',
      hi: 'बाहर निकलने का अच्छा समय है।',
    },
    {
      en: 'Great air for a walk or run.',
      hi: 'टहलने या दौड़ने के लिए बढ़िया हवा है।',
    },
    {
      en: 'Open the windows and enjoy it.',
      hi: 'खिड़कियाँ खोलकर ताज़ी हवा का आनंद लें।',
    },
  ],
  steadyGoodNight: [
    {
      en: 'Good air to let in some night air.',
      hi: 'रात की ताज़ी हवा अंदर आने देने का अच्छा समय है।',
    },
    {
      en: 'Clear and easy tonight.',
      hi: 'आज रात हवा साफ़ और हल्की है।',
    },
    {
      en: 'Fresh enough to crack a window.',
      hi: 'खिड़की थोड़ी खोलने लायक ताज़ी हवा है।',
    },
  ],
  steadyFairLight: [
    {
      en: 'Fine for most people.',
      hi: 'ज़्यादातर लोगों के लिए ठीक है।',
    },
    {
      en: 'Comfortable for everyday plans.',
      hi: 'रोज़मर्रा के बाहरी कामों के लिए आरामदायक है।',
    },
    {
      en: 'Easygoing enough for most plans.',
      hi: 'ज़्यादातर बाहरी कामों के लिए अनुकूल है।',
    },
  ],
  steadyFairBorder: [
    {
      en: 'Fine for most, though sensitive groups may feel it.',
      hi: 'ज़्यादातर के लिए ठीक, संवेदनशील लोगों को असर लग सकता है।',
    },
    {
      en: 'Okay for most, with a touch of haze.',
      hi: 'सामान्य कामकाज के लिए ठीक, पर हल्की धुंध है।',
    },
    {
      en: 'Easy does it if you are sensitive to haze.',
      hi: 'अगर आप धुंध से संवेदनशील हैं तो आराम से रहें।',
    },
  ],
  pastSameAsNow: [
    {
      en: 'About the same as right now.',
      hi: 'अभी के लगभग बराबर थी।',
    },
    {
      en: 'Close to what it reads right now.',
      hi: 'अभी के स्तर के काफ़ी करीब थी।',
    },
  ],
  pastBetterThanNow: [
    {
      en: 'Lighter than right now, before air turned heavier.',
      hi: 'अभी से हल्की थी, बाद में हवा भारी हो गई।',
    },
    {
      en: 'A little lighter than right now.',
      hi: 'अभी की तुलना में थोड़ी हल्की थी।',
    },
  ],
  pastWorseThanNow: [
    {
      en: 'Heavier than right now, before easing up.',
      hi: 'अभी से भारी थी, बाद में थोड़ी हल्की हुई।',
    },
    {
      en: 'Thicker than right now, before air settled.',
      hi: 'अभी से घनी थी, बाद में स्तर कुछ नीचे आया।',
    },
  ],
  pastWorseCleared: [
    {
      en: 'Heavier than right now, before air cleared up.',
      hi: 'अभी से भारी थी, बाद में हवा साफ़ हो गई।',
    },
    {
      en: 'Thicker than right now, before things cleared.',
      hi: 'अभी से ज़्यादा धुंध थी, बाद में खुल गई।',
    },
  ],
  pastDriverPm25: [
    {
      en: 'PM2.5 drove most of the haze.',
      hi: 'ज़्यादातर धुंध PM2.5 की वजह से थी।',
    },
    {
      en: 'Fine particles made up most of the haze.',
      hi: 'बारीक कणों से ज़्यादा धुंध बनी थी।',
    },
  ],
  pastDriverPm10: [
    {
      en: 'Dust drove most of the reading.',
      hi: 'धूल से स्तर सबसे ज़्यादा बढ़ा था।',
    },
    {
      en: 'Coarse dust kept the air heavy.',
      hi: 'मोटी धूल ने हवा को भारी रखा था।',
    },
  ],
  pastDriverO3: [
    {
      en: 'Ozone was the main driver.',
      hi: 'मुख्य कारण ओज़ोन थी।',
    },
    {
      en: 'Ground ozone pushed levels up.',
      hi: 'ज़मीनी ओज़ोन ने स्तर बढ़ाया था।',
    },
  ],
  pastDriverNo2: [
    {
      en: 'Traffic exhaust drove most of the haze.',
      hi: 'ट्रैफ़िक के धुएँ से ज़्यादा धुंध थी।',
    },
    {
      en: 'Street emissions weighed on the air.',
      hi: 'सड़कों के धुएँ ने हवा भारी की थी।',
    },
  ],
  pastMomentumClearing: [
    {
      en: 'Conditions had been easing since earlier.',
      hi: 'उससे पहले से हवा हल्की हो रही थी।',
    },
    {
      en: 'Air had started lightening up.',
      hi: 'हवा थोड़ी हल्की होने लगी थी।',
    },
  ],
  pastMomentumBuilding: [
    {
      en: 'Levels had been climbing since earlier.',
      hi: 'उससे पहले से स्तर बढ़ रहा था।',
    },
    {
      en: 'Haze had been building from earlier.',
      hi: 'पहले से धुंध धीरे-धीरे बढ़ रही थी।',
    },
  ],
  pastSteadyHold: [
    {
      en: 'Conditions stayed fairly steady around then.',
      hi: 'उस समय हालात लगभग स्थिर रहे थे।',
    },
    {
      en: 'Little change across those earlier hours.',
      hi: 'पिछले कुछ घंटों में ख़ास बदलाव नहीं था।',
    },
  ],
} as const satisfies Record<string, VariantList>;

export type FollowBucket = keyof typeof FOLLOW_TEMPLATES;

/** Concise, plain-spoken guidance for Sensitive (101+) and above. */
export const ADVICE_TEMPLATES = {
  sensitivePm25: [
    {
      en: 'Keep windows shut and take long outdoor workouts easier if sensitive.',
      hi: 'खिड़कियाँ बंद रखें और संवेदनशील हों तो बाहर लंबी कसरत हल्की रखें।',
    },
    {
      en: 'Fine haze reaches deep. Pace yourself outdoors if you have asthma.',
      hi: 'बारीक धुंध गहराई तक जाती है। दमा हो तो बाहर आराम से रहें।',
    },
  ],
  sensitivePm10: [
    {
      en: 'Dust can bother airways. Shut windows and keep outdoor effort short.',
      hi: 'धूल साँस में जलन कर सकती है। खिड़कियाँ बंद रखें और बाहर कम समय बिताएँ।',
    },
    {
      en: 'Keep windows closed against the dust and take exercise easier outside.',
      hi: 'धूल से बचने के लिए खिड़कियाँ बंद रखें और बाहर मेहनत हल्की रखें।',
    },
  ],
  sensitiveO3: [
    {
      en: 'Ozone is much lower indoors. Ease hard outdoor workouts or move inside.',
      hi: 'अंदर ओज़ोन काफ़ी कम होती है। बाहर भारी कसरत कम करें या अंदर करें।',
    },
    {
      en: 'Keep windows shut and dial back hard exercise while ozone is high.',
      hi: 'ओज़ोन ज़्यादा रहने तक खिड़कियाँ बंद रखें और तेज़ कसरत कम करें।',
    },
  ],
  sensitiveNo2: [
    {
      en: 'Step away from busy roads and take outdoor effort easier if sensitive.',
      hi: 'व्यस्त सड़कों से दूर रहें और संवेदनशील हों तो बाहर मेहनत हल्की रखें।',
    },
    {
      en: 'Keep street-facing windows shut and pace yourself outside.',
      hi: 'सड़क की ओर की खिड़कियाँ बंद रखें और बाहर आराम से चलें।',
    },
  ],
  sensitiveGeneral: [
    {
      en: 'Kids, older adults, and anyone with asthma should take outdoor effort easy.',
      hi: 'बच्चे, बुज़ुर्ग और दमा के मरीज़ बाहर मेहनत कम रखें।',
    },
    {
      en: 'Keep windows shut and ease up on hard outdoor workouts if sensitive.',
      hi: 'खिड़कियाँ बंद रखें और संवेदनशील हों तो भारी कसरत हल्की रखें।',
    },
  ],
  unhealthyPm25: [
    {
      en: 'Skip hard outdoor workouts, shut windows, and wear an N95 outside.',
      hi: 'बाहर भारी कसरत टालें, खिड़कियाँ बंद रखें और बाहर N95 मास्क पहनें।',
    },
    {
      en: 'Keep windows closed and use a snug N95 if you head out.',
      hi: 'खिड़कियाँ बंद रखें और बाहर जाने पर सही फिटिंग वाला N95 पहनें।',
    },
  ],
  unhealthyPm10: [
    {
      en: 'Move workouts indoors, shut windows, and wear an N95 in the dust.',
      hi: 'कसरत अंदर करें, खिड़कियाँ बंद रखें और धूल में N95 मास्क पहनें।',
    },
    {
      en: 'Skip heavy outdoor effort and wear a mask if you must go out.',
      hi: 'बाहर भारी मेहनत टालें और निकलना पड़े तो मास्क पहनें।',
    },
  ],
  unhealthyO3: [
    {
      en: 'Move workouts inside and shut windows, since ozone drops fast indoors.',
      hi: 'कसरत अंदर करें और खिड़कियाँ बंद रखें, अंदर ओज़ोन जल्दी घटती है।',
    },
    {
      en: 'Skip outdoor exercise while ozone stays high, and keep windows closed.',
      hi: 'ओज़ोन ज़्यादा रहने तक बाहर कसरत न करें और खिड़कियाँ बंद रखें।',
    },
  ],
  unhealthyNo2: [
    {
      en: 'Avoid workouts near main roads, shut windows, and wear an N95 outside.',
      hi: 'मुख्य सड़कों के पास कसरत न करें, खिड़कियाँ बंद रखें और N95 पहनें।',
    },
    {
      en: 'Skip outdoor exercise and keep street-facing windows closed.',
      hi: 'बाहर कसरत टालें और सड़क की ओर की खिड़कियाँ बंद रखें।',
    },
  ],
  unhealthyGeneral: [
    {
      en: 'Cut back on outdoor workouts, shut windows, and wear an N95 outside.',
      hi: 'बाहर की कसरत कम करें, खिड़कियाँ बंद रखें और बाहर N95 पहनें।',
    },
    {
      en: 'Move exercise indoors, close windows, and use an N95 on busy streets.',
      hi: 'कसरत अंदर करें, खिड़कियाँ बंद रखें और भीड़-भाड़ में N95 पहनें।',
    },
  ],
  veryUnhealthy: [
    {
      en: 'Avoid outdoor activity, shut windows, and wear an N95 if you go out.',
      hi: 'बाहर की गतिविधि टालें, खिड़कियाँ बंद रखें और निकलने पर N95 पहनें।',
    },
    {
      en: 'Stay inside as much as you can, seal windows, and use an N95 outside.',
      hi: 'जितना हो सके अंदर रहें, खिड़कियाँ बंद रखें और बाहर N95 पहनें।',
    },
  ],
  hazardous: [
    {
      en: 'Stay indoors, keep windows tightly shut, and avoid all outdoor effort.',
      hi: 'घर के अंदर रहें, खिड़कियाँ बंद रखें और बाहर कोई मेहनत न करें।',
    },
    {
      en: 'Keep windows sealed and wear a snug N95 only for essential trips.',
      hi: 'खिड़कियाँ बंद रखें और बेहद ज़रूरी होने पर ही सही फिटिंग वाला N95 पहनें।',
    },
  ],
} as const satisfies Record<string, VariantList>;

export type AdviceBucket = keyof typeof ADVICE_TEMPLATES;

export const HEADLINE_COPY = {
  okGood: FOLLOW_TEMPLATES.steadyGoodDay[0],
  okFair: FOLLOW_TEMPLATES.steadyFairLight[0],
  better: FOLLOW_TEMPLATES.betterClear[0],
  worse: FOLLOW_TEMPLATES.worseHeavy[0],
  tomorrowAt: WHEN_STATIC.tomorrowAt,
} as const;

export type HeadlineKey = keyof typeof HEADLINE_COPY;

export function formatCopy(entry: Trilingual, lang: Lang, vars?: Vars): string {
  const raw = resolvePackEntry(entry, lang);
  if (!vars || !raw.includes('{')) return raw;
  return raw.replace(/\{(\w+)\}/g, (m, k: string) =>
    k in vars ? String(vars[k]) : m,
  );
}
