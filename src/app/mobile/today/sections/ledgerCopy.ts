/** Variant A (Ledger) copy: en + hi for every key. The window sentence keeps {time} so each language can place the hours where its grammar wants them. */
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
  },
  phRange: { en: '{a} to {b}', hi: '{a} से {b} के बीच' },
  phNow: { en: 'now, until {b}', hi: 'अभी से {b} तक' },
  phTomorrow: {
    en: 'tomorrow, {a} to {b}',
    hi: 'कल {a} से {b} के बीच',
  },
  none: {
    en: 'No clear best time ahead',
    hi: 'आगे कोई खास बेहतर समय नहीं',
  },
  // Under the window when it barely beats a typical hour, or the hour right now.
  flat: {
    en: 'Only a little cleaner than other hours',
    hi: 'बाकी घंटों से बस थोड़ी साफ़',
  },
  nearNow: {
    en: 'Only a little better than now',
    hi: 'अभी से बस थोड़ा ही बेहतर',
  },

  // The ledger.
  ledger: { en: 'In the air now', hi: 'अभी हवा में क्या है' },
  driver: { en: 'Main driver', hi: 'मुख्य कारण' },
  noReading: { en: 'No reading', hi: 'रीडिंग नहीं है' },
  noReadings: {
    en: 'No pollutant readings right now.',
    hi: 'अभी कोई प्रदूषक रीडिंग उपलब्ध नहीं है।',
  },
  pm25: { en: 'Fine particles', hi: 'बारीक कण' },
  pm10: { en: 'Dust', hi: 'धूल और मोटे कण' },
  no2: {
    en: 'Traffic fumes',
    hi: 'वाहनों से निकलने वाली गैस',
  },
  o3: { en: 'Ground-level ozone', hi: 'ज़मीनी स्तर की ओज़ोन' },

  // The chart's range switch ("Today" reuses an existing string).
  rangeLabel: { en: 'Chart range', hi: 'चार्ट की अवधि' },
  range3d: { en: '3 days', hi: '3 दिन' },

  // Pollutant status words (by share of the guide value).
  lvLow: { en: 'Low', hi: 'कम' },
  lvModerate: { en: 'Moderate', hi: 'मध्यम' },
  lvHigh: { en: 'High', hi: 'ज़्यादा' },
  lvVeryHigh: { en: 'Very high', hi: 'बहुत ज़्यादा' },
  lvExtreme: { en: 'Extreme', hi: 'अत्यधिक' },
  bestEmpty: {
    en: 'No clear best time left today.',
    hi: 'आज अब कोई खास बेहतर समय नहीं बचा।',
  },

  // One grey sentence under each section title.
  chartLine: {
    en: 'Now to tomorrow night: averaging AQI {avg}, highest {peak} on {day} at {time}.',
    hi: 'अभी से कल रात तक: औसत AQI {avg}, सबसे ऊँचा {peak}, {day} को {time} पर।',
  },
  // The Trends hero headline, one short sentence per band of the 3-day average.
  heroB0: { en: 'Clean air ahead', hi: 'आगे साफ़ हवा' },
  heroB1: { en: 'Moderate air ahead', hi: 'आगे मध्यम हवा' },
  heroB2: {
    en: 'Rough on sensitive lungs',
    hi: 'संवेदनशील फेफड़ों के लिए भारी',
  },
  heroB3: {
    en: 'Unhealthy air ahead',
    hi: 'आगे अस्वस्थ हवा',
  },
  heroB4: {
    en: 'Very unhealthy air ahead',
    hi: 'आगे बहुत अस्वस्थ हवा',
  },
  heroB5: {
    en: 'Hazardous air ahead',
    hi: 'आगे खतरनाक हवा',
  },
  bestLine: {
    en: 'The cleanest stretch left today, AQI {n} on average.',
    hi: 'आज बचा सबसे साफ़ समय, औसत AQI {n}।',
  },
  weekBest: {
    en: 'Cleanest on {best}, highest on {worst}.',
    hi: 'सबसे साफ़ {best} को, सबसे ऊँचा {worst} को।',
  },
  weekOver1: {
    en: '1 of {total} days was over 100.',
    hi: '{total} में से 1 दिन 100 से ऊपर रहा।',
  },
  weekOverN: {
    en: '{n} of {total} days were over 100.',
    hi: '{total} में से {n} दिन 100 से ऊपर रहे।',
  },
  howMeasured: {
    en: 'How this is measured',
    hi: 'यह कैसे मापा जाता है',
  },
  airLine: {
    en: 'Highest against the guide: {name}.',
    hi: 'मानक के मुकाबले सबसे ऊँचा: {name}।',
  },
  airLow: {
    en: 'All four are low right now.',
    hi: 'अभी चारों कम हैं।',
  },
};
