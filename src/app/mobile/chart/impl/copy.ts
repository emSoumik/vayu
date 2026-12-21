/** Chart copy that is not in i18n/strings.ts. Every key has en + hi + kn. Existing keys (now, peak, tabToday, aqi* labels, dayUnavailable) come from useI18n. */
import type { CopyTable } from '../../copy';

export type ChartKey =
  | 'range3d'
  | 'rangeLabel'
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
  range3d: { en: '3 days', hi: '3 दिन', kn: '3 ದಿನ' },
  rangeLabel: { en: 'Chart range', hi: 'चार्ट की अवधि', kn: 'ಚಾರ್ಟ್ ಅವಧಿ' },
  chartLabel: {
    en: 'Air quality over time',
    hi: 'समय के साथ वायु गुणवत्ता',
    kn: 'ಸಮಯದೊಂದಿಗೆ ಗಾಳಿಯ ಗುಣಮಟ್ಟ',
  },
  forecast: { en: 'Forecast', hi: 'पूर्वानुमान', kn: 'ಮುನ್ಸೂಚನೆ' },
  low: { en: 'Lowest', hi: 'सबसे कम', kn: 'ಕನಿಷ್ಠ' },
  average: { en: 'Average', hi: 'औसत', kn: 'ಸರಾಸರಿ' },
  best: { en: 'Best {t}', hi: 'सबसे अच्छा {t}', kn: 'ಉತ್ತಮ {t}' },
  mainly: { en: 'Mainly {pol}', hi: 'मुख्यतः {pol}', kn: 'ಮುಖ್ಯವಾಗಿ {pol}' },
  overGuide: {
    en: '{x}× the guide',
    hi: 'मानक का {x} गुना',
    kn: 'ಮಾರ್ಗಸೂಚಿಯ {x} ಪಟ್ಟು',
  },
  underGuide: {
    en: '{x}% of the guide',
    hi: 'मानक का {x}%',
    kn: 'ಮಾರ್ಗಸೂಚಿಯ {x}%',
  },
  noPollutants: {
    en: 'No pollutant detail for this hour',
    hi: 'इस घंटे का प्रदूषक विवरण उपलब्ध नहीं',
    kn: 'ಈ ಗಂಟೆಯ ಮಾಲಿನ್ಯಕಾರಕ ವಿವರ ಲಭ್ಯವಿಲ್ಲ',
  },
  noData: {
    en: 'No data for this hour',
    hi: 'इस घंटे का डेटा नहीं है',
    kn: 'ಈ ಗಂಟೆಯ ಡೇಟಾ ಇಲ್ಲ',
  },
  sparse: {
    en: 'Not enough hourly data to draw this yet.',
    hi: 'इसे बनाने के लिए अभी पर्याप्त घंटे-वार डेटा नहीं है।',
    kn: 'ಇದನ್ನು ಬರೆಯಲು ಸಾಕಷ್ಟು ಗಂಟೆವಾರು ಡೇಟಾ ಇನ್ನೂ ಇಲ್ಲ.',
  },
  hint: {
    en: 'Touch and hold the chart to see why',
    hi: 'कारण देखने के लिए चार्ट को दबाकर रखें',
    kn: 'ಕಾರಣ ನೋಡಲು ಚಾರ್ಟ್ ಅನ್ನು ಒತ್ತಿ ಹಿಡಿಯಿರಿ',
  },
  forecastAria: { en: 'forecast', hi: 'पूर्वानुमान', kn: 'ಮುನ್ಸೂಚನೆ' },
  summary: {
    en: 'Average {avg}. Peak {peak} at {peakAt}. Lowest {low} at {lowAt}. Best time to go out {best}.',
    hi: 'औसत {avg}। सबसे ऊँचा {peak}, {peakAt} पर। सबसे कम {low}, {lowAt} पर। बाहर जाने का सबसे अच्छा समय {best}।',
    kn: 'ಸರಾಸರಿ {avg}. ಗರಿಷ್ಠ {peak}, {peakAt} ಕ್ಕೆ. ಕನಿಷ್ಠ {low}, {lowAt} ಕ್ಕೆ. ಹೊರಗೆ ಹೋಗಲು ಉತ್ತಮ ಸಮಯ {best}.',
  },
  summaryNoBest: {
    en: 'Average {avg}. Peak {peak} at {peakAt}. Lowest {low} at {lowAt}.',
    hi: 'औसत {avg}। सबसे ऊँचा {peak}, {peakAt} पर। सबसे कम {low}, {lowAt} पर।',
    kn: 'ಸರಾಸರಿ {avg}. ಗರಿಷ್ಠ {peak}, {peakAt} ಕ್ಕೆ. ಕನಿಷ್ಠ {low}, {lowAt} ಕ್ಕೆ.',
  },
  guideUnit: { en: 'µg/m³', hi: 'µg/m³', kn: 'µg/m³' },
};
