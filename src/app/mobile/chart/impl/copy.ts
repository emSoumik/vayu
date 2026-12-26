/** Chart copy that is not in i18n/strings.ts. Every key has en + hi. Existing keys (now, peak, tabToday, aqi* labels, dayUnavailable) come from useI18n. */
import type { CopyTable } from '../../copy';

export type ChartKey =
  | 'range3d'
  | 'rangeLabel'
  | 'metricLabel'
  | 'chartLabel'
  | 'forecast'
  | 'low'
  | 'average'
  | 'best'
  | 'mainly'
  | 'overGuide'
  | 'underGuide'
  | 'noPollutants'
  | 'noData'
  | 'sparse'
  | 'hint'
  | 'forecastAria'
  | 'summary'
  | 'summaryNoBest'
  | 'guideUnit';

export const CHART_COPY: CopyTable<ChartKey> = {
  range3d: { en: '3 days', hi: '3 दिन' },
  rangeLabel: { en: 'Chart range', hi: 'चार्ट की अवधि' },
  metricLabel: { en: 'What to show', hi: 'क्या दिखाएँ' },
  chartLabel: {
    en: 'Air quality over time',
    hi: 'समय के साथ वायु गुणवत्ता',
  },
  forecast: { en: 'Forecast', hi: 'पूर्वानुमान' },
  low: { en: 'Lowest', hi: 'सबसे कम' },
  average: { en: 'Average', hi: 'औसत' },
  best: { en: 'Best {t}', hi: 'सबसे अच्छा {t}' },
  mainly: { en: 'Mainly {pol}', hi: 'मुख्यतः {pol}' },
  overGuide: {
    en: '{x}× the guide',
    hi: 'मानक का {x} गुना',
  },
  underGuide: {
    en: '{x}% of the guide',
    hi: 'मानक का {x}%',
  },
  noPollutants: {
    en: 'No pollutant detail for this hour',
    hi: 'इस घंटे का प्रदूषक विवरण उपलब्ध नहीं',
  },
  noData: {
    en: 'No data for this hour',
    hi: 'इस घंटे का डेटा नहीं है',
  },
  sparse: {
    en: 'Not enough hourly data to draw this yet.',
    hi: 'इसे बनाने के लिए अभी पर्याप्त घंटे-वार डेटा नहीं है।',
  },
  hint: {
    en: 'Touch and hold the chart to see why',
    hi: 'कारण देखने के लिए चार्ट को दबाकर रखें',
  },
  forecastAria: { en: 'forecast', hi: 'पूर्वानुमान' },
  summary: {
    en: 'Average {avg}. Peak {peak} at {peakAt}. Lowest {low} at {lowAt}. Best time to go out {best}.',
    hi: 'औसत {avg}। सबसे ऊँचा {peak}, {peakAt} पर। सबसे कम {low}, {lowAt} पर। बाहर जाने का सबसे अच्छा समय {best}।',
  },
  summaryNoBest: {
    en: 'Average {avg}. Peak {peak} at {peakAt}. Lowest {low} at {lowAt}.',
    hi: 'औसत {avg}। सबसे ऊँचा {peak}, {peakAt} पर। सबसे कम {low}, {lowAt} पर।',
  },
  guideUnit: { en: 'µg/m³', hi: 'µg/m³' },
};
