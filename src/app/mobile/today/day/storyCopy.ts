/** The beats the paragraph goes on to tell. *Key words* are set dark. Two ways of saying each, taking turns by day. Light and a little fun, except the health lines above AQI 200, which stay plain and kind. */
import { DAY_MS } from '../../../lib/air/time';
import type { Vars } from '../../../i18n/translate';
import type { DayKey } from './copy';
import { CHAIN, type ChainKey } from './storyChain';
import { STORY_MOTION } from './storyLab';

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
interface Line {
  en: string;
  hi: string;
}
export const STORY: Record<StoryKey, readonly [Line, Line]> = {
  sinceHeavier: [
    {
      en: 'The AQI has been *climbing stairs*: {from} at {time}, *{to}* now.',
      hi: 'AQI *सीढ़ियाँ चढ़ रहा* है: {time} पर {from}, अब *{to}*।',
    },
    {
      en: '*Heavier since the first chai*: AQI {from} at {time}, {to} now.',
      hi: '{time} की चाय पर AQI {from} था। अब *भारी होकर {to}* है।',
    },
  ],
  sinceLighter: [
    {
      en: 'The AQI *slid down the banister*: {from} at {time}, *{to}* now.',
      hi: 'AQI *नीचे फिसला*: {time} पर {from}, अब *{to}*।',
    },
    {
      en: '*Lighter than at {time}*: AQI {from} down to {to}. Nice of it.',
      hi: '{time} के बाद *हवा हल्की*: {from} से {to}। शाबाश, हवा।',
    },
  ],
  sinceSame: [
    {
      en: 'Since {time} the AQI has *barely blinked*. Still about {to}.',
      hi: '{time} से AQI *टस से मस नहीं*। अब भी करीब {to}।',
    },
    {
      en: 'AQI *parked near {to}* since {time}, like a forgotten scooter.',
      hi: 'AQI {time} से *करीब {to} पर अटका* है, जैसे पुराना स्कूटर।',
    },
  ],
  yHeavier: [
    {
      en: '*About {n} points heavier* than this time yesterday. Yesterday wins.',
      hi: 'कल इसी वक्त से हवा *करीब {n} पॉइंट भारी*। कल जीत गया।',
    },
    {
      en: 'Extra baggage: *about {n} points heavier* than this hour yesterday.',
      hi: 'कल इसी वक्त के मुकाबले *करीब {n} पॉइंट का एक्स्ट्रा बोझ*।',
    },
  ],
  yLighter: [
    {
      en: '*About {n} points lighter* than this time yesterday. Progress.',
      hi: 'कल इसी वक्त से *करीब {n} पॉइंट हल्की* हवा। तरक्की कहिए।',
    },
    {
      en: 'Today wins this hour: *about {n} points lighter* than yesterday.',
      hi: 'इस घंटे आज जीता: हवा कल से *करीब {n} पॉइंट हल्की*।',
    },
  ],
  ySame: [
    {
      en: '*Nearly the same air* as this time yesterday. A rerun.',
      hi: 'कल इसी वक्त भी *लगभग यही हवा* थी। रिपीट टेलीकास्ट।',
    },
    {
      en: '*Same as yesterday* at this hour. The air loves a routine.',
      hi: 'हवा का रूटीन पक्का है: इसी वक्त, *कल जैसी ही*।',
    },
  ],
  whyPm: [
    {
      en: 'The culprits: *tiny bits of smoke and dust*, far thinner than a hair.',
      hi: 'असली मुजरिम: *धुएँ और धूल के बारीक कण*, बाल से भी पतले।',
    },
    {
      en: '*Smoke and dust* run the show, in bits that make a hair look huge.',
      hi: 'कहानी के विलेन हैं *धुएँ-धूल के कण*, इतने छोटे कि दिखें भी नहीं।',
    },
  ],
  whyOzone: [
    {
      en: 'It’s *ozone*: traffic fumes that spent *too long in the sun*.',
      hi: 'अभी *ओज़ोन* आगे है, गाड़ियों के धुएँ का धूप वाला अवतार।',
    },
    {
      en: 'The number is *ozone*. It has *no colour*, so don’t bother squinting.',
      hi: 'ये *ओज़ोन* है, और *बेरंग*। चश्मा पोंछने से भी नहीं दिखेगी।',
    },
  ],
  peakLater: [
    {
      en: 'Plot twist due: it looks *heaviest around {time}*, near AQI {n}.',
      hi: 'पिक्चर अभी बाकी है: *{time} के आसपास हवा सबसे भारी* लगती है, करीब {n}।',
    },
    {
      en: 'Not done yet. The *heaviest bit* looks due at *{time}*, near {n}.',
      hi: 'थोड़ा सब्र। *सबसे भारी वक्त {time} के आसपास* लगता है, AQI करीब {n}।',
    },
  ],
  tomBest: [
    {
      en: 'Tomorrow’s *sweet spot looks like {span}*. Pencil it in.',
      hi: 'कल *{span} तक हवा सबसे हल्की* लगती है। ये वाला स्लॉट आपका।',
    },
    {
      en: 'Tomorrow, *{span} looks lightest*. Sabzi shoppers, take note.',
      hi: 'सब्ज़ी लानी हो तो कल *{span} तक सबसे हल्की हवा* लगती है।',
    },
  ],
  tomPeak: [
    {
      en: 'Circle *{time}* tomorrow in red. AQI looks *heaviest* then, near {n}.',
      hi: 'कल {time} पर लाल घेरा लगा लें। हवा *सबसे भारी* लगती है, करीब {n}।',
    },
    {
      en: 'Tomorrow’s *grumpiest hour looks like {time}*, near AQI {n}.',
      hi: 'कल का *सबसे चिड़चिड़ा घंटा {time}* के आसपास लगता है, AQI करीब {n}।',
    },
  ],
  body0: [
    {
      en: '*Great air for exercise*. Your excuses just ran out.',
      hi: '*कसरत के लिए बढ़िया हवा*। अब बहाना कोई और ढूँढिए।',
    },
    {
      en: '*Good air for a run*. The sofa will manage without you.',
      hi: '*दौड़ने लायक साफ़ हवा*। सोफ़ा आपके बिना रह लेगा।',
    },
  ],
  body1: [
    {
      en: '*Fine for nearly everyone*. Passing marks, no trophy.',
      hi: '*लगभग सबके लिए ठीक*। पास तो है, मेडल अभी दूर है।',
    },
    {
      en: 'Like plain dal: *fine for nearly everyone*, thrilling to no one.',
      hi: 'घर की दाल जैसी हवा: *लगभग सबके लिए ठीक*, ख़ास कुछ नहीं।',
    },
  ],
  body2: [
    {
      en: '*Kids, elders, anyone with asthma*: this one reaches you first.',
      hi: '*बच्चे, बुज़ुर्ग और दमा वाले* ध्यान दें, असर पहले आप पर।',
    },
    {
      en: 'Sneaky air: *kids, elders and people with asthma* feel it first.',
      hi: 'चालाक हवा है: *बच्चों, बुज़ुर्गों और दमा वालों* को पहले लगती है।',
    },
  ],
  body3: [
    {
      en: '*Anyone’s throat may complain* in this. Be kind to yours.',
      hi: 'इस हवा में *किसी का भी गला* शिकायत कर सकता है। ख़याल रखिए।',
    },
    {
      en: '*Anyone may feel this*, sensitive people more. Take it gently.',
      hi: '*असर किसी पर भी*, संवेदनशील लोगों पर ज़्यादा। आराम से चलिए।',
    },
  ],
  body4: [
    {
      en: '*Everyone’s risk is up*. Skip hard exercise outside for now.',
      hi: '*हर किसी का जोखिम बढ़ा* है। बाहर भारी कसरत अभी रहने दें।',
    },
    {
      en: 'Let the *outdoor workout wait*. This air raises everyone’s risk.',
      hi: '*बाहर की कसरत बाद में*। ऐसी हवा सबका जोखिम बढ़ाती है।',
    },
  ],
  body5: [
    {
      en: '*Serious for everyone*. Please stay in and take it slow.',
      hi: '*सबके लिए गंभीर* हवा। घर के अंदर रहें, आराम करें।',
    },
    {
      en: '*Stay in and move gently*. This air is serious for all of us.',
      hi: '*अंदर ही रहें* और भाग-दौड़ कम करें। अपना ख़याल रखें।',
    },
  ],
  sleepOk: [
    {
      en: '*Leave the window open*. Tonight’s air passes the sleepover test.',
      hi: 'आज रात *खिड़की खुली* रखिए। हवा को अंदर आने की इजाज़त है।',
    },
    {
      en: '*Sleep with the window open*. Mosquitoes are your department.',
      hi: '*खिड़की खोलकर सोइए*। मच्छरों से आप खुद निपटिए।',
    },
  ],
  sleepShut: [
    {
      en: '*Bedroom windows shut* tonight. This air is not sleeping over.',
      hi: '*बेडरूम की खिड़की बंद* रखिए। इस हवा को रात का न्योता नहीं।',
    },
    {
      en: '*Shut the bedroom window* till morning. The air can wait outside.',
      hi: '*सुबह तक खिड़की बंद*। बाहर की हवा बाहर ही सोए।',
    },
  ],
};

const fill = (raw: string, vars: Vars) =>
  raw.replace(/\{(\w+)\}/g, (m, n: string) =>
    n in vars ? String(vars[n]) : m,
  );

export const storySay =
  (lang: 'en' | 'hi', nowMs: number, place: string) =>
  (key: StoryKey, vars: Vars = {}): string =>
    fill(
      (STORY_MOTION === 'travel' ? CHAIN[key] : null)?.[lang] ??
        STORY[key][Math.floor(nowMs / DAY_MS) % 2][lang],
      { ...vars, place },
    );

/** A part of the day in travelling words, or null to use its plain advice. */
export const chainAdvice = (
  key: DayKey,
  lang: 'en' | 'hi',
  place: string,
): string | null => {
  const line =
    STORY_MOTION === 'travel' ? CHAIN[key as ChainKey]?.[lang] : null;
  return line ? fill(line, { place }) : null;
};
