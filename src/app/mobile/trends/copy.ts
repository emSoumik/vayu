/** Words that only Trends uses. */
import type { CopyTable } from '../copy';

export const BEST_FACTS = {
  avg: { en: 'Average AQI', hi: 'औसत AQI' },
  length: { en: 'Length', hi: 'अवधि' },
  hours: { en: '{n} hr', hi: '{n} घंटे' },
  edge: { en: 'Below the peak', hi: 'उच्चतम से कम' },
  edgeN: { en: '{n} points', hi: '{n} अंक' },
  tomorrow: { en: 'Tomorrow', hi: 'कल' },
} satisfies CopyTable<string>;

export const WEEK_COPY = {
  ends: {
    en: '*{best} was your cleanest day.* {worst} was the heaviest.',
    hi: '*{best} सबसे साफ़ दिन रहा।* {worst} सबसे भारी।',
  },
  steady: {
    en: '*A steady week,* with little between the days.',
    hi: '*पूरे हफ़्ते हवा एक जैसी रही,* दिनों में ज़्यादा फ़र्क नहीं।',
  },
  day: {
    en: '*{day} averaged {avg}.* Heaviest at {highAt}, lightest at {lowAt}.',
    hi: '*{day} का औसत {avg} रहा।* {highAt} पर सबसे भारी, {lowAt} पर सबसे हल्की।',
  },
  flat: {
    en: '*{day} averaged {avg},* steady all day.',
    hi: '*{day} का औसत {avg} रहा,* दिन भर एक जैसा।',
  },
  open: {
    en: '*Today averages {avg} so far.* From {low} to {high} with the hours ahead.',
    hi: '*आज अब तक का औसत {avg} है।* आने वाले घंटे मिलाकर {low} से {high}।',
  },
  ahead: {
    en: '*Today looks set to run from {low} to {high}.*',
    hi: '*आज {low} से {high} तक रहने का अनुमान है।*',
  },
  today: { en: 'Today', hi: 'आज' },
  group: {
    en: 'AQI for each of the last 7 days',
    hi: 'पिछले 7 दिनों का AQI',
  },
  dayAria: {
    en: '{day}: average {avg}, lowest {low}, highest {high}',
    hi: '{day}: औसत {avg}, सबसे कम {low}, सबसे ज़्यादा {high}',
  },
  key: {
    en: 'Average below, marked by the gap.',
    hi: 'नीचे औसत है, पिल में खाली जगह पर।',
  },
  later: { en: 'Outline is forecast.', hi: 'रेखा पूर्वानुमान है।' },
} satisfies CopyTable<string>;
