/** Words for the plan sheet. Answers are short enough for the narrow column beside the ribbons. */
import type { CopyTable } from '../../copy';

const T = {
  before: { en: 'Get outside before {time}', hi: '{time} से पहले बाहर हो आएँ' },
  wait: {
    en: 'Wait until {time} to go out',
    hi: 'बाहर जाने के लिए {time} तक रुकें',
  },
  cleaner: { en: 'Better outside from {time}', hi: '{time} से बाहर बेहतर' },
  good: { en: 'Good to be outside', hi: 'बाहर रहने के लिए अच्छा' },
  gentle: { en: 'Keep it gentle outside', hi: 'बाहर आराम से रहें' },
  stay: { en: 'Better to stay in', hi: 'घर पर रहना बेहतर' },
  tBefore: {
    en: 'Tomorrow, go out before {time}',
    hi: 'कल {time} से पहले बाहर हो आएँ',
  },
  tWait: { en: 'Tomorrow, wait until {time}', hi: 'कल {time} तक रुकें' },
  tCleaner: { en: 'Tomorrow is better from {time}', hi: 'कल {time} से बेहतर' },
  tGood: { en: 'Good to be out tomorrow', hi: 'कल बाहर रहने के लिए अच्छा' },
  tGentle: { en: 'Keep it gentle tomorrow', hi: 'कल बाहर आराम से रहें' },
  tStay: { en: 'Better to stay in tomorrow', hi: 'कल घर पर रहना बेहतर' },

  who: { en: 'Who is this for?', hi: 'यह किसके लिए है?' },
  most: { en: 'Most people', hi: 'ज़्यादातर लोग' },
  sensitive: { en: 'Sensitive', hi: 'संवेदनशील' },
  sensitiveWho: {
    en: 'For children, older adults, and asthma or heart conditions.',
    hi: 'बच्चों, बुज़ुर्गों और अस्थमा या दिल के मरीज़ों के लिए।',
  },

  now: { en: 'Now', hi: 'अभी' },
  at: { en: 'If it were', hi: 'अगर हो' },
  backToNow: { en: 'Back to now', hi: 'अभी पर लौटें' },
  aria: { en: 'Hour of the day', hi: 'दिन का घंटा' },

  walk: { en: 'Walk', hi: 'टहलना' },
  run: { en: 'Run', hi: 'दौड़ना' },
  windows: { en: 'Windows', hi: 'खिड़कियाँ' },
  mask: { en: 'N95 mask', hi: 'N95 मास्क' },

  out2: { en: 'Good', hi: 'अच्छा' },
  out2Until: { en: 'Good until {time}', hi: '{time} तक अच्छा' },
  out1: { en: 'Take it easy', hi: 'आराम से' },
  out1Until: { en: 'Easy until {time}', hi: '{time} तक आराम से' },
  out0: { en: 'Skip it', hi: 'रहने दें' },
  out0Until: { en: 'Wait until {time}', hi: '{time} तक रुकें' },
  notToday: { en: 'Not today', hi: 'आज नहीं' },
  notTomorrow: { en: 'Not tomorrow', hi: 'कल नहीं' },
  open: { en: 'Open', hi: 'खुली रखें' },
  openUntil: { en: 'Open until {time}', hi: '{time} तक खुली' },
  shut: { en: 'Keep shut', hi: 'बंद रखें' },
  shutUntil: { en: 'Shut until {time}', hi: '{time} तक बंद' },
  airOut: {
    en: 'Shut, but air out near {time}',
    hi: 'बंद, {time} के आसपास थोड़ी देर खोलें',
  },
  wear: { en: 'Wear one outside', hi: 'बाहर पहनें' },
  wearUntil: { en: 'Wear until {time}', hi: '{time} तक पहनें' },
  optional: { en: 'Optional', hi: 'चाहें तो पहनें' },
  noMask: { en: 'Not needed', hi: 'ज़रूरी नहीं' },
  ozone: { en: 'No help with ozone', hi: 'ओज़ोन नहीं रोकता' },

  /* The same answers against the AQI instead of the clock. */
  ariaAqi: { en: 'AQI', hi: 'AQI' },
  out2To: { en: 'Good up to {n}', hi: '{n} तक अच्छा' },
  out1To: { en: 'Easy up to {n}', hi: '{n} तक आराम से' },
  out0Over: { en: 'Skip above {n}', hi: '{n} से ऊपर नहीं' },
  openTo: { en: 'Open up to {n}', hi: '{n} तक खुली' },
  shutOver: { en: 'Shut above {n}', hi: '{n} से ऊपर बंद' },
  wearOver: { en: 'Wear above {n}', hi: '{n} से ऊपर पहनें' },

  legend: {
    en: 'Wide means go ahead, a thread means skip it. From the forecast; general guidance, not medical advice.',
    hi: 'चौड़ी पट्टी यानी करें, पतली रेखा यानी न करें। पूर्वानुमान पर आधारित सामान्य सलाह, चिकित्सकीय नहीं।',
  },
  legendNow: {
    en: 'Each ribbon is wide at the AQI where it is fine. No times here, because the forecast and the station disagree. General guidance, not medical advice.',
    hi: 'जिस AQI पर ठीक है, वहाँ पट्टी चौड़ी है। समय नहीं दिया, क्योंकि पूर्वानुमान और स्टेशन मेल नहीं खाते। सामान्य सलाह, चिकित्सकीय नहीं।',
  },
} as const;

export type PlanKey = keyof typeof T;
export const PLAN_COPY: CopyTable<PlanKey> = T;
