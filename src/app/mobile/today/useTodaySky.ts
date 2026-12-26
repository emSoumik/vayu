/** The sky behind Today: which hour and which air it paints, and the text colours that stay readable on it. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  glideSkyHour,
  hourIn,
  setSkyHour,
  setSkyLook,
  useAtSkyHour,
} from '../chrome/skyClock';
import { arcText, skyText } from '../chrome/skyPalette';
import { useHomeTheme } from '../themes/store';
import type { DayPlan } from './day/plan';
import type { TodayAir } from './useTodayAir';

export function useTodaySky(
  { shown, scrub, minuteKey, timeZone }: TodayAir,
  plan: DayPlan | null,
) {
  const skyStyle = useHomeTheme();
  // Horizon paints the hour: the place's local time, or the hour being scrubbed.
  // A line of the day being told turns the sky to its own middle hour and its heaviest air.
  const [look, setLook] = useState<number | null>(null);
  const told = look == null ? null : (plan?.stretches[look] ?? null);
  const toldAqi = told?.peak ?? null;
  const toldHour = told ? (told.from + told.to) / 2 : null;
  useEffect(() => setSkyLook(toldAqi), [toldAqi]);
  useEffect(() => () => setSkyLook(null), []);
  const wasTold = useRef(false);
  useEffect(() => {
    const back = wasTold.current && scrub == null;
    wasTold.current = toldHour != null;
    if (toldHour != null) return glideSkyHour(toldHour);
    if (back) return glideSkyHour(hourIn(Date.now(), timeZone));
    setSkyHour(
      scrub != null ? scrub + 0.5 : hourIn(minuteKey * 60_000, timeZone),
    );
  }, [scrub, minuteKey, timeZone, toldHour]);
  const primarySkyText = useAtSkyHour((h) =>
    skyText(toldAqi ?? shown, skyStyle, h),
  );
  const headerArcText = useAtSkyHour((h) =>
    arcText(toldAqi ?? shown, skyStyle, h),
  );
  // The sky's text colours reach everything on it (the hero, the dial, the header and the pull indicator) through these variables.
  const colours = {
    ['--sky-text' as string]: primarySkyText,
    ['--sky-glow' as string]:
      primarySkyText === '#FFFFFF' ? '0 1px 24px rgba(16,30,70,0.18)' : 'none',
    ['--sky-shadow' as string]:
      headerArcText === '#FFFFFF' ? '0 1px 2px rgba(10,25,60,0.35)' : 'none',
    ['--arc-text' as string]: headerArcText,
  } as CSSProperties;
  return {
    colours,
    text: primarySkyText,
    /** Shows a part of the day by its index in the plan, or null for now. */
    setLook,
  };
}
