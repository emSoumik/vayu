/** Variant A (Ledger) copy: en + hi + kn for every key. The window sentence keeps {time} so each language can place the hours where its grammar wants them. */
import type { CopyTable } from '../../copy';

export type LedgerKey =
  | 'best'
  | 'phRange'
  | 'phNow'
  | 'phTomorrow'
  | 'none'
  | 'flat'
  | 'nearNow'
  | 'ledger'
  | 'driver'
  | 'noReading'
  | 'noReadings'
  | 'pm25'
  | 'pm10'
  | 'no2'
  | 'o3'
  | 'rangeLabel'
  | 'range3d'
  | 'lvLow'
  | 'lvModerate'
  | 'lvHigh'
  | 'lvVeryHigh'
  | 'lvExtreme'
  | 'bestEmpty'
  | 'chartLine'
  | 'heroB0'
  | 'heroB1'
  | 'heroB2'
  | 'heroB3'
  | 'heroB4'
  | 'heroB5'
  | 'bestLine'
  | 'weekBest'
  | 'weekOver1'
  | 'weekOverN'
  | 'howMeasured'
  | 'airLine'
  | 'airLow';

export const LEDGER_COPY: CopyTable<LedgerKey> = {
  // The pull-line: "Cleanest 7 to 9 pm". {time} is one of the three phrases below.
  best: {
    en: 'Cleanest {time}',
    hi: 'सबसे साफ़ हवा {time}',
    kn: 'ಅತ್ಯಂತ ಶುದ್ಧ ಗಾಳಿ {time}',
  },
  phRange: { en: '{a} to {b}', hi: '{a} से {b} के बीच', kn: '{a} ರಿಂದ {b} ರವರೆಗೆ' },
  phNow: { en: 'now, until {b}', hi: 'अभी से {b} तक', kn: 'ಈಗಿನಿಂದ {b} ರವರೆಗೆ' },
  phTomorrow: {
    en: 'tomorrow, {a} to {b}',
    hi: 'कल {a} से {b} के बीच',
    kn: 'ನಾಳೆ {a} ರಿಂದ {b} ರವರೆಗೆ',
  },
  none: {
    en: 'No clear best time ahead',
    hi: 'आगे कोई खास बेहतर समय नहीं',
    kn: 'ಮುಂದೆ ವಿಶೇಷ ಉತ್ತಮ ಸಮಯ ಇಲ್ಲ',
  },
  // Under the window when it barely beats a typical hour, or the hour right now.
  flat: {
    en: 'Little difference through the day',
    hi: 'दिन भर में ज़्यादा फ़र्क नहीं',
    kn: 'ದಿನವಿಡೀ ಹೆಚ್ಚು ವ್ಯತ್ಯಾಸವಿಲ್ಲ',
  },
  nearNow: {
    en: 'Only a little better than now',
    hi: 'अभी से बस थोड़ा ही बेहतर',
    kn: 'ಈಗಿಗಿಂತ ಸ್ವಲ್ಪ ಮಾತ್ರ ಉತ್ತಮ',
  },

  // The ledger.
  ledger: { en: 'In the air now', hi: 'अभी हवा में क्या है', kn: 'ಈಗ ಗಾಳಿಯಲ್ಲಿ ಏನಿದೆ' },
  driver: { en: 'Main driver', hi: 'मुख्य कारण', kn: 'ಮುಖ್ಯ ಕಾರಣ' },
  noReading: { en: 'No reading', hi: 'रीडिंग नहीं है', kn: 'ರೀಡಿಂಗ್ ಇಲ್ಲ' },
  noReadings: {
    en: 'No pollutant readings right now.',
    hi: 'अभी कोई प्रदूषक रीडिंग उपलब्ध नहीं है।',
    kn: 'ಈಗ ಯಾವುದೇ ಮಾಲಿನ್ಯಕಾರಕ ರೀಡಿಂಗ್ ಲಭ್ಯವಿಲ್ಲ.',
  },
  pm25: { en: 'Fine particles', hi: 'बारीक कण', kn: 'ಸೂಕ್ಷ್ಮ ಕಣಗಳು' },
  pm10: { en: 'Dust', hi: 'धूल और मोटे कण', kn: 'ಧೂಳು ಮತ್ತು ದಪ್ಪ ಕಣಗಳು' },
  no2: {
    en: 'Traffic fumes',
    hi: 'वाहनों से निकलने वाली गैस',
    kn: 'ವಾಹನಗಳಿಂದ ಬರುವ ಅನಿಲ',
  },
  o3: { en: 'Ground-level ozone', hi: 'ज़मीनी स्तर की ओज़ोन', kn: 'ನೆಲಮಟ್ಟದ ಓಝೋನ್' },

  // The chart's range switch ("Today" reuses an existing string).
  rangeLabel: { en: 'Chart range', hi: 'चार्ट की अवधि', kn: 'ಚಾರ್ಟ್ ಅವಧಿ' },
  range3d: { en: '3 days', hi: '3 दिन', kn: '3 ದಿನ' },

  // Pollutant status words (by share of the guide value).
  lvLow: { en: 'Low', hi: 'कम', kn: 'ಕಡಿಮೆ' },
  lvModerate: { en: 'Moderate', hi: 'मध्यम', kn: 'ಮಧ್ಯಮ' },
  lvHigh: { en: 'High', hi: 'ज़्यादा', kn: 'ಹೆಚ್ಚು' },
  lvVeryHigh: { en: 'Very high', hi: 'बहुत ज़्यादा', kn: 'ತುಂಬಾ ಹೆಚ್ಚು' },
  lvExtreme: { en: 'Extreme', hi: 'अत्यधिक', kn: 'ಅತಿ ಹೆಚ್ಚು' },
  bestEmpty: {
    en: 'No clear best time left today.',
    hi: 'आज अब कोई खास बेहतर समय नहीं बचा।',
    kn: 'ಇಂದು ಇನ್ನು ವಿಶೇಷ ಉತ್ತಮ ಸಮಯ ಉಳಿದಿಲ್ಲ.',
  },

  // One grey sentence under each section title.
  chartLine: {
    en: 'Over the next 3 days: averaging AQI {avg}, highest at {peak} on {day} at {time}.',
    hi: 'अगले 3 दिन: औसत AQI {avg}, सबसे ऊँचा {peak}, {day} को {time} पर।',
    kn: 'ಮುಂದಿನ 3 ದಿನ: ಸರಾಸರಿ AQI {avg}, ಅತಿ ಹೆಚ್ಚು {peak}, {day} {time}ಕ್ಕೆ.',
  },
  // The Trends hero headline, one short sentence per band of the 3-day average.
  heroB0: { en: 'Clean air ahead', hi: 'आगे साफ़ हवा', kn: 'ಮುಂದೆ ಶುದ್ಧ ಗಾಳಿ' },
  heroB1: { en: 'Moderate air ahead', hi: 'आगे मध्यम हवा', kn: 'ಮುಂದೆ ಮಧ್ಯಮ ಗಾಳಿ' },
  heroB2: {
    en: 'Rough on sensitive lungs',
    hi: 'संवेदनशील फेफड़ों के लिए भारी',
    kn: 'ಸೂಕ್ಷ್ಮ ಶ್ವಾಸಕೋಶಕ್ಕೆ ಕಷ್ಟ',
  },
  heroB3: {
    en: 'Unhealthy air ahead',
    hi: 'आगे अस्वस्थ हवा',
    kn: 'ಮುಂದೆ ಅನಾರೋಗ್ಯಕರ ಗಾಳಿ',
  },
  heroB4: {
    en: 'Very unhealthy air ahead',
    hi: 'आगे बहुत अस्वस्थ हवा',
    kn: 'ಮುಂದೆ ತುಂಬಾ ಅನಾರೋಗ್ಯಕರ ಗಾಳಿ',
  },
  heroB5: {
    en: 'Hazardous air ahead',
    hi: 'आगे खतरनाक हवा',
    kn: 'ಮುಂದೆ ಅಪಾಯಕಾರಿ ಗಾಳಿ',
  },
  bestLine: {
    en: 'The cleanest stretch left today, AQI {n} on average.',
    hi: 'आज बचा सबसे साफ़ समय, औसत AQI {n}।',
    kn: 'ಇಂದು ಉಳಿದಿರುವ ಅತ್ಯಂತ ಶುದ್ಧ ಸಮಯ, ಸರಾಸರಿ AQI {n}.',
  },
  weekBest: {
    en: 'Cleanest on {best}, highest on {worst}.',
    hi: 'सबसे साफ़ {best} को, सबसे ऊँचा {worst} को।',
    kn: 'ಅತ್ಯಂತ ಶುದ್ಧ {best}, ಅತಿ ಹೆಚ್ಚು {worst}.',
  },
  weekOver1: {
    en: '1 of {total} days was over 100.',
    hi: '{total} में से 1 दिन 100 से ऊपर रहा।',
    kn: '{total} ದಿನಗಳಲ್ಲಿ 1 ದಿನ 100 ಮೀರಿತ್ತು.',
  },
  weekOverN: {
    en: '{n} of {total} days were over 100.',
    hi: '{total} में से {n} दिन 100 से ऊपर रहे।',
    kn: '{total} ದಿನಗಳಲ್ಲಿ {n} ದಿನ 100 ಮೀರಿದ್ದವು.',
  },
  howMeasured: {
    en: 'How this is measured',
    hi: 'यह कैसे मापा जाता है',
    kn: 'ಇದನ್ನು ಹೇಗೆ ಅಳೆಯಲಾಗುತ್ತದೆ',
  },
  airLine: {
    en: 'Highest against the guide: {name}.',
    hi: 'मानक के मुकाबले सबसे ऊँचा: {name}।',
    kn: 'ಮಾರ್ಗಸೂಚಿಗೆ ಹೋಲಿಸಿದರೆ ಅತಿ ಹೆಚ್ಚು: {name}.',
  },
  airLow: {
    en: 'All four are low right now.',
    hi: 'अभी चारों कम हैं।',
    kn: 'ಈಗ ನಾಲ್ಕೂ ಕಡಿಮೆ ಇವೆ.',
  },
};
