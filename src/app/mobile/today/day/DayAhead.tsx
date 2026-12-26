/** Under the paragraph: the day in lines with their advice, and the full guide behind it. Owns no data; Today passes the plan. */
import { useCallback, useMemo, useState } from 'react';
import { useI18n } from '../../../i18n/useI18n';
import { Overlay, Tray } from '../../chrome/Tray';
import { useCopy } from '../../copy';
import { bandOf, hourLabel } from '../../helpers';
import { GuideList } from '../sections/GuideList';
import { guideFor } from '../sections/guide';
import { COPY as GUIDE_COPY } from '../sections/guideCopy';
import { DAY_COPY } from './copy';
import type { Vars } from '../../../i18n/translate';
import type { DayKey } from './copy';
import { DayLines, DayLinesSkeleton } from './DayLines';
import type { DayPlan } from './plan';
import { nowText, spanText, stretchText } from './words';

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
  const g = useCopy(GUIDE_COPY);
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<number | null>(null);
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
    const now = nowText(aqi, nowHour, d);
    return { ...now, title: `*${now.title}*` };
  }, [quiet, aqi, nowHour, d]);

  if (!plan) return loading ? <DayLinesSkeleton /> : null;

  // The sheet speaks for the stretch that was open; the one holding now uses the number on screen.
  const s = target == null ? null : plan.stretches[target];
  const isNow = !s || (!plan.tomorrow && target === plan.current);
  const value = isNow ? aqi : s.peak;
  const span = s ? spanText(s.from, s.to, label, d) : '';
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
        onOpen={(i) => {
          setTarget(i);
          setOpen(true);
        }}
      />
      <Overlay>
        <Tray
          open={open}
          onClose={() => setOpen(false)}
          title={
            isNow
              ? g('forNow')
              : d(plan.tomorrow ? 'sheetTomorrow' : 'sheetFor', { span })
          }
          height={380}
        >
          <GuideList
            guide={guideFor(value)}
            hue={value != null ? (bandOf(value)?.hue ?? null) : null}
            airOut={isNow ? airOut : null}
            ozone={!quiet && s?.cause === 'ozone'}
          />
        </Tray>
      </Overlay>
    </>
  );
}
