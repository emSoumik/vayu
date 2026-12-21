/**
 * Equilibrium-driven headline composer for Today.
 * Turns live AQI, pollutant dominance, short-term momentum, multi-day same-hour baseline,
 * forward stability, and sustained shifts into concise, deterministic, trilingual sentences
 * that work for any city and any condition without contradicting the Cleanest window below.
 */
import type { AirPollutant } from '../../components/now/airReading';
import type { AirSeries, PollutantId } from '../../lib/air/airSeries';
import type { DaySlot } from '../../lib/air/dayTimeline';
import { deviceTimeZone } from '../../lib/air/time';
import { isBuiltInLang } from '../../i18n/catalog';
import { getInstalledPack } from '../../i18n/packs';
import type { Lang, StringKey } from '../../i18n/useI18n';
import type { Vars } from '../../i18n/translate';
import {
  ADVICE_TEMPLATES,
  FOLLOW_TEMPLATES,
  HEADLINE_COPY,
  LEAD_TEMPLATES,
  WHEN_PART,
  WHEN_STATIC,
  formatCopy,
  type AdviceBucket,
  type FollowBucket,
  type HeadlineKey,
  type LeadBucket,
  type Trilingual,
  type VariantList,
} from './headline/copy';
import {
  HORIZON,
  aheadOf,
  extractEquilibrium,
  hashSeed,
  intensityOf,
  intraShiftOf,
  outlookOf,
  partOfDayOf,
  type AheadPoint,
  type AirEquilibrium,
  type Outlook,
} from './headline/signals';

import { bandIndex } from '../theme';

export {
  HEADLINE_COPY,
  HORIZON,
  aheadOf,
  extractEquilibrium,
  intensityOf,
  intraShiftOf,
  outlookOf,
  partOfDayOf,
};
export type { AheadPoint, AirEquilibrium, HeadlineKey, Outlook };

type LeadSignal = 'state' | 'driver' | 'momentum' | 'baseline';

export interface HeadlineInput {
  aqi: number | null;
  scrub: number | null;
  nowHour: number;
  nowAqi?: number | null;
  place: string;
  ahead: AheadPoint[];
  lang: Lang;
  s: (key: StringKey, vars?: Vars) => string;
  hourLabel: (hour: number) => string;
  t?: (key: HeadlineKey, vars?: Vars) => string;
  series?: AirSeries | null;
  slots?: (DaySlot | undefined)[] | null;
  pollutants?: readonly AirPollutant[] | null;
  nowMs?: number;
  timeZone?: string;
}

export interface ComposedHeadline {
  /** Short 1-2 line display headline (24px). */
  lead: string;
  /** Quiet supporting line underneath (15px): equilibrium outlook, context, and/or tailored advice. */
  detail: string | null;
  /** Combined lead + equilibrium follow-up for single-string callers. */
  headline: string;
  advice: string | null;
  equilibrium: AirEquilibrium | null;
}

const PAST_LEAD: readonly LeadBucket[] = [
  'pastClean',
  'pastMod',
  'pastElevated',
  'pastHeavy',
  'pastSevere',
  'pastExtreme',
];

const DRIVER_LEAD: Record<
  PollutantId,
  readonly [LeadBucket, LeadBucket, LeadBucket]
> = {
  pm25: ['pm25Mod', 'pm25High', 'pm25Severe'],
  pm10: ['pm10Mod', 'pm10High', 'pm10Severe'],
  o3: ['o3Mod', 'o3High', 'o3High'],
  no2: ['no2Mod', 'no2High', 'no2High'],
};

const SENSITIVE_ADVICE: Record<PollutantId, AdviceBucket> = {
  pm25: 'sensitivePm25',
  pm10: 'sensitivePm10',
  o3: 'sensitiveO3',
  no2: 'sensitiveNo2',
};

const UNHEALTHY_ADVICE: Record<PollutantId, AdviceBucket> = {
  pm25: 'unhealthyPm25',
  pm10: 'unhealthyPm10',
  o3: 'unhealthyO3',
  no2: 'unhealthyNo2',
};

const PAST_DRIVER: Record<PollutantId, FollowBucket> = {
  pm25: 'pastDriverPm25',
  pm10: 'pastDriverPm10',
  o3: 'pastDriverO3',
  no2: 'pastDriverNo2',
};

export function secondOf(
  band: number,
  outlook: Outlook | null,
): 'okGood' | 'okFair' | Outlook['kind'] | null {
  if (outlook) return outlook.kind;
  return band === 0 ? 'okGood' : band === 1 ? 'okFair' : null;
}

function pick(
  list: VariantList,
  seed: number,
  salt: number,
  lang?: Lang,
): Trilingual {
  let pool: VariantList = list;
  if (lang && !isBuiltInLang(lang)) {
    const pack = getInstalledPack(lang);
    if (pack) {
      const nativeReady = list.filter((item) => Boolean(pack.entries[item.en]));
      if (nativeReady.length > 0) pool = nativeReady;
    }
  }
  const mixed = Math.imul(seed ^ (salt * 0x9e3779b1), 0x85ebca6b) >>> 0;
  return pool[mixed % pool.length];
}

function whenText(
  eq: AirEquilibrium,
  lang: Lang,
  hourLabel: (h: number) => string,
  seed: number,
): string {
  if (eq.temporal !== 'now') {
    return formatCopy(WHEN_STATIC.atTime, lang, { time: hourLabel(eq.hour) });
  }
  const bucket: VariantList =
    eq.partOfDay === 'night' && eq.hour < 5
      ? WHEN_PART.lateNight
      : WHEN_PART[eq.partOfDay];
  return formatCopy(pick(bucket, seed, 1, lang), lang);
}

function selectLead(
  eq: AirEquilibrium,
  seed: number,
): { bucket: LeadBucket; expresses: LeadSignal } {
  if (eq.temporal === 'past')
    return { bucket: PAST_LEAD[eq.band] ?? 'pastExtreme', expresses: 'state' };
  if (eq.driver?.dominant && eq.band >= 1) {
    const tier = eq.band === 1 ? 0 : eq.band <= 3 ? 1 : 2;
    return { bucket: DRIVER_LEAD[eq.driver.id][tier], expresses: 'driver' };
  }
  if (eq.band <= 1 && eq.momentum === 'clearing' && seed % 3 !== 0) {
    return {
      bucket: eq.band === 0 ? 'clearingGood' : 'clearingMod',
      expresses: 'momentum',
    };
  }
  if (eq.band <= 1 && eq.baseline === 'cleaner' && seed % 2 === 0) {
    return {
      bucket: eq.band === 0 ? 'fresherClean' : 'fresherMod',
      expresses: 'baseline',
    };
  }
  return { bucket: eq.intensity, expresses: 'state' };
}

function selectFollow(
  eq: AirEquilibrium,
  leadExpresses: LeadSignal,
): { bucket: FollowBucket; time?: { hour: number; tomorrow: boolean } } | null {
  if (eq.temporal === 'past') return null;
  if (eq.outlook) {
    const bucket: FollowBucket =
      eq.outlook.kind === 'better'
        ? eq.outlook.toBand <= 1
          ? 'betterClear'
          : 'betterEase'
        : eq.outlook.toBand === 1
          ? 'worseMild'
          : 'worseHeavy';
    return {
      bucket,
      time: { hour: eq.outlook.hour, tomorrow: eq.outlook.tomorrow },
    };
  }
  if (eq.intraShift) {
    return {
      bucket: eq.intraShift.kind === 'better' ? 'intraBetter' : 'intraWorse',
      time: { hour: eq.intraShift.hour, tomorrow: eq.intraShift.tomorrow },
    };
  }
  if (
    (eq.baseline === 'cleaner' || eq.baseline === 'heavier') &&
    leadExpresses !== 'baseline'
  ) {
    return {
      bucket: eq.baseline === 'cleaner' ? 'baselineCleaner' : 'baselineHeavier',
    };
  }
  if (
    (eq.momentum === 'clearing' || eq.momentum === 'building') &&
    leadExpresses !== 'momentum'
  ) {
    return {
      bucket:
        eq.momentum === 'clearing' ? 'momentumClearing' : 'momentumBuilding',
    };
  }
  if (eq.stability === 'volatile') return { bucket: 'stabilityVolatile' };
  return steadyFollow(eq);
}

function steadyFollow(eq: AirEquilibrium): { bucket: FollowBucket } | null {
  const isNight = eq.partOfDay === 'night';
  if (eq.stability === 'calm') {
    if (eq.band === 0)
      return { bucket: isNight ? 'calmGoodNight' : 'calmGoodDay' };
    if (eq.band === 1)
      return {
        bucket: eq.intensity === 'light' ? 'calmFairLight' : 'calmFairBorder',
      };
    return { bucket: 'calmElevated' };
  }
  if (eq.band === 0)
    return { bucket: isNight ? 'steadyGoodNight' : 'steadyGoodDay' };
  if (eq.band === 1)
    return {
      bucket: eq.intensity === 'light' ? 'steadyFairLight' : 'steadyFairBorder',
    };
  return null;
}

function selectAdvice(eq: AirEquilibrium): AdviceBucket | null {
  if (eq.temporal === 'past' || eq.band < 2) return null;
  if (eq.band >= 5) return 'hazardous';
  if (eq.band === 4) return 'veryUnhealthy';
  if (eq.band === 3)
    return eq.driver?.dominant
      ? UNHEALTHY_ADVICE[eq.driver.id]
      : 'unhealthyGeneral';
  return eq.driver?.dominant
    ? SENSITIVE_ADVICE[eq.driver.id]
    : 'sensitiveGeneral';
}

function selectPastFollow(eq: AirEquilibrium): FollowBucket[] {
  const buckets: FollowBucket[] = [];
  if (eq.nowAqi != null && Number.isFinite(eq.nowAqi)) {
    const diff = Math.round(eq.nowAqi) - eq.aqi;
    const moveBand = Math.max(
      10,
      Math.round(Math.max(eq.aqi, eq.nowAqi) * 0.1),
    );
    if (diff >= moveBand) {
      buckets.push('pastBetterThanNow');
    } else if (diff <= -moveBand) {
      buckets.push(
        bandIndex(eq.nowAqi) <= 1 ? 'pastWorseCleared' : 'pastWorseThanNow',
      );
    } else {
      buckets.push('pastSameAsNow');
    }
  }
  if (eq.driver?.dominant && eq.band >= 1) {
    buckets.push(PAST_DRIVER[eq.driver.id]);
  } else if (eq.momentum === 'clearing') {
    buckets.push('pastMomentumClearing');
  } else if (eq.momentum === 'building') {
    buckets.push('pastMomentumBuilding');
  } else if (eq.baseline === 'cleaner') {
    buckets.push('baselineCleaner');
  } else if (eq.baseline === 'heavier') {
    buckets.push('baselineHeavier');
  } else if (buckets.length === 0) {
    buckets.push('pastSteadyHold');
  }
  return buckets;
}

export function composeHeadline(input: HeadlineInput): ComposedHeadline {
  const {
    aqi,
    scrub,
    nowHour,
    nowAqi,
    place,
    ahead,
    lang,
    s,
    hourLabel,
    series,
    slots,
    pollutants,
  } = input;
  if (scrub != null && aqi == null) {
    const msg = s('hourNoData');
    return {
      lead: msg,
      detail: null,
      headline: msg,
      advice: null,
      equilibrium: null,
    };
  }
  if (aqi == null || !Number.isFinite(aqi)) {
    const msg = s('airNoValue');
    return {
      lead: msg,
      detail: null,
      headline: msg,
      advice: null,
      equilibrium: null,
    };
  }

  const timeZone = input.timeZone ?? series?.timeZone ?? deviceTimeZone();
  const nowMs = input.nowMs ?? Date.now();
  const eq = extractEquilibrium({
    aqi,
    scrub,
    nowHour,
    nowAqi,
    ahead,
    series,
    slots,
    pollutants,
    nowMs,
    timeZone,
  });
  const seed = hashSeed([
    place.trim().toLowerCase(),
    eq.dateKey,
    eq.hour,
    eq.band,
    eq.intensity,
    eq.driver?.dominant ? eq.driver.id : 'none',
    eq.outlook?.kind ?? eq.intraShift?.kind ?? 'none',
    eq.momentum,
    eq.baseline,
  ]);

  const leadChoice = selectLead(eq, seed);
  const when = whenText(eq, lang, hourLabel, seed);
  const lead = formatCopy(
    pick(LEAD_TEMPLATES[leadChoice.bucket], seed, 2, lang),
    lang,
    { place, when },
  );

  if (eq.temporal === 'past') {
    const pastParts = selectPastFollow(eq).map((bucket, idx) =>
      formatCopy(pick(FOLLOW_TEMPLATES[bucket], seed, 3 + idx, lang), lang),
    );
    const detail = pastParts.join(' ') || null;
    const headline = detail ? `${lead} ${detail}` : lead;
    return { lead, detail, headline, advice: null, equilibrium: eq };
  }

  const follow = selectFollow(eq, leadChoice.expresses);
  const followSentence = follow
    ? renderFollow(follow, lang, hourLabel, seed)
    : '';
  const headline = followSentence ? `${lead} ${followSentence}` : lead;

  const adviceBucket = selectAdvice(eq);
  const advice = adviceBucket
    ? formatCopy(pick(ADVICE_TEMPLATES[adviceBucket], seed, 4, lang), lang)
    : null;
  const detail = [followSentence, advice].filter(Boolean).join(' ') || null;
  return { lead, detail, headline, advice, equilibrium: eq };
}

function renderFollow(
  follow: { bucket: FollowBucket; time?: { hour: number; tomorrow: boolean } },
  lang: Lang,
  hourLabel: (h: number) => string,
  seed: number,
): string {
  const time = follow.time
    ? follow.time.tomorrow
      ? formatCopy(WHEN_STATIC.tomorrowAt, lang, {
          time: hourLabel(follow.time.hour),
        })
      : hourLabel(follow.time.hour)
    : '';
  return formatCopy(
    pick(FOLLOW_TEMPLATES[follow.bucket], seed, 3, lang),
    lang,
    { time },
  );
}

export function headlineOf(input: HeadlineInput): string {
  return composeHeadline(input).headline;
}
