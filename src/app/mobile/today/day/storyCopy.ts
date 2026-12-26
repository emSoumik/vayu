/** What the paragraph goes on to tell, written so its words travel: every line shares a few words with the next, in another place and another role. *Key words* are set dark. Light and a little fun, except the health lines above AQI 200, which stay plain and kind. The `do*` lines tell a part of the day still to come. */
import type { Vars } from '../../../i18n/translate';
import type { DayKey } from './copy';

export type StoryKey =
  | 'sinceHeavier'
  | 'sinceLighter'
  | 'sinceSame'
  | 'yHeavier'
  | 'yLighter'
  | 'ySame'
  | 'whyPm'
  | 'whyOzone'
  | 'peakLater'
  | 'tomBest'
  | 'tomPeak'
  | 'body0'
  | 'body1'
  | 'body2'
  | 'body3'
  | 'body4'
  | 'body5'
  | 'sleepOk'
  | 'sleepShut';
type AdviceKey = Extract<DayKey, `do${string}`>;
export const STORY: Record<StoryKey, { en: string; hi: string }> &
  Partial<Record<AdviceKey, { en: string; hi: string }>> = {
  sinceHeavier: {
    en: '{place} air was *{from}* at {time}. {place} air is *{to}* now.',
    hi: '{time} पर {place} की हवा *{from}* थी, अभी वही हवा *{to}* है।',
  },
  sinceLighter: {
    en: '{place} air was *{from}* at {time}. It is *down to {to}* now.',
    hi: '{time} पर {place} की हवा *{from}* थी, अभी *घटकर {to}* है।',
  },
  sinceSame: {
    en: '{place} air at {time} was {place} air now: *still near {to}*.',
    hi: '{time} पर {place} की हवा *{to} के आसपास* थी, अभी भी *वहीं* है।',
  },
  yHeavier: {
    en: 'Now is *about {n} points heavier* than {place} air was yesterday.',
    hi: 'कल इसी वक्त से {place} की हवा अभी *करीब {n} पॉइंट भारी* है।',
  },
  yLighter: {
    en: 'Now is *about {n} points lighter* than {place} air was yesterday.',
    hi: 'कल इसी वक्त से {place} की हवा अभी *करीब {n} पॉइंट हल्की* है।',
  },
  ySame: {
    en: '{place} air now is *{place} air yesterday*, all over again.',
    hi: '{place} की हवा अभी *लगभग कल वाली हवा* है।',
  },
  whyPm: {
    en: '*Part smoke, part dust*, part air: that is {place} now.',
    hi: '*थोड़ा धुआँ, थोड़ी धूल*, थोड़ी हवा: अभी यही है {place}।',
  },
  whyOzone: {
    en: '*Part ozone*, part air, part sunshine: that is {place} now.',
    hi: '*थोड़ी ओज़ोन*, थोड़ी धूप, थोड़ी हवा: अभी यही है {place}।',
  },
  peakLater: {
    en: '{place} air now is *not the peak*. That looks like *{time}*, near {n}.',
    hi: '{place} की हवा अभी चरम पर नहीं। *सबसे भारी {time} के आसपास* लगती है, करीब {n}।',
  },
  tomBest: {
    en: 'Tomorrow, {place} air looks *lightest {span}*.',
    hi: 'कल {place} की हवा *{span} तक सबसे हल्की* लगती है।',
  },
  tomPeak: {
    en: '{place} air looks *heaviest at {time}* tomorrow, near {n}.',
    hi: '{place} की हवा कल *{time} के आसपास सबसे भारी* लगती है, करीब {n}।',
  },
  body0: {
    en: '*Good air for a run*: that is {place} now.',
    hi: '*दौड़ने लायक हवा*: अभी यही है {place}।',
  },
  body1: {
    en: '*Fine for nearly everyone*: that is {place} air now.',
    hi: '*लगभग सबके लिए ठीक*: अभी यही है {place} की हवा।',
  },
  body2: {
    en: '*Kids, elders and anyone with asthma* feel {place} air first now.',
    hi: '*बच्चों, बुज़ुर्गों और दमा वालों* को अभी {place} की हवा पहले लगती है।',
  },
  body3: {
    en: '*Anyone may feel* {place} air now. Go easy outside.',
    hi: 'अभी {place} की हवा *किसी को भी लग सकती* है। बाहर आराम से।',
  },
  body4: {
    en: '{place} air now is *a risk for everyone*. No hard exercise outside.',
    hi: 'अभी {place} की हवा *सबके लिए जोखिम* है। बाहर भारी कसरत न करें।',
  },
  body5: {
    en: '{place} air now is *serious for everyone*. Please *stay in*.',
    hi: 'अभी {place} की हवा *सबके लिए गंभीर* है। *घर पर रहें*।',
  },
  sleepOk: {
    en: 'Let {place} air in tonight. *Bedroom window open*.',
    hi: 'आज रात {place} की हवा अंदर आने दें। *बेडरूम की खिड़की खुली*।',
  },
  sleepShut: {
    en: 'Keep {place} air out tonight. *Bedroom window shut*.',
    hi: 'आज रात {place} की हवा बाहर ही रखें। *बेडरूम की खिड़की बंद*।',
  },
  doOk: {
    en: '{place} air looks *clean then*. Window open, head out.',
    hi: 'तब {place} की हवा *साफ़* लगती है। खिड़की खोलें, बाहर निकलें।',
  },
  doCaution: {
    en: '{place} air looks *heavy then*. Window shut, no hard exercise.',
    hi: 'तब {place} की हवा *भारी* लगती है। खिड़की बंद, तेज़ कसरत नहीं।',
  },
  doPm: {
    en: '{place} air looks *heavy then*. Window shut, *N95* outside.',
    hi: 'तब {place} की हवा *भारी* लगती है। खिड़की बंद, बाहर *N95*।',
  },
  doOzone: {
    en: 'Then *ozone* builds in {place} air. A mask *won’t stop it*.',
    hi: 'तब {place} की हवा में *ओज़ोन* बढ़ती है। मास्क इसे *नहीं रोकता*।',
  },
  doAvoid: {
    en: '{place} air looks *heavy then*. Window shut, no exercise outside.',
    hi: 'तब {place} की हवा *भारी* लगती है। खिड़की बंद, बाहर कसरत नहीं।',
  },
  doNight: {
    en: '{place} air stays outside then. *Window shut* overnight.',
    hi: 'तब {place} की हवा बाहर ही रहे। रात भर *खिड़की बंद*।',
  },
  doNightOk: {
    en: '{place} air is welcome in then. *Window open* overnight.',
    hi: 'तब {place} की हवा अंदर आ सकती है। रात भर *खिड़की खुली*।',
  },
  doLight: {
    en: '{place} air is not clean then, but it looks *the best time* to go out.',
    hi: 'तब {place} की हवा साफ़ नहीं, पर बाहर जाने का *सबसे अच्छा समय* लगता है।',
  },
  doLightOk: {
    en: '{place} air looks *best then*. Save the run for it.',
    hi: 'तब {place} की हवा *सबसे अच्छी* लगती है। दौड़ तब के लिए रखें।',
  },
};

const fill = (raw: string, vars: Vars) =>
  raw.replace(/\{(\w+)\}/g, (m, n: string) =>
    n in vars ? String(vars[n]) : m,
  );

export const storySay =
  (lang: 'en' | 'hi', place: string) =>
  (key: StoryKey, vars: Vars = {}): string =>
    fill(STORY[key][lang], { ...vars, place });

/** A part of the day in travelling words, or null to use its plain advice. */
export function storyAdvice(
  key: DayKey,
  lang: 'en' | 'hi',
  place: string,
): string | null {
  const line = STORY[key as AdviceKey]?.[lang];
  return line ? fill(line, { place }) : null;
}
