/** Under the paragraph: the day in lines with their advice, and the plan sheet behind them. Owns no data; Today passes the plan. */
import { useCallback, useMemo, useState } from 'react';
import { useI18n } from '../../../i18n/useI18n';
import { useCopy } from '../../copy';
import { hourLabel } from '../../helpers';
import { DAY_COPY } from './copy';
import type { Vars } from '../../../i18n/translate';
import type { DayKey } from './copy';
import { DayLines, DayLinesSkeleton } from './DayLines';
import type { LineBox } from './lineBox';
import { PLAN_COPY } from './planCopy';
import type { DayPlan } from './plan';
import { PlanSheet } from './PlanSheet';
import { nowLines, stretchText } from './words';

export function DayAhead({
  loading,
  plan,
  quiet,
  aqi,
  nowHour,
  scrub,
  playKey,
  active,
  airOut,
  onLook,
}: {
  /** The stretch the sky should show, or null for now. */
  onLook: (index: number | null) => void;
  loading: boolean;
  plan: DayPlan | null;
  /** The station and the forecast disagree: describe only now. */
  quiet: boolean;
  /** The number for now. */
  aqi: number | null;
  nowHour: number;
  scrub: number | null;
  playKey: string;
  active: boolean;
  /** Label of the cleanest hour worth airing the room in, or null. */
  airOut: string | null;
}) {
  const { lang } = useI18n();
  const d = useCopy(DAY_COPY);
  const t = useCopy(PLAN_COPY);
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<number | null>(null);
  const [from, setFrom] = useState<LineBox | null>(null);
  const label = useCallback((h: number) => hourLabel(h, lang), [lang]);
  const texts = useMemo(() => {
    // Marks what to do, so it can be set darker than when.
    const marked = (key: DayKey, vars?: Vars) =>
      d(key, vars?.what ? { ...vars, what: `*${vars.what}*` } : vars);
    return plan
      ? plan.stretches.map((_, i) => stretchText(plan, i, marked, label))
      : [];
  }, [plan, d, label]);
  const only = useMemo(() => {
    if (!quiet || aqi == null) return null;
    return nowLines(aqi, nowHour, d, t);
  }, [quiet, aqi, nowHour, d, t]);

  if (!plan) return loading ? <DayLinesSkeleton /> : null;

  // The sheet opens on the hour the tapped line begins; the line holding now opens on now.
  const s = target == null ? null : plan.stretches[target];
  const isNow = !s || (!plan.tomorrow && target === plan.current);
  return (
    <>
      <DayLines
        plan={plan}
        texts={texts}
        only={only}
        lookHour={scrub}
        playKey={playKey}
        playable={active && !open}
        lang={lang}
        label={d('barsAria')}
        onLook={onLook}
        onOpen={(i, box) => {
          setTarget(i);
          setFrom(box);
          setOpen(true);
        }}
      />
      <PlanSheet
        open={open}
        onClose={() => setOpen(false)}
        plan={plan}
        quiet={quiet}
        aqi={aqi}
        nowHour={nowHour}
        startHour={isNow ? null : s.from}
        airOut={airOut}
        from={from}
      />
    </>
  );
}
