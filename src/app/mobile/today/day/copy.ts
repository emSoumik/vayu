/** Words for the hour bars and the line under them. Paragraph templates are apart (PARA): they mark key words with asterisks and are written by hand in English and Hindi only. */
import type { CopyTable } from '../../copy';

const DAY = {
  /* What a stretch is for. */
  ok: { en: 'Good for a walk', hi: 'टहलने के लिए अच्छा' },
  caution: { en: 'Easy walks', hi: 'हल्का टहलना ठीक' },
  avoid: { en: 'Stay in', hi: 'घर पर रहें' },
  eases: { en: 'Air eases', hi: 'हवा हल्की होगी' },
  lightest: { en: 'Lightest air', hi: 'सबसे हल्की हवा' },
  freshest: { en: 'Freshest air', hi: 'सबसे साफ़ हवा' },
  pastOk: { en: 'Clean air', hi: 'साफ़ हवा थी' },
  pastCaution: { en: 'A little heavy', hi: 'हवा थोड़ी भारी थी' },
  pastAvoid: { en: 'Heavy air', hi: 'हवा भारी थी' },

  /* When. Whole phrases, because Hindi puts the time first. */
  until: { en: '{what} until {to}', hi: '{to} तक {what}' },
  range: { en: '{what}, {span}', hi: '{span} तक {what}' },
  from: { en: '{what} from {from}', hi: '{from} से {what}' },
  restOfDay: { en: '{what} for the rest of today', hi: 'आज बाकी दिन {what}' },
  allToday: { en: '{what} all day today', hi: 'आज पूरे दिन {what}' },
  allTomorrow: { en: '{what} all day tomorrow', hi: 'कल पूरे दिन {what}' },
  untilTomorrow: { en: '{what} until {to} tomorrow', hi: 'कल {to} तक {what}' },
  rangeTomorrow: { en: '{what}, {span} tomorrow', hi: 'कल {span} तक {what}' },
  fromTomorrow: { en: '{what} from {from} tomorrow', hi: 'कल {from} से {what}' },
  spanJoin: { en: '{a} to {b}', hi: '{a} से {b}' },

  /* One line of advice for a stretch. */
  doOk: {
    en: '*Open the windows* and head out.',
    hi: '*खिड़कियाँ खोलें* और बाहर निकलें।',
  },
  doCaution: {
    en: '*Keep windows shut* and skip hard exercise.',
    hi: '*खिड़कियाँ बंद रखें*, तेज़ कसरत न करें।',
  },
  doPm: {
    en: '*Keep windows shut*, and wear an *N95* if you go out.',
    hi: '*खिड़कियाँ बंद रखें*, बाहर जाएँ तो *N95* पहनें।',
  },
  doOzone: {
    en: '*Ozone builds up*, and a mask *won’t stop it*.',
    hi: '*ओज़ोन बढ़ेगी*, और मास्क इसे *नहीं रोकता*।',
  },
  doAvoid: {
    en: '*Keep windows shut* and skip exercise outdoors.',
    hi: '*खिड़कियाँ बंद रखें*, बाहर कसरत न करें।',
  },
  doNight: {
    en: '*Keep windows shut* overnight.',
    hi: 'रात भर *खिड़कियाँ बंद रखें*।',
  },
  doNightOk: {
    en: 'Windows *can stay open* overnight.',
    hi: 'रात भर *खिड़कियाँ खुली* रख सकते हैं।',
  },
  doLightOk: {
    en: '*The best time* for a run.',
    hi: 'दौड़ने का *सबसे अच्छा समय*।',
  },
  doLight: {
    en: 'Still not clean, but *the best time* to step out.',
    hi: 'साफ़ नहीं, पर बाहर निकलने का *सबसे अच्छा समय*।',
  },
  doPast: {
    en: 'That part of the day is over.',
    hi: 'दिन का यह हिस्सा बीत चुका है।',
  },

  /* A station and the forecast tell different stories: only now is described. */
  nowOk: { en: 'Good for a walk right now', hi: 'अभी टहलने के लिए अच्छा' },
  nowCaution: { en: 'Easy walks for now', hi: 'अभी हल्का टहलना ठीक' },
  nowAvoid: { en: 'Stay in for now', hi: 'अभी घर पर रहें' },

  /* The useful line. */
  inWorse: { en: 'Air gets heavier in {d}', hi: '{d} में हवा भारी होगी' },
  inBetter: { en: 'Air eases in {d}', hi: '{d} में हवा हल्की होगी' },
  inLightest: {
    en: 'Lightest air starts in {d}',
    hi: '{d} में सबसे हल्की हवा',
  },
  mostlyParticles: {
    en: 'Mostly from fine dust and smoke',
    hi: 'ज़्यादातर महीन धूल और धुएँ से',
  },
  mostlyOzone: { en: 'Mostly from ozone', hi: 'ज़्यादातर ओज़ोन से' },
  steadyNight: {
    en: 'Air stays steady until morning',
    hi: 'सुबह तक हवा ऐसी ही रहेगी',
  },
  forecastLower: {
    en: 'The forecast reads lower than the station',
    hi: 'पूर्वानुमान स्टेशन से कम बता रहा है',
  },
  forecastHigher: {
    en: 'The forecast reads higher than the station',
    hi: 'पूर्वानुमान स्टेशन से ज़्यादा बता रहा है',
  },
  storyNext: { en: 'Next part of the story', hi: 'आगे बताएँ' },
  forecastAt: { en: 'Forecast for {time}', hi: '{time} का पूर्वानुमान' },
  earlierAt: { en: 'Earlier today at {time}', hi: 'आज पहले {time} पर' },
  aboutReading: { en: 'About this reading', hi: 'इस रीडिंग के बारे में' },
  hoursMinutes: { en: '{h} h {m} min', hi: '{h} घंटे {m} मिनट' },
  hours: { en: '{h} h', hi: '{h} घंटे' },
  minutes: { en: '{m} min', hi: '{m} मिनट' },
} as const;

export type DayKey = keyof typeof DAY;
export const DAY_COPY: CopyTable<DayKey> = DAY;

/** The paragraph. *Key words* are set dark, the rest soft. {head} is one of the head* lines with its {air} filled in. */
const P = {
  air0: { en: 'Clean air', hi: 'हवा साफ़' },
  air1: { en: 'Fair air', hi: 'हवा ठीक-ठाक' },
  air2: { en: 'A little heavy', hi: 'हवा थोड़ी भारी' },
  air3: { en: 'Heavy air', hi: 'हवा भारी' },
  air4: { en: 'Very heavy air', hi: 'हवा बहुत भारी' },
  air5: { en: 'Hazardous air', hi: 'हवा खतरनाक' },
  start0: { en: 'A clean start', hi: 'हवा साफ़' },
  start1: { en: 'A fair start', hi: 'हवा ठीक-ठाक' },
  start2: { en: 'A slightly heavy start', hi: 'हवा थोड़ी भारी' },
  start3: { en: 'A heavy start', hi: 'हवा भारी' },
  start4: { en: 'A very heavy start', hi: 'हवा बहुत भारी' },
  start5: { en: 'A hazardous start', hi: 'हवा खतरनाक' },
  headStart: { en: '*{air}* in {place}', hi: '{place} में आज सुबह *{air}*' },
  headNow: { en: '*{air}* in {place} now', hi: '{place} में अभी *{air}*' },
  headNight: {
    en: '*{air}* in {place} tonight',
    hi: '{place} में रात में *{air}*',
  },
  headAt: {
    en: '*{air}* in {place} at {time}',
    hi: '{place} में {time} पर *{air}*',
  },

  only: { en: '{head}.', hi: '{head} है।' },
  onlyPast: { en: '{head}.', hi: '{head} थी।' },
  onlyAhead: { en: '{head}.', hi: '{head} रहेगी।' },
  worse: {
    en: '{head}, and *worse from {time}*.',
    hi: '{head} है, और *{time} से ज़्यादा भारी* होगी।',
  },
  worseStart: {
    en: '{head}, then *worse from {time}*.',
    hi: '{head} है, फिर *{time} से ज़्यादा भारी* होगी।',
  },
  better: {
    en: '{head}, *easing from {time}*.',
    hi: '{head} है, *{time} से हल्की* होगी।',
  },
  clearer: {
    en: '{head}, *cleaner from {time}*.',
    hi: '{head} है, *{time} से साफ़* होगी।',
  },
  light: {
    en: '{head}, and *lightest {span}*.',
    hi: '{head} है, *{span} तक सबसे हल्की* रहेगी।',
  },
  lightNow: {
    en: '{head}, but *lightest until {time}*.',
    hi: '{head} है, पर *{time} तक सबसे हल्की* है।',
  },
  steady: {
    en: '{head}, with *little change* ahead.',
    hi: '{head} है, और आगे *ज़्यादा बदलाव नहीं*।',
  },
  steadyOk: {
    en: '{head}, and it *stays that way*.',
    hi: '{head} है, और *ऐसी ही रहेगी*।',
  },
  peakAhead: {
    en: '*The heaviest air today* comes at {time}.',
    hi: '*आज की सबसे भारी हवा* {time} पर होगी।',
  },
  peakNow: {
    en: 'This is *the heaviest air today* in {place}.',
    hi: '{place} में यह *आज की सबसे भारी हवा* है।',
  },

  outBefore: {
    en: 'Get outside *before then*.',
    hi: '*उससे पहले* बाहर हो आएँ।',
  },
  backBefore: { en: 'Head back *before then*.', hi: '*उससे पहले* लौट आएँ।' },
  stayUntil: { en: '*Stay in* until then.', hi: 'तब तक *घर पर रहें*।' },
  stayUntilTime: {
    en: '*Stay in*, windows shut, *until about {time}*.',
    hi: '*करीब {time} तक घर पर रहें*, खिड़कियाँ बंद।',
  },
  saveFor: {
    en: 'Save the long walk *for then*.',
    hi: 'लंबी सैर *तब के लिए* रखें।',
  },
  tripsFor: {
    en: 'Keep any trip out *for then*.',
    hi: 'बाहर का काम *तब के लिए* रखें।',
  },
  goNow: {
    en: 'Step out *now* if you need to.',
    hi: 'बाहर जाना हो तो *अभी* जाएँ।',
  },
  goOk: {
    en: '*A good time* to be outside.',
    hi: 'बाहर निकलने का *अच्छा समय*।',
  },
  goCaution: {
    en: '*Easy walks* are fine, windows shut.',
    hi: '*हल्का टहलना* ठीक है, खिड़कियाँ बंद।',
  },
  goAvoid: { en: '*Stay in*, windows shut.', hi: '*घर पर रहें*, खिड़कियाँ बंद।' },
  nightOk: {
    en: 'Windows *can stay open*.',
    hi: 'खिड़कियाँ *खुली रख सकते हैं*।',
  },
  nightShut: {
    en: '*Keep windows shut* until morning.',
    hi: 'सुबह तक *खिड़कियाँ बंद रखें*।',
  },

  thenLighter: { en: '*Lighter* than now.', hi: '*अभी से हल्की*।' },
  thenHeavier: { en: '*Heavier* than now.', hi: '*अभी से भारी*।' },
  thenSame: { en: '*Much the same* as now.', hi: '*लगभग अभी जैसी*।' },

  recapEased: {
    en: '*Today peaked at {n}* around {time}, then eased.',
    hi: '*आज का चरम {n}* रहा, {time} के आसपास, फिर हवा हल्की हुई।',
  },
  recapPeak: {
    en: '*Today peaked at {n}* around {time}.',
    hi: '*आज का चरम {n}* रहा, {time} के आसपास।',
  },
  recapFlat: {
    en: '*Today stayed steady*, near {n}.',
    hi: '*आज हवा एक जैसी रही*, {n} के आसपास।',
  },
  tomorrowSteady: {
    en: 'Tomorrow looks *steady, near {n}*.',
    hi: 'कल *स्थिर, {n} के आसपास* रहेगी।',
  },
  tomorrowSteadier: {
    en: 'Tomorrow looks *steadier, near {n}*.',
    hi: 'कल *ज़्यादा स्थिर, {n} के आसपास* रहेगी।',
  },
  tomorrowHeavier: {
    en: 'Tomorrow looks *heavier, near {n}*.',
    hi: 'कल *ज़्यादा भारी, {n} के आसपास* रहेगी।',
  },
  tomorrowLighter: {
    en: 'Tomorrow looks *lighter, near {n}*.',
    hi: 'कल *हल्की, {n} के आसपास* रहेगी।',
  },
  tomorrowSame: {
    en: 'Tomorrow looks *much the same*.',
    hi: 'कल भी *लगभग ऐसी ही* रहेगी।',
  },
} as const;

export type ParaKey = keyof typeof P;
export const PARA: CopyTable<ParaKey> = P;
