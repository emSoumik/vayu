/** Turns a DayPlan into words. Pure: the callers pass the translators and the clock labels. */
import type { Vars } from '../../../i18n/translate';
import { bandIndex } from '../../theme';
import {
  CAUTION_UP_TO,
  OK_UP_TO,
  guideLevel,
  type GuideLevel,
} from '../sections/guide';
import { minGain } from '../sections/window';
import type { DayKey, ParaKey } from './copy';
import type { PlanKey } from './planCopy';
import { zoneOf } from './zones';
import { END_HOUR, phaseOf, type DayPlan, type Stretch } from './plan';

type Say<K extends string> = (key: K, vars?: Vars) => string;
export interface StretchText {
  /** The small line. *What* is marked, when is not. */
  title: string;
  /** The large words, with *key words* marked. */
  advice: string;
}
export type HourLabel = (hour: number) => string;

const NBSP = '\u00a0';
/** "4 pm" never breaks across lines. */
export const unbrokenHour = (label: HourLabel, hour: number) =>
  label(hour % 24).replace(/\s/g, NBSP);

/** "4 to 10 pm", "11 am to 2 pm": the shared half of the day is said once. */
export function spanText(
  a: number,
  b: number,
  label: HourLabel,
  d: Say<DayKey>,
): string {
  const [x, y] = [unbrokenHour(label, a), unbrokenHour(label, b)];
  const half = /\u00a0(\S+)$/;
  const [p, q] = [x.match(half)?.[1], y.match(half)?.[1]];
  return d('spanJoin', { a: p && p === q ? x.replace(half, '') : x, b: y });
}

/** To the nearest five: modelled numbers are not exact to the point. */
export const near = (n: number) => Math.round(n / 5) * 5;

interface ParaInput {
  plan: DayPlan | null;
  /** The number on screen, for now or for the hour being looked at. */
  aqi: number;
  nowAqi: number | null;
  nowHour: number;
  scrub: number | null;
  place: string;
  p: Say<ParaKey>;
  d: Say<DayKey>;
  label: HourLabel;
}

const GO: Record<GuideLevel, ParaKey> = {
  ok: 'goOk',
  caution: 'goCaution',
  avoid: 'goAvoid',
};

/** The paragraph, with *key words* marked. Morning looks ahead, the day says now and next, the night looks back and to tomorrow. Without a plan it speaks only of now. */
export function paragraph(input: ParaInput): string {
  const { plan, aqi, nowAqi, nowHour, scrub, place, p, d, label } = input;
  const band = bandIndex(aqi);
  const level = guideLevel(aqi) ?? 'caution';

  if (scrub != null) {
    const head = p('headAt', {
      air: p(`air${band}` as ParaKey),
      place,
      time: unbrokenHour(label, scrub),
    });
    if (scrub > nowHour) {
      const night = phaseOf(scrub) !== 'day';
      const act = night
        ? level === 'ok'
          ? 'nightOk'
          : 'nightShut'
        : GO[level];
      return `${p('onlyAhead', { head })} ${p(act)}`;
    }
    if (nowAqi == null) return p('onlyPast', { head });
    const gap = aqi - nowAqi;
    const gain = minGain(Math.max(aqi, nowAqi));
    return `${p('onlyPast', { head })} ${p(
      gap >= gain ? 'thenHeavier' : gap <= -gain ? 'thenLighter' : 'thenSame',
    )}`;
  }

  const phase = phaseOf(nowHour);
  const start = phase === 'day' && nowHour < 11;
  const head = p(
    start ? 'headStart' : phase === 'day' ? 'headNow' : 'headNight',
    { air: p(`${start ? 'start' : 'air'}${band}` as ParaKey), place },
  );
  const idle: ParaKey =
    phase === 'day' ? GO[level] : level === 'ok' ? 'nightOk' : 'nightShut';
  if (!plan) return `${p('only', { head })} ${p(idle)}`;

  if (plan.recap && plan.outlook) {
    const { recap, outlook } = plan;
    const back = recap.flat
      ? p('recapFlat', { n: near(recap.peak) })
      : p(recap.eased ? 'recapEased' : 'recapPeak', {
          n: recap.peak,
          time: unbrokenHour(label, recap.peakHour),
        });
    const ahead: Record<typeof outlook.kind, ParaKey> = {
      steady: recap.flat ? 'tomorrowSteady' : 'tomorrowSteadier',
      heavier: 'tomorrowHeavier',
      lighter: 'tomorrowLighter',
      same: 'tomorrowSame',
    };
    return `${back} ${p(ahead[outlook.kind], { n: near(outlook.aqi) })}`;
  }

  const { next } = plan;
  if (next.kind === 'worse')
    return `${p(start ? 'worseStart' : 'worse', { head, time: unbrokenHour(label, next.hour) })} ${p(
      level === 'avoid'
        ? 'goAvoid'
        : start || phase !== 'day'
          ? 'outBefore'
          : 'backBefore',
    )}`;
  if (next.kind === 'better') {
    const time = unbrokenHour(label, next.hour);
    // Inside the worst part of a day that then eases: the peak is the news.
    if (level === 'avoid' && phase === 'day' && next.peak >= aqi) {
      const lead =
        next.peakHour === nowHour
          ? p('peakNow', { place })
          : next.peakHour > nowHour && next.peak - aqi >= 5
            ? p('peakAhead', { time: unbrokenHour(label, next.peakHour) })
            : null;
      if (lead) return `${lead} ${p('stayUntilTime', { time })}`;
    }
    const clean = plan.stretches.some(
      (s) => s.from === next.hour && s.level === 'ok',
    );
    return `${p(clean ? 'clearer' : 'better', { head, time })} ${p(
      level === 'avoid' ? 'stayUntil' : 'saveFor',
    )}`;
  }
  if (next.kind === 'light') {
    if (next.now)
      return `${p('lightNow', { head, time: unbrokenHour(label, next.to) })} ${p(
        level === 'ok' ? 'goOk' : 'goNow',
      )}`;
    return `${p('light', {
      head,
      span: spanText(next.from, next.to, label, d),
    })} ${p(level === 'ok' ? 'saveFor' : 'tripsFor')}`;
  }
  // Nothing changes, so the advice already says what to do.
  return p(level === 'ok' ? 'steadyOk' : 'steady', { head });
}

/** Title and one line of advice for a stretch. */
export function stretchText(
  plan: DayPlan,
  index: number,
  d: Say<DayKey>,
  label: HourLabel,
): { title: string; advice: string } {
  const s = plan.stretches[index];
  const past = index < plan.current;
  const first = index === 0;
  const last = s.to >= END_HOUR;
  const night = last && s.from >= 20;
  const what = d(
    past
      ? s.level === 'ok'
        ? 'pastOk'
        : s.level === 'caution'
          ? 'pastCaution'
          : 'pastAvoid'
      : s.lightest
        ? s.level === 'ok'
          ? 'freshest'
          : 'lightest'
        : night && s.eases
          ? 'eases'
          : s.level,
  );
  const from = unbrokenHour(label, s.from);
  const to = unbrokenHour(label, s.to);
  const span = spanText(s.from, s.to, label, d);
  const running =
    !plan.tomorrow && plan.phase === 'day' && index === plan.current;
  const t = plan.tomorrow;
  const title = running
    ? last
      ? d('restOfDay', { what })
      : d('until', { what, to })
    : first && last
      ? d(t ? 'allTomorrow' : 'allToday', { what })
      : first && t
        ? d('untilTomorrow', { what, to })
        : last
          ? d(t ? 'fromTomorrow' : 'from', { what, from })
          : d(t ? 'rangeTomorrow' : 'range', { what, span });
  return { title, advice: d(past ? 'doPast' : adviceKey(s, night)) };
}

function adviceKey(s: Stretch, night: boolean): DayKey {
  if (s.lightest) return s.level === 'ok' ? 'doLightOk' : 'doLight';
  if (s.level === 'avoid')
    return s.cause === 'ozone'
      ? 'doOzone'
      : s.cause === 'pm'
        ? 'doPm'
        : 'doAvoid';
  if (night) return s.level === 'ok' ? 'doNightOk' : 'doNight';
  return s.level === 'ok' ? 'doOk' : 'doCaution';
}

/** What to do now, when a station leads and the forecast does not match it. The measured number is particles only, so an N95 is fair advice. */
function nowText(
  aqi: number,
  nowHour: number,
  d: Say<DayKey>,
): { title: string; advice: string } {
  const level = guideLevel(aqi) ?? 'caution';
  const night = phaseOf(nowHour) !== 'day';
  return {
    title: d(
      level === 'ok'
        ? 'nowOk'
        : level === 'caution'
          ? 'nowCaution'
          : 'nowAvoid',
    ),
    advice: d(
      level === 'avoid'
        ? 'doPm'
        : level === 'ok'
          ? night
            ? 'doNightOk'
            : 'doOk'
          : night
            ? 'doNight'
            : 'doCaution',
    ),
  };
}

/** Everything true right now, a line each: what to do, what it means for sensitive people, and how far the air is past the last limit. */
export function nowLines(
  aqi: number,
  nowHour: number,
  d: Say<DayKey>,
  t: Say<PlanKey>,
): StretchText[] {
  const now = nowText(aqi, nowHour, d);
  const zone = zoneOf(aqi);
  const lines = [
    { title: `*${now.title}*`, advice: now.advice },
    { title: `*${t('sensitive')}*`, advice: `*${t(`sens${zone}`)}*` },
  ];
  if (zone >= 2) {
    const limit = zone === 3 ? CAUTION_UP_TO : OK_UP_TO;
    lines.push({
      // The distance is the news here, so it is the large part.
      title: `*${t(zone === 3 ? 'zone2' : 'zone1')}* ${t('upTo', { n: limit })}`,
      advice: `*${t(zone === 3 ? 'overWalk' : 'overRun', { n: Math.round(aqi) - limit })}*`,
    });
  }
  return lines;
}

/** "1 h 30 min", to the nearest five minutes. */
export function durationText(ms: number, d: Say<DayKey>): string {
  const total = Math.max(5, Math.round(ms / 300_000) * 5);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h && m
    ? d('hoursMinutes', { h, m })
    : h
      ? d('hours', { h })
      : d('minutes', { m });
}

/** What the air does next, and how soon. Null when there is nothing worth saying. */
export function usefulLine(
  plan: DayPlan,
  nowMs: number,
  d: Say<DayKey>,
): string | null {
  const c = plan.change;
  if (!c) return null;
  if (c.kind === 'steady') {
    // By day the paragraph has just said nothing changes: say why the air is as it is instead.
    if (plan.phase === 'night') return d('steadyNight');
    const { level, cause } = plan.stretches[plan.current];
    if (level === 'ok' || !cause) return null;
    return d(cause === 'ozone' ? 'mostlyOzone' : 'mostlyParticles');
  }
  const time = durationText(c.at - nowMs, d);
  return d(
    c.kind === 'worse'
      ? 'inWorse'
      : c.kind === 'better'
        ? 'inBetter'
        : 'inLightest',
    { d: time },
  );
}
