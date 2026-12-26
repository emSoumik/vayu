/** Words for the plan sheet: a zone's name, when the day is in it, and what it means for most people and for sensitive people. */
import type { CopyTable } from '../../copy';

const T = {
  /* The one thing to plan around. */
  before: { en: 'Get outside before {time}', hi: '{time} से पहले बाहर हो आएँ' },
  wait: {
    en: 'Wait until {time} to go out',
    hi: 'बाहर जाने के लिए {time} तक रुकें',
  },
  good: { en: 'Good to be outside', hi: 'बाहर रहने के लिए अच्छा' },
  gentle: { en: 'Keep it gentle outside', hi: 'बाहर आराम से रहें' },
  stay: { en: 'Better to stay in', hi: 'घर पर रहना बेहतर' },
  tBefore: {
    en: 'Tomorrow, go out before {time}',
    hi: 'कल {time} से पहले बाहर हो आएँ',
  },
  tWait: { en: 'Tomorrow, wait until {time}', hi: 'कल {time} तक रुकें' },
  tGood: { en: 'Good to be out tomorrow', hi: 'कल बाहर रहने के लिए अच्छा' },
  tGentle: { en: 'Keep it gentle tomorrow', hi: 'कल बाहर आराम से रहें' },
  tStay: { en: 'Better to stay in tomorrow', hi: 'कल घर पर रहना बेहतर' },
  overWalk: {
    en: '{n} points above an easy walk',
    hi: 'हल्के टहलने की सीमा से {n} ऊपर',
  },
  overRun: {
    en: '{n} points above a good run',
    hi: 'दौड़ने की सीमा से {n} ऊपर',
  },

  zone0: { en: 'Clean air', hi: 'साफ़ हवा' },
  zone1: { en: 'Walks and runs', hi: 'टहलें और दौड़ें' },
  zone2: { en: 'Easy walks', hi: 'हल्का टहलना' },
  zone3: { en: 'Stay in', hi: 'घर पर रहें' },

  /* When, or how far. */
  until: { en: 'until {time}', hi: '{time} तक' },
  from: { en: 'from {time}', hi: '{time} से' },
  allDay: { en: 'all day', hi: 'पूरे दिन' },
  rest: { en: 'for the rest of today', hi: 'आज बाकी दिन' },
  span: { en: '{span}', hi: '{span} तक' },
  notToday: { en: 'not today', hi: 'आज नहीं' },
  notTomorrow: { en: 'not tomorrow', hi: 'कल नहीं' },
  upTo: { en: 'up to {n}', hi: '{n} तक' },
  above: { en: 'above {n}', hi: '{n} से ऊपर' },

  most: { en: 'Most people', hi: 'ज़्यादातर लोग' },
  sensitive: { en: 'Sensitive people', hi: 'संवेदनशील लोग' },
  most0: {
    en: 'Open the windows and head out.',
    hi: 'खिड़कियाँ खोलें और बाहर निकलें।',
  },
  sens0: { en: 'Just as good for you.', hi: 'आपके लिए भी उतना ही अच्छा।' },
  most1: {
    en: 'Open the windows and head out.',
    hi: 'खिड़कियाँ खोलें और बाहर निकलें।',
  },
  sens1: { en: 'Go easy on long runs.', hi: 'लंबी दौड़ में ज़ोर न लगाएँ।' },
  most2: {
    en: 'Keep windows shut and skip the run.',
    hi: 'खिड़कियाँ बंद रखें, दौड़ें नहीं।',
  },
  sens2: {
    en: 'Keep it short, and wear an N95.',
    hi: 'थोड़ी देर ही रहें, N95 पहनें।',
  },
  sens2Ozone: {
    en: 'Keep it short. A mask won’t stop ozone.',
    hi: 'थोड़ी देर ही रहें। मास्क ओज़ोन नहीं रोकता।',
  },
  most3: {
    en: 'Keep windows shut. Wear an N95 if you go out.',
    hi: 'खिड़कियाँ बंद रखें। बाहर जाएँ तो N95 पहनें।',
  },
  most3Ozone: {
    en: 'Keep windows shut. A mask won’t stop ozone.',
    hi: 'खिड़कियाँ बंद रखें। मास्क ओज़ोन नहीं रोकता।',
  },
  sens3: {
    en: 'Go out only if you must.',
    hi: 'बहुत ज़रूरी हो तभी बाहर जाएँ।',
  },
  airOut: {
    en: 'Air the room near {time}.',
    hi: '{time} के आसपास थोड़ी देर हवा आने दें।',
  },

  aria: { en: 'AQI scale', hi: 'AQI पैमाना' },
  nowAt: { en: 'Now, AQI {n}', hi: 'अभी, AQI {n}' },
  who: {
    en: 'Sensitive: children, older adults, asthma or heart conditions. General guidance, not medical advice.',
    hi: 'संवेदनशील: बच्चे, बुज़ुर्ग, अस्थमा या दिल के मरीज़। सामान्य सलाह, चिकित्सकीय नहीं।',
  },
  times: {
    en: 'Times come from the forecast.',
    hi: 'समय पूर्वानुमान से हैं।',
  },
  noTimes: {
    en: 'No times, as the forecast and the station disagree.',
    hi: 'समय नहीं दिया, क्योंकि पूर्वानुमान और स्टेशन मेल नहीं खाते।',
  },
} as const;

export type PlanKey = keyof typeof T;
export const PLAN_COPY: CopyTable<PlanKey> = T;
