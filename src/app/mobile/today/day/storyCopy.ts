/** What the paragraph goes on to tell. Each line picks up words of the one before and turns them to its own news ("right where it was at 6 am", then "right where it was yesterday, too"), so on a change those words stay or glide and the rest dissolves. No word is said twice in a line, and every line says when. *Key words* are set dark. Health lines from AQI 151 stay plain. The `do*` lines tell a part of the day still to come. */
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
    en: '{place} air was {from} at {time}. It has *climbed to {to}* since.',
    hi: '{place} की हवा {time} पर {from} थी। अब *चढ़कर {to}* है।',
  },
  sinceLighter: {
    en: '{place} air was {from} at {time}. It has *dropped to {to}* since.',
    hi: '{place} की हवा {time} पर {from} थी। अब *उतरकर {to}* है।',
  },
  sinceSame: {
    en: '{place} air is *right where it was* at {time}: near {to}.',
    hi: '{place} की हवा *ठीक वहीं है*, जहाँ {time} पर थी: करीब {to}।',
  },
  yHeavier: {
    en: '{place} air is *about {n} points heavier* than this time yesterday.',
    hi: '{place} की हवा कल इसी वक्त से *करीब {n} पॉइंट भारी* है।',
  },
  yLighter: {
    en: '{place} air is *about {n} points lighter* than this time yesterday.',
    hi: '{place} की हवा कल इसी वक्त से *करीब {n} पॉइंट हल्की* है।',
  },
  ySame: {
    en: '{place} air is *a rerun* of this time yesterday.',
    hi: '{place} की हवा इस वक्त *कल का रिपीट* है।',
  },
  whyPm: {
    en: 'What {place} air is carrying now: *smoke and fine dust*.',
    hi: '{place} की हवा अभी *धुआँ और महीन धूल* ढो रही है।',
  },
  whyOzone: {
    en: 'What {place} air is carrying now: *ozone*, brewed by the sun.',
    hi: '{place} की हवा अभी *ओज़ोन* ढो रही है, धूप की बनाई हुई।',
  },
  peakLater: {
    en: 'At {time}, {place} air looks set to be carrying *its heaviest load*, near {n}.',
    hi: '{place} की हवा {time} पर *सबसे भारी बोझ* ढोती लगती है, करीब {n}।',
  },
  tomBest: {
    en: '{place} air looks *lightest tomorrow, {span}*. Plan around it.',
    hi: '{place} की हवा कल *{span} तक सबसे हल्की* लगती है।',
  },
  tomPeak: {
    en: '{place} air looks *heaviest tomorrow at {time}*, near {n}. Plan around it.',
    hi: '{place} की हवा कल *{time} पर सबसे भारी* लगती है, करीब {n}।',
  },
  body0: {
    en: '{place} air is *good company for a run* right now.',
    hi: '{place} की हवा अभी *दौड़ की अच्छी साथी* है।',
  },
  body1: {
    en: '{place} air is *fine company for nearly everyone* right now.',
    hi: '{place} की हवा अभी *लगभग सबके लिए ठीक* है।',
  },
  body2: {
    en: '*Kids, elders and people with asthma* feel the load first right now.',
    hi: '{place} की हवा का बोझ अभी *बच्चों, बुज़ुर्गों और दमा वालों* पर पहले।',
  },
  body3: {
    en: '{place} air can *bother anyone* right now. Go easy outside.',
    hi: '{place} की हवा अभी *किसी को भी परेशान* कर सकती है। बाहर आराम से।',
  },
  body4: {
    en: '{place} air is *risky for everyone* right now. Skip hard exercise outside.',
    hi: '{place} की हवा अभी *सबके लिए जोखिम* है। बाहर भारी कसरत न करें।',
  },
  body5: {
    en: '{place} air is *serious for everyone* right now. Please stay in.',
    hi: '{place} की हवा अभी *सबके लिए गंभीर* है। घर पर रहें।',
  },
  sleepOk: {
    en: '{place} air can *sleep over tonight*. Leave your window open.',
    hi: '{place} की हवा आज रात *अंदर सो सकती* है। अपनी खिड़की खुली रखें।',
  },
  sleepShut: {
    en: '{place} air should *sleep outside tonight*. Keep your window shut.',
    hi: '{place} की हवा आज रात *बाहर ही सोए*। अपनी खिड़की बंद रखें।',
  },
  doOk: {
    en: '{when}, {place} air looks *good*. Open the windows and head out.',
    hi: '{when} {place} की हवा *अच्छी* लगती है। खिड़कियाँ खोलें, बाहर निकलें।',
  },
  doCaution: {
    en: '{when}, {place} air looks *a little heavy*. Windows shut, no hard exercise.',
    hi: '{when} {place} की हवा *थोड़ी भारी* लगती है। खिड़कियाँ बंद, तेज़ कसरत नहीं।',
  },
  doPm: {
    en: '{when}, {place} air looks *heavy*. Windows shut, *N95 outside*.',
    hi: '{when} {place} की हवा *भारी* लगती है। खिड़कियाँ बंद, *बाहर N95*।',
  },
  doOzone: {
    en: '{when}, {place} air *cooks up ozone*. A mask won’t stop it.',
    hi: '{when} {place} की हवा में *ओज़ोन बढ़ेगी*। मास्क इसे नहीं रोकता।',
  },
  doAvoid: {
    en: '{when}, {place} air looks *heavy*. Windows shut, no exercise outside.',
    hi: '{when} {place} की हवा *भारी* लगती है। खिड़कियाँ बंद, बाहर कसरत नहीं।',
  },
  doNight: {
    en: '{when}, {place} air looks *a little heavy overnight*. Windows shut.',
    hi: '{when} {place} की हवा *रात भर थोड़ी भारी* लगती है। खिड़कियाँ बंद रखें।',
  },
  doNightOk: {
    en: '{when}, {place} air looks *good overnight*. Windows can stay open.',
    hi: '{when} {place} की हवा *रात भर अच्छी* लगती है। खिड़कियाँ खुली रख सकते हैं।',
  },
  doLight: {
    en: '{when}, {place} air looks *lightest*, though not clean. Go out then.',
    hi: '{when} {place} की हवा *सबसे हल्की* लगती है, पर साफ़ नहीं। बाहर तभी जाएँ।',
  },
  doLightOk: {
    en: '{when}, {place} air looks *its best*. A good time for a run.',
    hi: '{when} {place} की हवा *सबसे अच्छी* लगती है। दौड़ के लिए सही समय।',
  },
};

/** The same news when it follows a certain line: it takes that line's words and turns them. `before>key`. */
export const TURNS: Partial<
  Record<`${StoryKey}>${StoryKey}`, { en: string; hi: string }>
> = {
  'sinceSame>ySame': {
    en: '{place} air is *right where it was* this time yesterday, too.',
    hi: '{place} की हवा *ठीक वहीं है*, जहाँ कल इसी वक्त थी।',
  },
  'sinceHeavier>yHeavier': {
    en: '{place} air has *climbed since yesterday, too*: about {n} points heavier.',
    hi: '{place} की हवा कल से भी *चढ़कर* है: करीब {n} पॉइंट भारी।',
  },
  'sinceHeavier>yLighter': {
    en: '{place} air has climbed, yet it is *about {n} points lighter* than yesterday.',
    hi: '{place} की हवा चढ़कर भी कल से *करीब {n} पॉइंट हल्की* है।',
  },
  'sinceLighter>yLighter': {
    en: '{place} air has *dropped since yesterday, too*: about {n} points lighter.',
    hi: '{place} की हवा कल से भी *उतरकर* है: करीब {n} पॉइंट हल्की।',
  },
  'sinceLighter>yHeavier': {
    en: '{place} air has dropped, yet it is *about {n} points heavier* than yesterday.',
    hi: '{place} की हवा उतरकर भी कल से *करीब {n} पॉइंट भारी* है।',
  },
  'tomBest>tomPeak': {
    en: '{place} air looks *heaviest tomorrow at {time}*, near {n}. Plan around it, too.',
    hi: '{place} की हवा कल *{time} पर सबसे भारी* लगती है, करीब {n}।',
  },
};

const fill = (raw: string, vars: Vars) =>
  raw.replace(/\{(\w+)\}/g, (m, n: string) =>
    n in vars ? String(vars[n]) : m,
  );

/** Says the beats one after another: each call may pick up the words of the call before. */
export function storySay(lang: 'en' | 'hi', place: string) {
  let before: StoryKey | null = null;
  return (key: StoryKey, vars: Vars = {}): string => {
    const line = (before && TURNS[`${before}>${key}`]) || STORY[key];
    before = key;
    return fill(line[lang], { ...vars, place });
  };
}

const WHEN = {
  today: { en: 'From {time}', hi: '{time} से' },
  tomorrow: { en: 'Tomorrow from {time}', hi: 'कल {time} से' },
};
/** What to do in a later part of the day, naming when it starts. Null when there is no line for it. */
export function storyAdvice(
  key: DayKey,
  lang: 'en' | 'hi',
  place: string,
  from: { time: string; tomorrow: boolean },
): string | null {
  const line = STORY[key as AdviceKey]?.[lang];
  const when = WHEN[from.tomorrow ? 'tomorrow' : 'today'][lang];
  return line
    ? fill(line, { place, when: fill(when, { time: from.time }) })
    : null;
}
