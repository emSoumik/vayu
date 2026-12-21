import type { Lang } from '../../../i18n/useI18n';
import { resolvePackEntry } from '../../../i18n/packs';
import type { Vars } from '../../../i18n/translate';

export type Trilingual = {
  en: string;
  hi: string;
  kn: string;
  [code: string]: string | undefined;
};
export type VariantList = readonly Trilingual[];

export const WHEN_NOW: VariantList = [
  { en: 'right now', hi: 'अभी', kn: 'ಈಗ' },
  { en: 'at the moment', hi: 'इस समय', kn: 'ಈ ಸಮಯದಲ್ಲಿ' },
];

export const WHEN_PART = {
  dawn: [
    { en: 'this morning', hi: 'आज सुबह', kn: 'ಈ ಬೆಳಿಗ್ಗೆ' },
    { en: 'right now', hi: 'अभी', kn: 'ಈಗ' },
  ],
  morning: [
    { en: 'this morning', hi: 'आज सुबह', kn: 'ಈ ಬೆಳಿಗ್ಗೆ' },
    { en: 'right now', hi: 'अभी', kn: 'ಈಗ' },
  ],
  afternoon: [
    { en: 'this afternoon', hi: 'दोपहर में', kn: 'ಈ ಮಧ್ಯಾಹ್ನ' },
    { en: 'right now', hi: 'अभी', kn: 'ಈಗ' },
  ],
  evening: [
    { en: 'this evening', hi: 'शाम को', kn: 'ಈ ಸಂಜೆ' },
    { en: 'right now', hi: 'अभी', kn: 'ಈಗ' },
  ],
  night: [
    { en: 'tonight', hi: 'रात में', kn: 'ಈ ರಾತ್ರಿ' },
    { en: 'right now', hi: 'अभी', kn: 'ಈಗ' },
  ],
  lateNight: [
    { en: 'overnight', hi: 'देर रात', kn: 'ತಡರಾತ್ರಿ' },
    { en: 'right now', hi: 'अभी', kn: 'ಈಗ' },
  ],
} as const satisfies Record<string, VariantList>;

export const WHEN_STATIC = {
  atTime: { en: 'at {time}', hi: '{time} पर', kn: '{time}ಕ್ಕೆ' },
  tomorrowAt: { en: '{time} tomorrow', hi: 'कल {time}', kn: 'ನಾಳೆ {time}' },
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
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ತುಂಬಾ ಶುದ್ಧವಾಗಿದೆ.',
    },
    {
      en: 'Fresh as it gets in {place} {when}.',
      hi: '{place} में {when} बेहद ताज़ी हवा है।',
      kn: '{place}ನಲ್ಲಿ {when} ತುಂಬಾ ತಾಜಾ ಗಾಳಿ ಇದೆ.',
    },
    {
      en: 'Wide-open, fresh air in {place} {when}.',
      hi: '{place} में {when} खुली और साफ़ हवा है।',
      kn: '{place}ನಲ್ಲಿ {when} ತೆರೆದ, ಶುದ್ಧ ಗಾಳಿ ಇದೆ.',
    },
    {
      en: 'Clear skies and crisp air in {place} {when}.',
      hi: '{place} में {when} साफ़ और ताज़ी हवा चल रही है।',
      kn: '{place}ನಲ್ಲಿ {when} ತಿಳಿಯಾದ, ತಾಜಾ ಗಾಳಿ ಇದೆ.',
    },
  ],
  clean: [
    {
      en: 'Clean, easy air in {place} {when}.',
      hi: '{place} में {when} हवा साफ़ और हल्की है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಶುದ್ಧ ಮತ್ತು ಹಗುರವಾಗಿದೆ.',
    },
    {
      en: 'Fresh air across {place} {when}.',
      hi: '{place} में {when} ताज़ी हवा है।',
      kn: '{place}ನಲ್ಲಿ {when} ತಾಜಾ ಗಾಳಿ ಬೀಸುತ್ತಿದೆ.',
    },
    {
      en: 'Easy breathing in {place} {when}.',
      hi: '{place} में {when} सांस लेने में बढ़िया हवा है।',
      kn: '{place}ನಲ್ಲಿ {when} ಉಸಿರಾಡಲು ಹಿತವಾದ ಗಾಳಿ ಇದೆ.',
    },
    {
      en: 'Clear and light in {place} {when}.',
      hi: '{place} में {when} हवा साफ़ है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಸ್ವಚ್ಛವಾಗಿದೆ.',
    },
  ],
  light: [
    {
      en: 'Fair, easy air in {place} {when}.',
      hi: '{place} में {when} हवा ठीक-ठाक है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಸಾಧಾರಣವಾಗಿದೆ.',
    },
    {
      en: 'Mostly clear air in {place} {when}.',
      hi: '{place} में {when} हवा काफ़ी हद तक साफ़ है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಬಹುತೇಕ ತಿಳಿಯಾಗಿದೆ.',
    },
    {
      en: 'Comfortable air across {place} {when}.',
      hi: '{place} में {when} हवा आरामदायक है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಹಿತಕರವಾಗಿದೆ.',
    },
    {
      en: 'Light, steady air in {place} {when}.',
      hi: '{place} में {when} हल्की और सामान्य हवा है।',
      kn: '{place}ನಲ್ಲಿ {when} ಹಗುರವಾದ ಸಾಧಾರಣ ಗಾಳಿ ಇದೆ.',
    },
  ],
  borderline: [
    {
      en: 'A touch of haze in {place} {when}.',
      hi: '{place} में {when} हल्की धुंध है।',
      kn: '{place}ನಲ್ಲಿ {when} ಸ್ವಲ್ಪ ಮಬ್ಬು ಕವಿದಿದೆ.',
    },
    {
      en: 'Slightly hazy across {place} {when}.',
      hi: '{place} में {when} हवा थोड़ी धुंधली है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಸ್ವಲ್ಪ ಮಬ್ಬಾಗಿದೆ.',
    },
    {
      en: 'Mild haze sitting over {place} {when}.',
      hi: '{place} के ऊपर {when} हल्की धुंध छाई है।',
      kn: '{place}ನಲ್ಲಿ {when} ತೆಳುವಾದ ಮಬ್ಬು ಇದೆ.',
    },
    {
      en: 'Fair air, turning a bit thick in {place} {when}.',
      hi: '{place} में {when} हवा थोड़ी भारी लग रही है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಸ್ವಲ್ಪ ದಟ್ಟವಾಗುತ್ತಿದೆ.',
    },
  ],
  elevated: [
    {
      en: 'Air in {place} feels a bit heavy {when}.',
      hi: '{place} में {when} हवा थोड़ी भारी लग रही है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಸ್ವಲ್ಪ ಭಾರವಾಗಿದೆ.',
    },
    {
      en: 'Noticeable haze across {place} {when}.',
      hi: '{place} में {when} साफ़ धुंध दिख रही है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿಯಲ್ಲಿ ಮಬ್ಬು ಹೆಚ್ಚಾಗಿದೆ.',
    },
    {
      en: 'Hazy enough to feel in {place} {when}.',
      hi: '{place} में {when} हवा का भारीपन महसूस हो रहा है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿಯ ಭಾರ ಅನ್ನಿಸುತ್ತಿದೆ.',
    },
    {
      en: 'A heavy stretch of air in {place} {when}.',
      hi: '{place} में {when} हवा कुछ भारी चल रही है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಕೊಂಚ ಭಾರವಾಗಿದೆ.',
    },
  ],
  heavy: [
    {
      en: 'Heavy, unhealthy air in {place} {when}.',
      hi: '{place} में {when} हवा भारी और अस्वस्थ है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಭಾರ ಮತ್ತು ಅನಾರೋಗ್ಯಕರವಾಗಿದೆ.',
    },
    {
      en: 'Thick haze hanging over {place} {when}.',
      hi: '{place} के ऊपर {when} घनी धुंध छाई है।',
      kn: '{place}ನಲ್ಲಿ {when} ದಟ್ಟ ಮಬ್ಬು ಆವರಿಸಿದೆ.',
    },
    {
      en: 'Rough air across {place} {when}.',
      hi: '{place} में {when} हवा काफ़ी भारी है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ತುಂಬಾ ಕಳಪೆಯಾಗಿದೆ.',
    },
    {
      en: 'Unhealthy air settling in {place} {when}.',
      hi: '{place} में {when} हवा अस्वस्थ स्तर पर है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಅನಾರೋಗ್ಯಕರ ಮಟ್ಟದಲ್ಲಿದೆ.',
    },
  ],
  severe: [
    {
      en: 'Very heavy air across {place} {when}.',
      hi: '{place} में {when} हवा बहुत भारी है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ತುಂಬಾ ಭಾರವಾಗಿದೆ.',
    },
    {
      en: 'Dense smog hanging over {place} {when}.',
      hi: '{place} के ऊपर {when} घना धुआँ छाया है।',
      kn: '{place}ನಲ್ಲಿ {when} ದಟ್ಟ ಮಾಲಿನ್ಯ ಕವಿದಿದೆ.',
    },
    {
      en: 'Hard-to-breathe air in {place} {when}.',
      hi: '{place} में {when} सांस लेने में हवा बेहद भारी है।',
      kn: '{place}ನಲ್ಲಿ {when} ಉಸಿರಾಡಲು ಗಾಳಿ ತುಂಬಾ ಕಷ್ಟವಾಗಿದೆ.',
    },
  ],
  extreme: [
    {
      en: 'Hazardous air across {place} {when}.',
      hi: '{place} में {when} हवा खतरनाक है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಅಪಾಯಕಾರಿಯಾಗಿದೆ.',
    },
    {
      en: 'Severe pollution blanketing {place} {when}.',
      hi: '{place} में {when} गंभीर प्रदूषण छाया हुआ है।',
      kn: '{place}ನಲ್ಲಿ {when} ತೀವ್ರ ಮಾಲಿನ್ಯ ಆವರಿಸಿದೆ.',
    },
    {
      en: 'Dangerously thick air in {place} {when}.',
      hi: '{place} में {when} हवा खतरनाक स्तर पर है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಅಪಾಯಕಾರಿ ಮಟ್ಟದಲ್ಲಿದೆ.',
    },
  ],
  pm25Mod: [
    {
      en: 'Light fine haze in {place} {when}.',
      hi: '{place} में {when} बारीक कणों से हल्की धुंध है।',
      kn: '{place}ನಲ್ಲಿ {when} ಸೂಕ್ಷ್ಮ ಕಣಗಳಿಂದ ಸ್ವಲ್ಪ ಮಬ್ಬಿದೆ.',
    },
    {
      en: 'Fine particles dull the air in {place} {when}.',
      hi: '{place} में {when} बारीक कण हवा को थोड़ा भारी बना रहे हैं।',
      kn: '{place}ನಲ್ಲಿ {when} ಸೂಕ್ಷ್ಮ ಕಣಗಳು ಗಾಳಿಯನ್ನು ಸ್ವಲ್ಪ ಮಬ್ಬಾಗಿಸಿವೆ.',
    },
    {
      en: 'Mild PM2.5 haze over {place} {when}.',
      hi: '{place} में {when} PM2.5 की हल्की परत है।',
      kn: '{place}ನಲ್ಲಿ {when} PM2.5 ಮಬ್ಬು ಸ್ವಲ್ಪ ಹೆಚ್ಚಿದೆ.',
    },
  ],
  pm25High: [
    {
      en: 'Fine haze makes {place} feel heavy {when}.',
      hi: '{place} में {when} बारीक कणों से हवा भारी लग रही है।',
      kn: '{place}ನಲ್ಲಿ {when} ಸೂಕ್ಷ್ಮ ಕಣಗಳಿಂದ ಗಾಳಿ ಭಾರವಾಗಿದೆ.',
    },
    {
      en: 'Thick PM2.5 haze over {place} {when}.',
      hi: '{place} में {when} PM2.5 की घनी धुंध छाई है।',
      kn: '{place}ನಲ್ಲಿ {when} PM2.5 ಮಬ್ಬು ದಟ್ಟವಾಗಿದೆ.',
    },
    {
      en: 'Fine particles weigh on {place} {when}.',
      hi: '{place} में {when} बारीक कण हवा को भारी बना रहे हैं।',
      kn: '{place}ನಲ್ಲಿ {when} ಸೂಕ್ಷ್ಮ ಕಣಗಳು ಗಾಳಿಯನ್ನು ಭಾರವಾಗಿಸಿವೆ.',
    },
  ],
  pm25Severe: [
    {
      en: 'Dense fine-particle haze in {place} {when}.',
      hi: '{place} में {when} बारीक कणों की घनी धुंध है।',
      kn: '{place}ನಲ್ಲಿ {when} ಸೂಕ್ಷ್ಮ ಕಣಗಳ ದಟ್ಟ ಮಬ್ಬು ಆವರಿಸಿದೆ.',
    },
    {
      en: 'Heavy PM2.5 smog across {place} {when}.',
      hi: '{place} में {when} PM2.5 का स्तर बेहद ऊँचा है।',
      kn: '{place}ನಲ್ಲಿ {when} PM2.5 ಮಾಲಿನ್ಯ ತೀವ್ರವಾಗಿದೆ.',
    },
    {
      en: 'Thick particle haze over {place} {when}.',
      hi: '{place} में {when} बारीक कणों से हवा बेहद भारी है।',
      kn: '{place}ನಲ್ಲಿ {when} ಸೂಕ್ಷ್ಮ ಕಣಗಳಿಂದ ಗಾಳಿ ಅತೀ ಭಾರವಾಗಿದೆ.',
    },
  ],
  pm10Mod: [
    {
      en: 'A bit of dust in {place} {when}.',
      hi: '{place} में {when} हवा में हल्की धूल है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿಯಲ್ಲಿ ಸ್ವಲ್ಪ ಧೂಳಿದೆ.',
    },
    {
      en: 'Lightly dusty across {place} {when}.',
      hi: '{place} में {when} हवा थोड़ी धूल भरी है।',
      kn: '{place}ನಲ್ಲಿ {when} ಸ್ವಲ್ಪ ಧೂಳು ಆವರಿಸಿದೆ.',
    },
    {
      en: 'Dust softens the air in {place} {when}.',
      hi: '{place} में {when} धूल से हवा थोड़ी भारी हुई है।',
      kn: '{place}ನಲ್ಲಿ {when} ಧೂಳಿನಿಂದ ಗಾಳಿ ಸ್ವಲ್ಪ ಭಾರವಾಗಿದೆ.',
    },
  ],
  pm10High: [
    {
      en: 'Dusty, heavy air across {place} {when}.',
      hi: '{place} में {when} धूल भरी भारी हवा है।',
      kn: '{place}ನಲ್ಲಿ {when} ಧೂಳು ತುಂಬಿದ ಭಾರವಾದ ಗಾಳಿ ಇದೆ.',
    },
    {
      en: 'Thick dust hanging over {place} {when}.',
      hi: '{place} में {when} हवा में धूल काफ़ी ज़्यादा है।',
      kn: '{place}ನಲ್ಲಿ {when} ದಟ್ಟ ಧೂಳು ಗಾಳಿಯಲ್ಲಿ ನಿಂತಿದೆ.',
    },
    {
      en: 'Dust makes {place} feel heavy {when}.',
      hi: '{place} में {when} धूल के कारण हवा भारी है।',
      kn: '{place}ನಲ್ಲಿ {when} ಧೂಳಿನಿಂದ ಗಾಳಿ ಭಾರವಾಗಿದೆ.',
    },
  ],
  pm10Severe: [
    {
      en: 'Heavy dust clouding {place} {when}.',
      hi: '{place} में {when} हवा में घनी धूल छाई है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿಯಲ್ಲಿ ದಟ್ಟ ಧೂಳು ತುಂಬಿದೆ.',
    },
    {
      en: 'Dense dust sweeping over {place} {when}.',
      hi: '{place} में {when} धूल का स्तर बेहद ऊँचा है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿಯಲ್ಲಿ ಧೂಳಿನ ಮಟ್ಟ ತೀವ್ರವಾಗಿದೆ.',
    },
    {
      en: 'Severe airborne dust in {place} {when}.',
      hi: '{place} में {when} भारी धूल फैली हुई है।',
      kn: '{place}ನಲ್ಲಿ {when} ಭಾರೀ ಧೂಳು ಆವರಿಸಿದೆ.',
    },
  ],
  o3Mod: [
    {
      en: 'Ozone is creeping up in {place} {when}.',
      hi: '{place} में {when} हवा में ओज़ोन बढ़ रही है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿಯಲ್ಲಿ ಓಝೋನ್ ಏರುತ್ತಿದೆ.',
    },
    {
      en: 'A slight ozone bite in {place} {when}.',
      hi: '{place} में {when} ओज़ोन से हवा थोड़ी तीखी है।',
      kn: '{place}ನಲ್ಲಿ {when} ಓಝೋನ್ ಮಟ್ಟ ಸ್ವಲ್ಪ ಹೆಚ್ಚಿದೆ.',
    },
    {
      en: 'Mild ozone buildup in {place} {when}.',
      hi: '{place} में {when} ओज़ोन का स्तर कुछ बढ़ा है।',
      kn: '{place}ನಲ್ಲಿ {when} ಓಝೋನ್ ಸ್ವಲ್ಪ ಸೇರಿದೆ.',
    },
  ],
  o3High: [
    {
      en: 'High ozone makes {place} feel harsh {when}.',
      hi: '{place} में {when} ज़्यादा ओज़ोन से हवा तीखी है।',
      kn: '{place}ನಲ್ಲಿ {when} ಹೆಚ್ಚಿನ ಓಝೋನ್ ಗಾಳಿಯನ್ನು ತೀಕ್ಷ್ಣವಾಗಿಸಿದೆ.',
    },
    {
      en: 'Strong ozone buildup in {place} {when}.',
      hi: '{place} में {when} ओज़ोन का स्तर काफ़ी ऊँचा है।',
      kn: '{place}ನಲ್ಲಿ {when} ಓಝೋನ್ ಸಂಗ್ರಹ ಹೆಚ್ಚಾಗಿದೆ.',
    },
    {
      en: 'Heavy ground ozone across {place} {when}.',
      hi: '{place} में {when} ज़मीनी ओज़ोन बहुत बढ़ी हुई है।',
      kn: '{place}ನಲ್ಲಿ {when} ನೆಲಮಟ್ಟದ ಓಝೋನ್ ಹೆಚ್ಚಾಗಿದೆ.',
    },
  ],
  no2Mod: [
    {
      en: 'Traffic haze creeping up in {place} {when}.',
      hi: '{place} में {when} ट्रैफ़िक का धुआँ बढ़ रहा है।',
      kn: '{place}ನಲ್ಲಿ {when} ವಾಹನದ ಹೊಗೆ ಸ್ವಲ್ಪ ಹೆಚ್ಚಿದೆ.',
    },
    {
      en: 'A trace of street exhaust in {place} {when}.',
      hi: '{place} में {when} वाहनों की गैस से हवा थोड़ी भारी है।',
      kn: '{place}ನಲ್ಲಿ {when} ರಸ್ತೆ ಹೊಗೆ ಗಾಳಿಯಲ್ಲಿ ಸೇರಿದೆ.',
    },
    {
      en: 'Busy-road fumes nudging {place} {when}.',
      hi: '{place} के आसपास {when} हवा में NO₂ बढ़ा है।',
      kn: '{place} ಸುತ್ತಮುತ್ತ {when} ಗಾಳಿಯಲ್ಲಿ NO₂ ಹೆಚ್ಚಿದೆ.',
    },
  ],
  no2High: [
    {
      en: 'Heavy traffic fumes over {place} {when}.',
      hi: '{place} में {when} वाहनों के धुएँ से हवा भारी है।',
      kn: '{place}ನಲ್ಲಿ {when} ವಾಹನದ ಹೊಗೆಯಿಂದ ಗಾಳಿ ಭಾರವಾಗಿದೆ.',
    },
    {
      en: 'Street exhaust weighs on {place} {when}.',
      hi: '{place} में {when} ट्रैफ़िक का प्रदूषण ज़्यादा है।',
      kn: '{place}ನಲ್ಲಿ {when} ಸಂಚಾರದ ಹೊಗೆ ಗಾಳಿಯನ್ನು ಭಾರವಾಗಿಸಿದೆ.',
    },
    {
      en: 'High NO₂ making {place} heavy {when}.',
      hi: '{place} में {when} NO₂ बढ़ने से हवा भारी हुई है।',
      kn: '{place}ನಲ್ಲಿ {when} ಹೆಚ್ಚಿನ NO₂ ನಿಂದ ಗಾಳಿ ಭಾರವಾಗಿದೆ.',
    },
  ],
  clearingGood: [
    {
      en: 'Air in {place} has cleared nicely {when}.',
      hi: '{place} में {when} हवा अच्छी तरह साफ़ हो गई है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಚೆನ್ನಾಗಿ ಶುದ್ಧವಾಗಿದೆ.',
    },
    {
      en: 'Fresh air is back in {place} {when}.',
      hi: '{place} में {when} फिर से ताज़ी हवा लौट आई है।',
      kn: '{place}ನಲ್ಲಿ {when} ತಾಜಾ ಗಾಳಿ ಮರಳಿದೆ.',
    },
    {
      en: 'Clean, clearing air in {place} {when}.',
      hi: '{place} में {when} हवा साफ़ और हल्की हो गई है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಶುದ್ಧವಾಗುತ್ತಿದೆ.',
    },
  ],
  clearingMod: [
    {
      en: 'Air in {place} is lightening up {when}.',
      hi: '{place} में {when} हवा हल्की हो रही है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಹಗುರವಾಗುತ್ತಿದೆ.',
    },
    {
      en: 'Haze is thinning out in {place} {when}.',
      hi: '{place} में {when} धुंध धीरे-धीरे कम हो रही है।',
      kn: '{place}ನಲ್ಲಿ {when} ಮಬ್ಬು ಕಡಿಮೆಯಾಗುತ್ತಿದೆ.',
    },
    {
      en: 'Things are clearing up in {place} {when}.',
      hi: '{place} में {when} हवा पहले से बेहतर हो रही है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಸುಧಾರಿಸುತ್ತಿದೆ.',
    },
  ],
  fresherClean: [
    {
      en: 'Unusually crisp air in {place} {when}.',
      hi: '{place} में {when} आम दिनों से ज़्यादा साफ़ हवा है।',
      kn: '{place}ನಲ್ಲಿ {when} ಸಾಮಾನ್ಯಕ್ಕಿಂತ ಹೆಚ್ಚು ಶುದ್ಧ ಗಾಳಿ ಇದೆ.',
    },
    {
      en: 'A noticeably fresh stretch in {place} {when}.',
      hi: '{place} में {when} हवा काफ़ी ताज़ी लग रही है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಗಮನಾರ್ಹವಾಗಿ ತಾಜಾವಾಗಿದೆ.',
    },
    {
      en: 'Cleaner air than usual in {place} {when}.',
      hi: '{place} में {when} रोज़ की तुलना में हवा साफ़ है।',
      kn: '{place}ನಲ್ಲಿ {when} ಎಂದಿಗಿಂತ ಶುದ್ಧ ಗಾಳಿ ಇದೆ.',
    },
  ],
  fresherMod: [
    {
      en: 'Lighter air than usual in {place} {when}.',
      hi: '{place} में {when} आम दिनों से हल्की हवा है।',
      kn: '{place}ನಲ್ಲಿ {when} ಸಾಮಾನ್ಯಕ್ಕಿಂತ ಹಗುರವಾದ ಗಾಳಿ ಇದೆ.',
    },
    {
      en: 'A gentler stretch of air in {place} {when}.',
      hi: '{place} में {when} हवा पिछले दिनों से बेहतर है।',
      kn: '{place}ನಲ್ಲಿ {when} ಇತ್ತೀಚಿನ ದಿನಗಳಿಗಿಂತ ಗಾಳಿ ಉತ್ತಮವಾಗಿದೆ.',
    },
    {
      en: 'Fair and fresher than usual in {place} {when}.',
      hi: '{place} में {when} हवा सामान्य से ज़्यादा ताज़ी है।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಎಂದಿಗಿಂತ ತಾಜಾವಾಗಿದೆ.',
    },
  ],
  pastClean: [
    {
      en: 'Air in {place} was crisp {when}.',
      hi: '{place} में {when} हवा बिल्कुल साफ़ थी।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ತುಂಬಾ ಶುದ್ಧವಾಗಿತ್ತು.',
    },
    {
      en: 'Clean, fresh air in {place} {when}.',
      hi: '{place} में {when} ताज़ी और साफ़ हवा थी।',
      kn: '{place}ನಲ್ಲಿ {when} ತಾಜಾ ಮತ್ತು ಸ್ವಚ್ಛ ಗಾಳಿ ಇತ್ತು.',
    },
    {
      en: 'Easy, clear air in {place} {when}.',
      hi: '{place} में {when} हवा हल्की और साफ़ थी।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಶುದ್ಧವಾಗಿತ್ತು.',
    },
  ],
  pastMod: [
    {
      en: 'Fair air in {place} {when}.',
      hi: '{place} में {when} हवा ठीक-ठाक थी।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಸಾಧಾರಣವಾಗಿತ್ತು.',
    },
    {
      en: 'Air in {place} felt light {when}.',
      hi: '{place} में {when} हवा हल्की थी।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಹಗುರವಾಗಿತ್ತು.',
    },
    {
      en: 'Mild, moderate air in {place} {when}.',
      hi: '{place} में {when} हवा मध्यम थी।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಮಧ್ಯಮವಾಗಿತ್ತು.',
    },
  ],
  pastElevated: [
    {
      en: 'Air in {place} felt a bit heavy {when}.',
      hi: '{place} में {when} हवा थोड़ी भारी थी।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಸ್ವಲ್ಪ ಭಾರವಾಗಿತ್ತು.',
    },
    {
      en: 'Light haze sat over {place} {when}.',
      hi: '{place} में {when} हल्की धुंध थी।',
      kn: '{place}ನಲ್ಲಿ {when} ಸ್ವಲ್ಪ ಮಬ್ಬು ಇತ್ತು.',
    },
    {
      en: 'Hazy air lingered in {place} {when}.',
      hi: '{place} में {when} हवा कुछ धुंधली थी।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಸ್ವಲ್ಪ ಮಬ್ಬಾಗಿತ್ತು.',
    },
  ],
  pastHeavy: [
    {
      en: 'Heavy air sat over {place} {when}.',
      hi: '{place} में {when} हवा भारी थी।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಭಾರವಾಗಿತ್ತು.',
    },
    {
      en: 'Unhealthy air lingered in {place} {when}.',
      hi: '{place} में {when} हवा अस्वस्थ थी।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಅನಾರೋಗ್ಯಕರವಾಗಿತ್ತು.',
    },
    {
      en: 'Thick haze hung over {place} {when}.',
      hi: '{place} में {when} घनी धुंध थी।',
      kn: '{place}ನಲ್ಲಿ {when} ದಟ್ಟ ಮಬ್ಬು ಇತ್ತು.',
    },
  ],
  pastSevere: [
    {
      en: 'Very heavy air sat over {place} {when}.',
      hi: '{place} में {when} हवा बहुत भारी थी।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ತುಂಬಾ ಭಾರವಾಗಿತ್ತು.',
    },
    {
      en: 'Dense smog hung over {place} {when}.',
      hi: '{place} में {when} घना प्रदूषण था।',
      kn: '{place}ನಲ್ಲಿ {when} ದಟ್ಟ ಮಾಲಿನ್ಯ ಇತ್ತು.',
    },
  ],
  pastExtreme: [
    {
      en: 'Hazardous air covered {place} {when}.',
      hi: '{place} में {when} हवा खतरनाक थी।',
      kn: '{place}ನಲ್ಲಿ {when} ಗಾಳಿ ಅಪಾಯಕಾರಿಯಾಗಿತ್ತು.',
    },
    {
      en: 'Severe pollution sat over {place} {when}.',
      hi: '{place} में {when} गंभीर प्रदूषण था।',
      kn: '{place}ನಲ್ಲಿ {when} ತೀವ್ರ ಮಾಲಿನ್ಯ ಇತ್ತು.',
    },
  ],
} as const satisfies Record<string, VariantList>;

export type LeadBucket = keyof typeof LEAD_TEMPLATES;

export const FOLLOW_TEMPLATES = {
  betterClear: [
    {
      en: 'Cleaner from {time}.',
      hi: '{time} से हवा और साफ़ होगी।',
      kn: '{time}ರಿಂದ ಗಾಳಿ ಹೆಚ್ಚು ಶುದ್ಧವಾಗಲಿದೆ.',
    },
    {
      en: 'Clearing up from {time}.',
      hi: '{time} से हवा खुलने लगेगी।',
      kn: '{time}ರಿಂದ ಗಾಳಿ ತಿಳಿಯಾಗಲಿದೆ.',
    },
    {
      en: 'Fresher air moves in from {time}.',
      hi: '{time} से ताज़ी हवा आने लगेगी।',
      kn: '{time}ರಿಂದ ತಾಜಾ ಗಾಳಿ ಬೀಸಲಿದೆ.',
    },
    {
      en: 'Should clear nicely from {time}.',
      hi: '{time} के बाद हवा साफ़ रहने की उम्मीद है।',
      kn: '{time}ರಿಂದ ಗಾಳಿ ಶುದ್ಧವಾಗುವ ನಿರೀಕ್ಷೆ ಇದೆ.',
    },
  ],
  betterEase: [
    {
      en: 'Easing up a bit from {time}.',
      hi: '{time} से हवा थोड़ी हल्की होगी।',
      kn: '{time}ರಿಂದ ಗಾಳಿ ಸ್ವಲ್ಪ ಹಗುರವಾಗಲಿದೆ.',
    },
    {
      en: 'A little lighter from {time}.',
      hi: '{time} से दबाव कुछ कम होगा।',
      kn: '{time}ರಿಂದ ಭಾರ ಸ್ವಲ್ಪ ಕಡಿಮೆಯಾಗಲಿದೆ.',
    },
    {
      en: 'Slightly less heavy from {time}.',
      hi: '{time} से हवा कुछ कम भारी होगी।',
      kn: '{time}ರಿಂದ ಗಾಳಿ ಕೊಂಚ ಹಗುರವಾಗಲಿದೆ.',
    },
  ],
  worseMild: [
    {
      en: 'A bit less crisp from {time}.',
      hi: '{time} से हवा थोड़ी कम साफ़ रहेगी।',
      kn: '{time}ರಿಂದ ಗಾಳಿ ಸ್ವಲ್ಪ ಕಡಿಮೆ ಶುದ್ಧವಾಗಲಿದೆ.',
    },
    {
      en: 'Slightly heavier from {time}.',
      hi: '{time} से हवा थोड़ी भारी होगी।',
      kn: '{time}ರಿಂದ ಗಾಳಿ ಸ್ವಲ್ಪ ಭಾರವಾಗಲಿದೆ.',
    },
    {
      en: 'Settling to fair from {time}.',
      hi: '{time} से हवा सामान्य स्तर पर आ जाएगी।',
      kn: '{time}ರಿಂದ ಗಾಳಿ ಸಾಧಾರಣ ಮಟ್ಟಕ್ಕೆ ಬರಲಿದೆ.',
    },
  ],
  worseHeavy: [
    {
      en: 'Heavier from {time}.',
      hi: '{time} से हवा और भारी होगी।',
      kn: '{time}ರಿಂದ ಗಾಳಿ ಇನ್ನಷ್ಟು ಭಾರವಾಗಲಿದೆ.',
    },
    {
      en: 'Turning thicker around {time}.',
      hi: '{time} के आसपास हवा घनी होने लगेगी।',
      kn: '{time}ರ ಸುಮಾರಿಗೆ ಗಾಳಿ ದಟ್ಟವಾಗಲಿದೆ.',
    },
    {
      en: 'Expect heavier air from {time}.',
      hi: '{time} से हवा भारी होने की उम्मीद है।',
      kn: '{time}ರಿಂದ ಗಾಳಿ ಭಾರವಾಗುವ ನಿರೀಕ್ಷೆ ಇದೆ.',
    },
    {
      en: 'Haze builds from {time}.',
      hi: '{time} से धुंध बढ़ने लगेगी।',
      kn: '{time}ರಿಂದ ಮಬ್ಬು ಹೆಚ್ಚಾಗಲಿದೆ.',
    },
  ],
  intraBetter: [
    {
      en: 'Slowly easing after {time}.',
      hi: '{time} के बाद हवा धीरे-धीरे हल्की होगी।',
      kn: '{time}ರ ನಂತರ ಗಾಳಿ ನಿಧಾನವಾಗಿ ಹಗುರವಾಗಲಿದೆ.',
    },
    {
      en: 'Getting lighter from {time}.',
      hi: '{time} से हवा में सुधार दिखेगा।',
      kn: '{time}ರಿಂದ ಗಾಳಿ ಸ್ವಲ್ಪ ಸುಧಾರಿಸಲಿದೆ.',
    },
    {
      en: 'Starting to lift around {time}.',
      hi: '{time} के आसपास धुंध हल्की पड़ेगी।',
      kn: '{time}ರ ಸುಮಾರಿಗೆ ಮಬ್ಬು ಕಡಿಮೆಯಾಗಲಿದೆ.',
    },
  ],
  intraWorse: [
    {
      en: 'Slowly building from {time}.',
      hi: '{time} से हवा धीरे-धीरे भारी होगी।',
      kn: '{time}ರಿಂದ ಗಾಳಿ ನಿಧಾನವಾಗಿ ಭಾರವಾಗಲಿದೆ.',
    },
    {
      en: 'Edging heavier after {time}.',
      hi: '{time} के बाद हवा थोड़ी और भारी होगी।',
      kn: '{time}ರ ನಂತರ ಗಾಳಿ ಸ್ವಲ್ಪ ಹೆಚ್ಚಾಗಲಿದೆ.',
    },
    {
      en: 'Haze thickens a bit from {time}.',
      hi: '{time} से धुंध धीरे-धीरे बढ़ेगी।',
      kn: '{time}ರಿಂದ ಮಬ್ಬು ನಿಧಾನವಾಗಿ ಹೆಚ್ಚಲಿದೆ.',
    },
  ],
  baselineCleaner: [
    {
      en: 'Fresher than recent days at this hour.',
      hi: 'इस समय पिछले दिनों से हवा ज़्यादा ताज़ी है।',
      kn: 'ಈ ಸಮಯದಲ್ಲಿ ಇತ್ತೀಚಿನ ದಿನಗಳಿಗಿಂತ ಗಾಳಿ ತಾಜಾವಾಗಿದೆ.',
    },
    {
      en: 'Cleaner than usual for this hour.',
      hi: 'इस घंटे के लिए हवा रोज़ से ज़्यादा साफ़ है।',
      kn: 'ಈ ಗಂಟೆಗೆ ಎಂದಿಗಿಂತ ಗಾಳಿ ಶುದ್ಧವಾಗಿದೆ.',
    },
    {
      en: 'A lighter day than usual here.',
      hi: 'पिछले दिनों के मुकाबले आज हवा हल्की है।',
      kn: 'ಇತ್ತೀಚಿನ ದಿನಗಳಿಗೆ ಹೋಲಿಸಿದರೆ ಗಾಳಿ ಹಗುರವಾಗಿದೆ.',
    },
  ],
  baselineHeavier: [
    {
      en: 'Heavier than recent days at this hour.',
      hi: 'इस समय पिछले दिनों से हवा ज़्यादा भारी है।',
      kn: 'ಈ ಸಮಯದಲ್ಲಿ ಇತ್ತೀಚಿನ ದಿನಗಳಿಗಿಂತ ಗಾಳಿ ಭಾರವಾಗಿದೆ.',
    },
    {
      en: 'Thicker than usual for this time of day.',
      hi: 'दिन के इस समय के लिए हवा आम तौर से भारी है।',
      kn: 'ದಿನದ ಈ ಸಮಯಕ್ಕೆ ಸಾಮಾನ್ಯಕ್ಕಿಂತ ಗಾಳಿ ದಟ್ಟವಾಗಿದೆ.',
    },
    {
      en: 'More haze than recent days here.',
      hi: 'पिछले दिनों से आज धुंध ज़्यादा है।',
      kn: 'ಇತ್ತೀಚಿನ ದಿನಗಳಿಗಿಂತ ಮಬ್ಬು ಹೆಚ್ಚಾಗಿದೆ.',
    },
  ],
  momentumClearing: [
    {
      en: 'Clearing nicely since earlier.',
      hi: 'पहले से हवा लगातार साफ़ हो रही है।',
      kn: 'ಮೊದಲಿಗಿಂತ ಗಾಳಿ ಚೆನ್ನಾಗಿ ಶುದ್ಧವಾಗುತ್ತಿದೆ.',
    },
    {
      en: 'Lighter than a few hours ago.',
      hi: 'कुछ घंटे पहले से हवा हल्की हुई है।',
      kn: 'ಕೆಲವು ಗಂಟೆಗಳ ಹಿಂದಿಗಿಂತ ಗಾಳಿ ಹಗುರವಾಗಿದೆ.',
    },
    {
      en: 'Steadily improving from earlier.',
      hi: 'पहले के मुकाबले हवा में अच्छा सुधार है।',
      kn: 'ಮೊದಲಿಗಿಂತ ಗಾಳಿ ಉತ್ತಮವಾಗುತ್ತಿದೆ.',
    },
  ],
  momentumBuilding: [
    {
      en: 'Building up since earlier.',
      hi: 'पहले की तुलना में हवा भारी हो रही है।',
      kn: 'ಮೊದಲಿಗಿಂತ ಗಾಳಿ ಭಾರವಾಗುತ್ತಿದೆ.',
    },
    {
      en: 'Thicker than a few hours ago.',
      hi: 'कुछ घंटे पहले से हवा ज़्यादा घनी हुई है।',
      kn: 'ಕೆಲವು ಗಂಟೆಗಳ ಹಿಂದಿಗಿಂತ ಗಾಳಿ ದಟ್ಟವಾಗಿದೆ.',
    },
    {
      en: 'Creeping up over the last few hours.',
      hi: 'पिछले कुछ घंटों में स्तर लगातार बढ़ा है।',
      kn: 'ಕಳೆದ ಕೆಲವು ಗಂಟೆಗಳಲ್ಲಿ ಮಟ್ಟ ಏರುತ್ತಿದೆ.',
    },
  ],
  stabilityVolatile: [
    {
      en: 'Expect ups and downs over the next few hours.',
      hi: 'अगले कुछ घंटों में उतार-चढ़ाव रह सकता है।',
      kn: 'ಮುಂದಿನ ಕೆಲವು ಗಂಟೆಗಳಲ್ಲಿ ಏರಿಳಿತ ಇರಬಹುದು.',
    },
    {
      en: 'Conditions will shift over the coming hours.',
      hi: 'आने वाले घंटों में हवा का हाल बदलेगा।',
      kn: 'ಮುಂದಿನ ಗಂಟೆಗಳಲ್ಲಿ ಗಾಳಿಯ ಸ್ಥಿತಿ ಬದಲಾಗಲಿದೆ.',
    },
    {
      en: 'Air will swing a bit through the next hours.',
      hi: 'अगले घंटों में हवा के स्तर में बदलाव संभव है।',
      kn: 'ಮುಂದಿನ ಗಂಟೆಗಳಲ್ಲಿ ಗಾಳಿಯ ಮಟ್ಟ ಬದಲಾಗಬಹುದು.',
    },
  ],
  calmGoodDay: [
    {
      en: 'Holding clear for the next few hours.',
      hi: 'अगले कुछ घंटों तक हवा साफ़ बनी रहेगी।',
      kn: 'ಮುಂದಿನ ಕೆಲವು ಗಂಟೆಗಳವರೆಗೆ ಗಾಳಿ ಶುದ್ಧವಾಗಿರಲಿದೆ.',
    },
    {
      en: 'A great stretch to be outside.',
      hi: 'बाहर समय बिताने का बढ़िया समय है।',
      kn: 'ಹೊರಗೆ ಸಮಯ ಕಳೆಯಲು ಉತ್ತಮ ಅವಧಿ.',
    },
    {
      en: 'Steady and clear for outdoor plans.',
      hi: 'बाहर की योजनाओं के लिए स्थिर और साफ़ हवा है।',
      kn: 'ಹೊರಗಿನ ಯೋಜನೆಗಳಿಗೆ ಸ್ಥಿರ ಮತ್ತು ಶುದ್ಧ ಗಾಳಿ ಇದೆ.',
    },
    {
      en: 'Staying crisp over the coming hours.',
      hi: 'आने वाले घंटों में हवा ताज़ी बनी रहेगी।',
      kn: 'ಮುಂದಿನ ಗಂಟೆಗಳಲ್ಲೂ ಗಾಳಿ ತಾಜಾವಾಗಿರಲಿದೆ.',
    },
  ],
  calmGoodNight: [
    {
      en: 'Holding clear through the night.',
      hi: 'रात भर हवा साफ़ रहने की उम्मीद है।',
      kn: 'ರಾತ್ರಿ ಪೂರ್ತಿ ಗಾಳಿ ಶುದ್ಧವಾಗಿರಲಿದೆ.',
    },
    {
      en: 'Good air to let in a night breeze.',
      hi: 'रात की ताज़ी हवा अंदर आने देने के लिए बढ़िया समय है।',
      kn: 'ರಾತ್ರಿಯ ತಾಜಾ ಗಾಳಿ ಒಳಗೆ ಬಿಡಲು ಉತ್ತಮ ಸಮಯ.',
    },
    {
      en: 'Staying crisp over the coming hours.',
      hi: 'आने वाले घंटों में हवा ताज़ी बनी रहेगी।',
      kn: 'ಮುಂದಿನ ಗಂಟೆಗಳಲ್ಲೂ ಗಾಳಿ ತಾಜಾವಾಗಿರಲಿದೆ.',
    },
  ],
  calmFairLight: [
    {
      en: 'Holding steady and comfortable.',
      hi: 'हवा स्थिर और आरामदायक बनी रहेगी।',
      kn: 'ಗಾಳಿ ಸ್ಥಿರ ಮತ್ತು ಹಿತಕರವಾಗಿರಲಿದೆ.',
    },
    {
      en: 'Easy enough for everyday plans.',
      hi: 'रोज़मर्रा के कामों के लिए ठीक है।',
      kn: 'ದೈನಂದಿನ ಯೋಜನೆಗಳಿಗೆ ಅನುಕೂಲವಾಗಿದೆ.',
    },
    {
      en: 'Steady conditions for the next few hours.',
      hi: 'अगले कुछ घंटों तक हालात स्थिर रहेंगे।',
      kn: 'ಮುಂದಿನ ಕೆಲವು ಗಂಟೆಗಳವರೆಗೆ ಸ್ಥಿತಿ ಸ್ಥಿರವಾಗಿರಲಿದೆ.',
    },
  ],
  calmFairBorder: [
    {
      en: 'Fine for most, though sensitive lungs may notice.',
      hi: 'ज़्यादातर के लिए ठीक, संवेदनशील लोगों को असर लग सकता है।',
      kn: 'ಹೆಚ್ಚಿನವರಿಗೆ ಸರಿ, ಆದರೆ ಸೂಕ್ಷ್ಮ ಶ್ವಾಸಕೋಶದವರಿಗೆ ಅನ್ನಿಸಬಹುದು.',
    },
    {
      en: 'Holding steady with a light haze.',
      hi: 'हवा स्थिर है, बस हल्की धुंध बनी रहेगी।',
      kn: 'ಗಾಳಿ ಸ್ಥಿರವಾಗಿದ್ದು ಸ್ವಲ್ಪ ಮಬ್ಬು ಇರಲಿದೆ.',
    },
    {
      en: 'Okay for most, though slightly hazy ahead.',
      hi: 'ज़्यादातर लोगों के लिए ठीक, आगे भी थोड़ी धुंध रहेगी।',
      kn: 'ಹೆಚ್ಚಿನವರಿಗೆ ಸರಿ, ಮುಂದೆಯೂ ಸ್ವಲ್ಪ ಮಬ್ಬಾಗಿರಲಿದೆ.',
    },
  ],
  calmElevated: [
    {
      en: 'Holding steady for the next few hours.',
      hi: 'अगले कुछ घंटों तक हवा ऐसी ही भारी रहेगी।',
      kn: 'ಮುಂದಿನ ಕೆಲವು ಗಂಟೆಗಳವರೆಗೆ ಗಾಳಿ ಹೀಗೇ ಇರಲಿದೆ.',
    },
    {
      en: 'Little change expected for now.',
      hi: 'फ़िलहाल ज़्यादा बदलाव की उम्मीद नहीं है।',
      kn: 'ಸದ್ಯಕ್ಕೆ ಹೆಚ್ಚಿನ ಬದಲಾವಣೆ ನಿರೀಕ್ಷೆಯಿಲ್ಲ.',
    },
    {
      en: 'Staying heavy for now.',
      hi: 'अभी हवा भारी बनी रहेगी।',
      kn: 'ಸದ್ಯಕ್ಕೆ ಗಾಳಿ ಭಾರವಾಗಿರಲಿದೆ.',
    },
  ],
  steadyGoodDay: [
    {
      en: 'A good time to be outside.',
      hi: 'बाहर निकलने का अच्छा समय है।',
      kn: 'ಹೊರಗೆ ಹೋಗಲು ಒಳ್ಳೆಯ ಸಮಯ.',
    },
    {
      en: 'Great air for a walk or run.',
      hi: 'टहलने या दौड़ने के लिए बढ़िया हवा है।',
      kn: 'ನಡಿಗೆ ಅಥವಾ ಓಟಕ್ಕೆ ಉತ್ತಮ ಗಾಳಿ.',
    },
    {
      en: 'Open the windows and enjoy it.',
      hi: 'खिड़कियाँ खोलकर ताज़ी हवा का आनंद लें।',
      kn: 'ಕಿಟಕಿಗಳನ್ನು ತೆರೆದು ತಾಜಾ ಗಾಳಿ ಆನಂದಿಸಿ.',
    },
  ],
  steadyGoodNight: [
    {
      en: 'Good air to let in some night air.',
      hi: 'रात की ताज़ी हवा अंदर आने देने का अच्छा समय है।',
      kn: 'ರಾತ್ರಿಯ ತಾಜಾ ಗಾಳಿ ಒಳಗೆ ಬಿಡಲು ಉತ್ತಮ ಸಮಯ.',
    },
    {
      en: 'Clear and easy tonight.',
      hi: 'आज रात हवा साफ़ और हल्की है।',
      kn: 'ಇಂದು ರಾತ್ರಿ ಗಾಳಿ ಶುದ್ಧ ಮತ್ತು ಹಗುರವಾಗಿದೆ.',
    },
    {
      en: 'Fresh enough to crack a window.',
      hi: 'खिड़की थोड़ी खोलने लायक ताज़ी हवा है।',
      kn: 'ಕಿಟಕಿ ಸ್ವಲ್ಪ ತೆರೆಯುವಷ್ಟು ತಾಜಾ ಗಾಳಿ ಇದೆ.',
    },
  ],
  steadyFairLight: [
    {
      en: 'Fine for most people.',
      hi: 'ज़्यादातर लोगों के लिए ठीक है।',
      kn: 'ಹೆಚ್ಚಿನವರಿಗೆ ಸರಿ.',
    },
    {
      en: 'Comfortable for everyday plans.',
      hi: 'रोज़मर्रा के बाहरी कामों के लिए आरामदायक है।',
      kn: 'ದೈನಂದಿನ ಹೊರಗಿನ ಯೋಜನೆಗಳಿಗೆ ಹಿತಕರವಾಗಿದೆ.',
    },
    {
      en: 'Easygoing enough for most plans.',
      hi: 'ज़्यादातर बाहरी कामों के लिए अनुकूल है।',
      kn: 'ಹೆಚ್ಚಿನ ಹೊರಗಿನ ಯೋಜನೆಗಳಿಗೆ ಸೂಕ್ತವಾಗಿದೆ.',
    },
  ],
  steadyFairBorder: [
    {
      en: 'Fine for most, though sensitive groups may feel it.',
      hi: 'ज़्यादातर के लिए ठीक, संवेदनशील लोगों को असर लग सकता है।',
      kn: 'ಹೆಚ್ಚಿನವರಿಗೆ ಸರಿ, ಆದರೆ ಸೂಕ್ಷ್ಮ ವರ್ಗದವರಿಗೆ ಅನ್ನಿಸಬಹುದು.',
    },
    {
      en: 'Okay for most, with a touch of haze.',
      hi: 'सामान्य कामकाज के लिए ठीक, पर हल्की धुंध है।',
      kn: 'ನಿಭಾಯಿಸಬಹುದು, ಆದರೆ ಸ್ವಲ್ಪ ಮಬ್ಬಿದೆ.',
    },
    {
      en: 'Easy does it if you are sensitive to haze.',
      hi: 'अगर आप धुंध से संवेदनशील हैं तो आराम से रहें।',
      kn: 'ಮಬ್ಬಿಗೆ ಸೂಕ್ಷ್ಮವಾಗಿದ್ದರೆ ಸ್ವಲ್ಪ ಎಚ್ಚರ ವಹಿಸಿ.',
    },
  ],
  pastSameAsNow: [
    {
      en: 'About the same as right now.',
      hi: 'अभी के लगभग बराबर थी।',
      kn: 'ಈಗಿನ ಮಟ್ಟಕ್ಕೆ ಬಹುತೇಕ ಸಮಾನವಾಗಿತ್ತು.',
    },
    {
      en: 'Close to what it reads right now.',
      hi: 'अभी के स्तर के काफ़ी करीब थी।',
      kn: 'ಈಗಿನ ಮಟ್ಟಕ್ಕೆ ಹತ್ತಿರವಿತ್ತು.',
    },
  ],
  pastBetterThanNow: [
    {
      en: 'Lighter than right now, before air turned heavier.',
      hi: 'अभी से हल्की थी, बाद में हवा भारी हो गई।',
      kn: 'ಈಗಿಗಿಂತ ಹಗುರವಾಗಿತ್ತು, ಆಮೇಲೆ ಗಾಳಿ ಭಾರವಾಯಿತು.',
    },
    {
      en: 'A little lighter than right now.',
      hi: 'अभी की तुलना में थोड़ी हल्की थी।',
      kn: 'ಈಗಿಗಿಂತ ಸ್ವಲ್ಪ ಹಗುರವಾಗಿತ್ತು.',
    },
  ],
  pastWorseThanNow: [
    {
      en: 'Heavier than right now, before easing up.',
      hi: 'अभी से भारी थी, बाद में थोड़ी हल्की हुई।',
      kn: 'ಈಗಿಗಿಂತ ಭಾರವಾಗಿತ್ತು, ನಂತರ ಸ್ವಲ್ಪ ತಗ್ಗಿತು.',
    },
    {
      en: 'Thicker than right now, before air settled.',
      hi: 'अभी से घनी थी, बाद में स्तर कुछ नीचे आया।',
      kn: 'ಈಗಿಗಿಂತ ದಟ್ಟವಾಗಿತ್ತು, ನಂತರ ಮಟ್ಟ ಸ್ವಲ್ಪ ಇಳಿಯಿತು.',
    },
  ],
  pastWorseCleared: [
    {
      en: 'Heavier than right now, before air cleared up.',
      hi: 'अभी से भारी थी, बाद में हवा साफ़ हो गई।',
      kn: 'ಈಗಿಗಿಂತ ಭಾರವಾಗಿತ್ತು, ಆಮೇಲೆ ಗಾಳಿ ಶುದ್ಧವಾಯಿತು.',
    },
    {
      en: 'Thicker than right now, before things cleared.',
      hi: 'अभी से ज़्यादा धुंध थी, बाद में खुल गई।',
      kn: 'ಈಗಿಗಿಂತ ಮಬ್ಬಾಗಿತ್ತು, ನಂತರ ತಿಳಿಯಾಯಿತು.',
    },
  ],
  pastDriverPm25: [
    {
      en: 'PM2.5 drove most of the haze.',
      hi: 'ज़्यादातर धुंध PM2.5 की वजह से थी।',
      kn: 'ಬಹುಪಾಲು ಮಬ್ಬಿಗೆ PM2.5 ಕಾರಣವಾಗಿತ್ತು.',
    },
    {
      en: 'Fine particles made up most of the haze.',
      hi: 'बारीक कणों से ज़्यादा धुंध बनी थी।',
      kn: 'ಸೂಕ್ಷ್ಮ ಕಣಗಳು ಮಬ್ಬಿಗೆ ಮುಖ್ಯ ಕಾರಣವಾಗಿದ್ದವು.',
    },
  ],
  pastDriverPm10: [
    {
      en: 'Dust drove most of the reading.',
      hi: 'धूल से स्तर सबसे ज़्यादा बढ़ा था।',
      kn: 'ಧೂಳಿನಿಂದ ಮಟ್ಟ ಹೆಚ್ಚಾಗಿತ್ತು.',
    },
    {
      en: 'Coarse dust kept the air heavy.',
      hi: 'मोटी धूल ने हवा को भारी रखा था।',
      kn: 'ದಟ್ಟ ಧೂಳು ಗಾಳಿಯನ್ನು ಭಾರವಾಗಿಟ್ಟಿತ್ತು.',
    },
  ],
  pastDriverO3: [
    {
      en: 'Ozone was the main driver.',
      hi: 'मुख्य कारण ओज़ोन थी।',
      kn: 'ಓಝೋನ್ ಮುಖ್ಯ ಕಾರಣವಾಗಿತ್ತು.',
    },
    {
      en: 'Ground ozone pushed levels up.',
      hi: 'ज़मीनी ओज़ोन ने स्तर बढ़ाया था।',
      kn: 'ನೆಲಮಟ್ಟದ ಓಝೋನ್ ಮಟ್ಟವನ್ನು ಹೆಚ್ಚಿಸಿತ್ತು.',
    },
  ],
  pastDriverNo2: [
    {
      en: 'Traffic exhaust drove most of the haze.',
      hi: 'ट्रैफ़िक के धुएँ से ज़्यादा धुंध थी।',
      kn: 'ವಾಹನಗಳ ಹೊಗೆ ಮುಖ್ಯ ಕಾರಣವಾಗಿತ್ತು.',
    },
    {
      en: 'Street emissions weighed on the air.',
      hi: 'सड़कों के धुएँ ने हवा भारी की थी।',
      kn: 'ರಸ್ತೆ ಹೊಗೆ ಗಾಳಿಯನ್ನು ಭಾರವಾಗಿಸಿತ್ತು.',
    },
  ],
  pastMomentumClearing: [
    {
      en: 'Conditions had been easing since earlier.',
      hi: 'उससे पहले से हवा हल्की हो रही थी।',
      kn: 'ಅದಕ್ಕೆ ಮೊದಲಿನಿಂದ ಗಾಳಿ ಹಗುರವಾಗುತ್ತಿತ್ತು.',
    },
    {
      en: 'Air had started lightening up.',
      hi: 'हवा थोड़ी हल्की होने लगी थी।',
      kn: 'ಗಾಳಿ ಸ್ವಲ್ಪ ಹಗುರವಾಗಲು ಶುರುವಾಗಿತ್ತು.',
    },
  ],
  pastMomentumBuilding: [
    {
      en: 'Levels had been climbing since earlier.',
      hi: 'उससे पहले से स्तर बढ़ रहा था।',
      kn: 'ಅದಕ್ಕೆ ಮೊದಲಿನಿಂದ ಮಟ್ಟ ಏರುತ್ತಿತ್ತು.',
    },
    {
      en: 'Haze had been building from earlier.',
      hi: 'पहले से धुंध धीरे-धीरे बढ़ रही थी।',
      kn: 'ಮೊದಲಿನಿಂದಲೇ ಮಬ್ಬು ನಿಧಾನವಾಗಿ ಹೆಚ್ಚುತ್ತಿತ್ತು.',
    },
  ],
  pastSteadyHold: [
    {
      en: 'Conditions stayed fairly steady around then.',
      hi: 'उस समय हालात लगभग स्थिर रहे थे।',
      kn: 'ಆ ಸಮಯದಲ್ಲಿ ಸ್ಥಿತಿ ಬಹುತೇಕ ಸ್ಥಿರವಾಗಿತ್ತು.',
    },
    {
      en: 'Little change across those earlier hours.',
      hi: 'पिछले कुछ घंटों में ख़ास बदलाव नहीं था।',
      kn: 'ಆ ಹಿಂದಿನ ಗಂಟೆಗಳಲ್ಲಿ ಹೆಚ್ಚು ಬದಲಾವಣೆ ಇರಲಿಲ್ಲ.',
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
      kn: 'ಕಿಟಕಿ ಮುಚ್ಚಿ, ಸೂಕ್ಷ್ಮವಾಗಿದ್ದರೆ ಹೊರಗಿನ ದೀರ್ಘ ವ್ಯಾಯಾಮ ಕಡಿಮೆ ಮಾಡಿ.',
    },
    {
      en: 'Fine haze reaches deep. Pace yourself outdoors if you have asthma.',
      hi: 'बारीक धुंध गहराई तक जाती है। दमा हो तो बाहर आराम से रहें।',
      kn: 'ಸೂಕ್ಷ್ಮ ಮಬ್ಬು ಆಳಕ್ಕೆ ತಲುಪುತ್ತದೆ. ಅಸ್ತಮಾ ಇದ್ದರೆ ಹೊರಗೆ ನಿಧಾನವಾಗಿರಿ.',
    },
  ],
  sensitivePm10: [
    {
      en: 'Dust can bother airways. Shut windows and keep outdoor effort short.',
      hi: 'धूल साँस में जलन कर सकती है। खिड़कियाँ बंद रखें और बाहर कम समय बिताएँ।',
      kn: 'ಧೂಳು ಉಸಿರಾಟಕ್ಕೆ ಕಿರಿಕಿರಿ ತರಬಹುದು. ಕಿಟಕಿ ಮುಚ್ಚಿ, ಹೊರಗಿನ ಶ್ರಮ ಕಡಿಮೆ ಮಾಡಿ.',
    },
    {
      en: 'Keep windows closed against the dust and take exercise easier outside.',
      hi: 'धूल से बचने के लिए खिड़कियाँ बंद रखें और बाहर मेहनत हल्की रखें।',
      kn: 'ಧೂಳು ತಡೆಯಲು ಕಿಟಕಿ ಮುಚ್ಚಿ, ಹೊರಗಿನ ವ್ಯಾಯಾಮ ಹಗುರವಾಗಿರಲಿ.',
    },
  ],
  sensitiveO3: [
    {
      en: 'Ozone is much lower indoors. Ease hard outdoor workouts or move inside.',
      hi: 'अंदर ओज़ोन काफ़ी कम होती है। बाहर भारी कसरत कम करें या अंदर करें।',
      kn: 'ಒಳಗೆ ಓಝೋನ್ ತುಂಬಾ ಕಡಿಮೆ. ಕಠಿಣ ವ್ಯಾಯಾಮವನ್ನು ಒಳಗೆ ಮಾಡಿ.',
    },
    {
      en: 'Keep windows shut and dial back hard exercise while ozone is high.',
      hi: 'ओज़ोन ज़्यादा रहने तक खिड़कियाँ बंद रखें और तेज़ कसरत कम करें।',
      kn: 'ಓಝೋನ್ ಹೆಚ್ಚಿರುವವರೆಗೆ ಕಿಟಕಿ ಮುಚ್ಚಿ, ತೀವ್ರ ವ್ಯಾಯಾಮ ಕಡಿಮೆ ಮಾಡಿ.',
    },
  ],
  sensitiveNo2: [
    {
      en: 'Step away from busy roads and take outdoor effort easier if sensitive.',
      hi: 'व्यस्त सड़कों से दूर रहें और संवेदनशील हों तो बाहर मेहनत हल्की रखें।',
      kn: 'ಜನನಿಬಿಡ ರಸ್ತೆಗಳಿಂದ ದೂರವಿರಿ, ಸೂಕ್ಷ್ಮವಾಗಿದ್ದರೆ ಹೊರಗಿನ ಶ್ರಮ ಕಡಿಮೆ ಮಾಡಿ.',
    },
    {
      en: 'Keep street-facing windows shut and pace yourself outside.',
      hi: 'सड़क की ओर की खिड़कियाँ बंद रखें और बाहर आराम से चलें।',
      kn: 'ರಸ್ತೆ ಮುಖದ ಕಿಟಕಿ ಮುಚ್ಚಿ, ಹೊರಗೆ ನಿಧಾನವಾಗಿರಿ.',
    },
  ],
  sensitiveGeneral: [
    {
      en: 'Kids, older adults, and anyone with asthma should take outdoor effort easy.',
      hi: 'बच्चे, बुज़ुर्ग और दमा के मरीज़ बाहर मेहनत कम रखें।',
      kn: 'ಮಕ್ಕಳು, ಹಿರಿಯರು ಮತ್ತು ಅಸ್ತಮಾ ಇರುವವರು ಹೊರಗಿನ ಶ್ರಮ ಕಡಿಮೆ ಮಾಡಿ.',
    },
    {
      en: 'Keep windows shut and ease up on hard outdoor workouts if sensitive.',
      hi: 'खिड़कियाँ बंद रखें और संवेदनशील हों तो भारी कसरत हल्की रखें।',
      kn: 'ಕಿಟಕಿ ಮುಚ್ಚಿ, ಸೂಕ್ಷ್ಮವಾಗಿದ್ದರೆ ಹೊರಗಿನ ತೀವ್ರ ವ್ಯಾಯಾಮ ಕಡಿಮೆ ಮಾಡಿ.',
    },
  ],
  unhealthyPm25: [
    {
      en: 'Skip hard outdoor workouts, shut windows, and wear an N95 outside.',
      hi: 'बाहर भारी कसरत टालें, खिड़कियाँ बंद रखें और बाहर N95 मास्क पहनें।',
      kn: 'ಹೊರಗಿನ ತೀವ್ರ ವ್ಯಾಯಾಮ ತಪ್ಪಿಸಿ, ಕಿಟಕಿ ಮುಚ್ಚಿ, ಹೊರಗೆ N95 ಧರಿಸಿ.',
    },
    {
      en: 'Keep windows closed and use a snug N95 if you head out.',
      hi: 'खिड़कियाँ बंद रखें और बाहर जाने पर सही फिटिंग वाला N95 पहनें।',
      kn: 'ಕಿಟಕಿ ಮುಚ್ಚಿ, ಹೊರಗೆ ಹೋದರೆ ಸರಿಯಾಗಿ ಹೊಂದುವ N95 ಬಳಸಿ.',
    },
  ],
  unhealthyPm10: [
    {
      en: 'Move workouts indoors, shut windows, and wear an N95 in the dust.',
      hi: 'कसरत अंदर करें, खिड़कियाँ बंद रखें और धूल में N95 मास्क पहनें।',
      kn: 'ವ್ಯಾಯಾಮ ಒಳಗೆ ಮಾಡಿ, ಕಿಟಕಿ ಮುಚ್ಚಿ, ಧೂಳಿನಲ್ಲಿ N95 ಧರಿಸಿ.',
    },
    {
      en: 'Skip heavy outdoor effort and wear a mask if you must go out.',
      hi: 'बाहर भारी मेहनत टालें और निकलना पड़े तो मास्क पहनें।',
      kn: 'ಹೊರಗಿನ ಭಾರೀ ಶ್ರಮ ತಪ್ಪಿಸಿ, ಹೊರಗೆ ಹೋಗಲೇಬೇಕಾದರೆ ಮಾಸ್ಕ್ ಧರಿಸಿ.',
    },
  ],
  unhealthyO3: [
    {
      en: 'Move workouts inside and shut windows, since ozone drops fast indoors.',
      hi: 'कसरत अंदर करें और खिड़कियाँ बंद रखें, अंदर ओज़ोन जल्दी घटती है।',
      kn: 'ವ್ಯಾಯಾಮ ಒಳಗೆ ಮಾಡಿ, ಕಿಟಕಿ ಮುಚ್ಚಿ. ಒಳಗೆ ಓಝೋನ್ ಬೇಗ ಇಳಿಯುತ್ತದೆ.',
    },
    {
      en: 'Skip outdoor exercise while ozone stays high, and keep windows closed.',
      hi: 'ओज़ोन ज़्यादा रहने तक बाहर कसरत न करें और खिड़कियाँ बंद रखें।',
      kn: 'ಓಝೋನ್ ಹೆಚ್ಚಿರುವಾಗ ಹೊರಗಿನ ವ್ಯಾಯಾಮ ತಪ್ಪಿಸಿ, ಕಿಟಕಿ ಮುಚ್ಚಿ.',
    },
  ],
  unhealthyNo2: [
    {
      en: 'Avoid workouts near main roads, shut windows, and wear an N95 outside.',
      hi: 'मुख्य सड़कों के पास कसरत न करें, खिड़कियाँ बंद रखें और N95 पहनें।',
      kn: 'ಮುಖ್ಯ ರಸ್ತೆಗಳ ಬಳಿ ವ್ಯಾಯಾಮ ತಪ್ಪಿಸಿ, ಕಿಟಕಿ ಮುಚ್ಚಿ, N95 ಧರಿಸಿ.',
    },
    {
      en: 'Skip outdoor exercise and keep street-facing windows closed.',
      hi: 'बाहर कसरत टालें और सड़क की ओर की खिड़कियाँ बंद रखें।',
      kn: 'ಹೊರಗಿನ ವ್ಯಾಯಾಮ ತಪ್ಪಿಸಿ, ರಸ್ತೆ ಕಡೆಯ ಕಿಟಕಿ ಮುಚ್ಚಿ.',
    },
  ],
  unhealthyGeneral: [
    {
      en: 'Cut back on outdoor workouts, shut windows, and wear an N95 outside.',
      hi: 'बाहर की कसरत कम करें, खिड़कियाँ बंद रखें और बाहर N95 पहनें।',
      kn: 'ಹೊರಗಿನ ವ್ಯಾಯಾಮ ಕಡಿಮೆ ಮಾಡಿ, ಕಿಟಕಿ ಮುಚ್ಚಿ, ಹೊರಗೆ N95 ಧರಿಸಿ.',
    },
    {
      en: 'Move exercise indoors, close windows, and use an N95 on busy streets.',
      hi: 'कसरत अंदर करें, खिड़कियाँ बंद रखें और भीड़-भाड़ में N95 पहनें।',
      kn: 'ವ್ಯಾಯಾಮ ಒಳಗೆ ಮಾಡಿ, ಕಿಟಕಿ ಮುಚ್ಚಿ, ಜನನಿಬಿಡ ರಸ್ತೆಗಳಲ್ಲಿ N95 ಬಳಸಿ.',
    },
  ],
  veryUnhealthy: [
    {
      en: 'Avoid outdoor activity, shut windows, and wear an N95 if you go out.',
      hi: 'बाहर की गतिविधि टालें, खिड़कियाँ बंद रखें और निकलने पर N95 पहनें।',
      kn: 'ಹೊರಗಿನ ಚಟುವಟಿಕೆ ತಪ್ಪಿಸಿ, ಕಿಟಕಿ ಮುಚ್ಚಿ, ಹೊರಗೆ ಹೋದರೆ N95 ಧರಿಸಿ.',
    },
    {
      en: 'Stay inside as much as you can, seal windows, and use an N95 outside.',
      hi: 'जितना हो सके अंदर रहें, खिड़कियाँ बंद रखें और बाहर N95 पहनें।',
      kn: 'ಸಾಧ್ಯವಾದಷ್ಟು ಒಳಗೇ ಇರಿ, ಕಿಟಕಿ ಮುಚ್ಚಿ, ಹೊರಗೆ N95 ಬಳಸಿ.',
    },
  ],
  hazardous: [
    {
      en: 'Stay indoors, keep windows tightly shut, and avoid all outdoor effort.',
      hi: 'घर के अंदर रहें, खिड़कियाँ बंद रखें और बाहर कोई मेहनत न करें।',
      kn: 'ಮನೆಯೊಳಗೇ ಇರಿ, ಕಿಟಕಿ ಬಿಗಿಯಾಗಿ ಮುಚ್ಚಿ, ಹೊರಗೆ ಯಾವುದೇ ಶ್ರಮ ಬೇಡ.',
    },
    {
      en: 'Keep windows sealed and wear a snug N95 only for essential trips.',
      hi: 'खिड़कियाँ बंद रखें और बेहद ज़रूरी होने पर ही सही फिटिंग वाला N95 पहनें।',
      kn: 'ಕಿಟಕಿ ಮುಚ್ಚಿ ಒಳಗೇ ಇರಿ; ಅನಿವಾರ್ಯವಾದರೆ ಮಾತ್ರ N95 ಧರಿಸಿ ಹೊರಗೆ ಹೋಗಿ.',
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
