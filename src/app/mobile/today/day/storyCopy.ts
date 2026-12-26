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
    en: 'From {from} at {time}, the air in {place} has *climbed to {to}* by now.',
    hi: '{place} में हवा *सीढ़ियाँ चढ़ी* है: {time} पर {from}, अभी *{to}*।',
  },
  sinceLighter: {
    en: 'The air in {place} *dropped some luggage*: {from} at {time}, *{to} now*.',
    hi: '{place} में हवा ने *बोझ उतारा*: {time} पर {from}, अभी *{to}*।',
  },
  sinceSame: {
    en: '*Barely a blink* in the air since {time}. {place} AQI is *near {to}* now.',
    hi: '{time} से *हवा टस से मस नहीं*: {place} में अभी भी AQI {to} के आसपास।',
  },
  yHeavier: {
    en: 'Yesterday wins this hour: in {place} now, *about {n} points heavier*.',
    hi: '{place} में अभी हवा कल के मुकाबले *करीब {n} पॉइंट भारी*। कल, लौट आइए।',
  },
  yLighter: {
    en: 'Yesterday loses: in {place} the air is *about {n} points lighter* now.',
    hi: 'बीता कल हार गया: {place} में अभी हवा *करीब {n} पॉइंट हल्की*।',
  },
  ySame: {
    en: 'Today the air in {place} looks *copied from yesterday* at this hour.',
    hi: 'आज इस वक्त {place} में हवा *कल की कॉपी* लगती है।',
  },
  whyPm: {
    en: 'Meet the crowd in {place} air now: *tiny bits of smoke and dust*.',
    hi: '{place} में अभी हवा की भीड़ से मिलिए: *धुएँ और धूल के महीन कण*।',
  },
  whyOzone: {
    en: 'Now *ozone* runs the air in {place}: traffic fumes, remixed by sunlight.',
    hi: 'अभी {place} में यह हवा *ओज़ोन* की है, गाड़ी के धुएँ का धूप वाला अवतार।',
  },
  peakLater: {
    en: 'Not now: the *heaviest air* in {place} today looks due *at {time}*, near {n}.',
    hi: 'अभी नहीं: {place} में आज *सबसे भारी हवा {time} के आसपास* लगती है, करीब {n}।',
  },
  tomBest: {
    en: 'Tomorrow the air looks *at its lightest {span}* in {place}. Book it.',
    hi: 'कल {place} में *{span} तक हवा सबसे हल्की* लगती है। आज ही प्लान कर लें।',
  },
  tomPeak: {
    en: 'The air in {place} looks *heaviest at {time}* tomorrow, near {n}. Dodge it.',
    hi: '{place} की हवा कल *{time} के आसपास सबसे भारी* लगती है, करीब {n}।',
  },
  body0: {
    en: 'This air is *made for a good run*, {place}. Anyone can head outside now.',
    hi: 'बाहर आइए, {place}: यह हवा *दौड़ने का अच्छा मौका* है, सबके लिए।',
  },
  body1: {
    en: 'In {place} now, the air is like plain dal: *fine for nearly everyone*.',
    hi: '{place} में अभी हवा घर की दाल जैसी है: *लगभग सबके लिए ठीक*।',
  },
  body2: {
    en: '*Kids, elders and anyone with asthma* feel this air in {place} first.',
    hi: '{place} में यह हवा पहले *बच्चों, बुज़ुर्गों और दमा वालों* को लगती है।',
  },
  body3: {
    en: '*A scratchy throat* can find anyone in {place}. Go easy in this air now.',
    hi: '{place} में अभी यह हवा *किसी का भी गला* खराब कर सकती है। आराम से।',
  },
  body4: {
    en: 'This *heavy air* raises everyone’s risk. Go easy outside in {place} now.',
    hi: '{place} में अभी *भारी हवा सबका जोखिम* बढ़ाती है। बाहर मेहनत कम रखें।',
  },
  body5: {
    en: '*Stay in and rest*, {place}. This heavy air is *serious for everyone* now.',
    hi: '{place} में *भारी हवा सबके लिए गंभीर* है। अभी अंदर रहें, आराम करें।',
  },
  sleepOk: {
    en: '*Window open* tonight in {place}. This air is *welcome inside*.',
    hi: '*खिड़की खुली* रखिए: {place} में यह हवा आज रात की मेहमान, कल तक।',
  },
  sleepShut: {
    en: '*Window shut till tomorrow*. This air in {place} looks best at a distance.',
    hi: '*कल तक खिड़की बंद*: {place} में यह हवा आज बाहर ही अच्छी।',
  },
  doOk: {
    en: 'Then the air in {place} looks *worth a walk*. Window open, head outside.',
    hi: '*खिड़की खोलिए*, बाहर चलिए। तब {place} में हवा से मिलना बनता है।',
  },
  doCaution: {
    en: 'The air in {place} looks heavy then. *Window shut*, sprints can wait.',
    hi: 'उस वक्त के आसपास {place} में हवा भारी लगती है: *खिड़की बंद*, दौड़ फिर कभी।',
  },
  doPm: {
    en: '*Window shut* then. Outside in {place}, this heavy air calls for *an N95*.',
    hi: 'तब *खिड़की बंद* रखें। {place} में हवा भारी लगती है, बाहर *N95* पहनें।',
  },
  doOzone: {
    en: 'Then *ozone builds* in {place} air, and a *mask won’t stop it*.',
    hi: 'तब {place} की हवा में *ओज़ोन* बढ़ती है, और *मास्क इसे नहीं रोकता*।',
  },
  doAvoid: {
    en: '*Heavy air* looks due then in {place}. Window shut, no workout outside.',
    hi: 'तब {place} में *भारी हवा* के आसार हैं। खिड़की बंद, बाहर कसरत नहीं।',
  },
  doNight: {
    en: 'Then {place} sleeps, and this air looks in at a *shut window*.',
    hi: 'फिर *खिड़की बंद*: {place} में आज हवा बाहर ही सोए।',
  },
  doNightOk: {
    en: 'Then {place} sleeps, and this air looks welcome at an *open window*.',
    hi: 'फिर *खिड़की खुली*: {place} में आज हवा अंदर ही सोए।',
  },
  doLightOk: {
    en: 'Lace up then: the air in {place} looks *at its best for a run* outside.',
    hi: 'तब जूते कसिए: {place} में बाहर *दौड़ के लिए सबसे अच्छी हवा* लगती है।',
  },
  doLight: {
    en: 'Still not clean, but then is *the best time* to be outside in {place}.',
    hi: 'साफ़ तो नहीं, पर {place} में तब *बाहर निकलने का सबसे अच्छा समय* है।',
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
