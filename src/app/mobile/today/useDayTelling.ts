/** What Today says about the air: the paragraph, what follows it, the plan behind the line, and the best hour to air the room. */
import { useMemo } from 'react';
import { isBuiltInLang } from '../../i18n/catalog';
import { useI18n } from '../../i18n/useI18n';
import { localHour } from '../../lib/air/time';
import { useCopy } from '../copy';
import { hourLabel } from '../helpers';
import { DAY_COPY, PARA } from './day/copy';
import { dayPlan } from './day/plan';
import { story } from './day/story';
import { storySay } from './day/storyCopy';
import { useSettled } from './day/useSettled';
import { paragraph, usefulLine } from './day/words';
import { aheadOf, composeHeadline } from './headline';
import { airOutAt, bestTimeOf } from './sections/bestWindow';
import type { TodayAir } from './useTodayAir';

/** While another hour is looked at, the paragraph says only that. */
const NO_MORE: readonly string[] = [];
export function useDayTelling({
  place,
  timeZone,
  reading,
  live,
  kind,
  stationNow,
  devAqi,
  nowAqi,
  shown,
  pols,
  slots,
  seriesState,
  activeSeries,
  range,
  view,
  minuteKey,
  nowHour,
  scrub,
}: TodayAir) {
  const { s, lang, packRevision } = useI18n();
  const selectedHour = scrub ?? nowHour;
  const nowMs = minuteKey * 60_000;
  const isPastScrub = scrub != null && scrub < nowHour;
  // A station that disagrees with the model gets a headline with no forecast and no modelled pollutant, so it never says "rising to 120" or blames ozone beside a measured 180.
  const quiet = stationNow.disagree;
  const ahead = useMemo(
    () =>
      isPastScrub || quiet
        ? []
        : aheadOf(activeSeries, slots, selectedHour, nowMs, timeZone),
    [isPastScrub, quiet, activeSeries, slots, selectedHour, nowMs, timeZone],
  );
  const { lead, detail } = useMemo(
    () =>
      composeHeadline({
        aqi: shown,
        scrub,
        nowHour,
        nowAqi,
        place,
        ahead,
        lang,
        s,
        hourLabel: (h) => hourLabel(h, lang),
        series: quiet ? null : activeSeries,
        slots: quiet ? null : slots,
        pollutants: quiet ? null : pols,
        nowMs,
        timeZone: timeZone,
      }),
    // packRevision ensures the Today headline refreshes as soon as a pack or background batch finishes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      shown,
      scrub,
      nowHour,
      nowAqi,
      place,
      ahead,
      lang,
      s,
      activeSeries,
      slots,
      quiet,
      pols,
      nowMs,
      timeZone,
      packRevision,
    ],
  );

  // The day in stretches, from the same modelled series as Cleanest and the chart. A leading station is a 24-hour average, so its number never replaces the model's hour here.
  const modelNow = stationNow.aqi == null ? nowAqi : null;
  const plan = useMemo(
    () =>
      dayPlan({
        series: activeSeries,
        nowMs,
        timeZone: timeZone,
        nowAqi: modelNow,
      }),
    [activeSeries, nowMs, timeZone, modelNow],
  );
  const para = useCopy(PARA);
  const dayCopy = useCopy(DAY_COPY);
  const text = useMemo(() => {
    if (!live && scrub == null) return null;
    // The paragraph is written by hand in English and Hindi; a downloaded language keeps the headline its pack has native words for.
    if (shown == null || !isBuiltInLang(lang))
      return detail ? `*${lead}* ${detail}` : `*${lead}*`;
    return paragraph({
      plan: quiet ? null : plan,
      aqi: shown,
      nowAqi,
      nowHour,
      scrub,
      place,
      p: para,
      d: dayCopy,
      label: (h) => hourLabel(h, lang),
    });
  }, [
    live,
    scrub,
    shown,
    lang,
    detail,
    lead,
    quiet,
    plan,
    nowAqi,
    nowHour,
    place,
    para,
    dayCopy,
  ]);
  const more = useMemo(
    () =>
      scrub != null || shown == null || !isBuiltInLang(lang)
        ? []
        : story({
            plan: quiet ? null : plan,
            series: activeSeries,
            quiet,
            aqi: shown,
            modelled: stationNow.aqi == null,
            nowMs,
            timeZone: timeZone,
            say: storySay(lang, place),
            d: dayCopy,
            label: (h) => hourLabel(h, lang),
          }),
    [
      scrub,
      shown,
      lang,
      quiet,
      plan,
      activeSeries,
      stationNow.aqi,
      nowMs,
      timeZone,
      dayCopy,
      place,
    ],
  );
  // While a finger moves through the hours the words wait for it to rest.
  const calmText = useSettled(text, scrub != null ? 160 : 0);
  const useful =
    kind !== 'modelled' || devAqi != null || !plan
      ? null
      : quiet && stationNow.aqi != null && reading?.aqi != null
        ? dayCopy(
            reading.aqi < stationNow.aqi ? 'forecastLower' : 'forecastHigher',
          )
        : usefulLine(plan, nowMs, dayCopy);
  const airOut = useMemo(() => {
    const best = bestTimeOf(
      seriesState,
      range === 'day' ? view : null,
      new Date(nowMs),
    );
    const at = airOutAt(best);
    return at != null && best.kind === 'window'
      ? hourLabel(localHour(at, best.timeZone), lang)
      : null;
  }, [seriesState, range, view, nowMs, lang]);

  return {
    text: calmText,
    more: calmText === text ? more : NO_MORE,
    aside: useful,
    plan,
    quiet,
    airOut,
  };
}
