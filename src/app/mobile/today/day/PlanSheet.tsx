/** Behind a line of the day: one large AQI scale. The air stands on it where it is now, the zone asked about is open with its advice for everyone, and the others say when the day gets there. */
import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useI18n } from '../../../i18n/useI18n';
import { Overlay, Tray } from '../../chrome/Tray';
import { useCopy } from '../../copy';
import { hourLabel } from '../../helpers';
import {
  AQI_STRIP,
  COLORS,
  EASE,
  SP,
  TYPE,
  bodyStyle,
  displayStyle,
} from '../../theme';
import { DAY_COPY } from './copy';
import type { DayPlan } from './plan';
import { PLAN_COPY, type PlanKey } from './planCopy';
import { spanText } from './words';
import {
  ZONE_TOPS,
  heightIn,
  hourZone,
  zoneCause,
  zoneOf,
  zoneSpans,
  type Span,
  type Zone,
} from './zones';

const CALM = 'cubic-bezier(0.4,0,0.1,1)';
const SCALE_W = 76;
const SHUT_H = 66;
const OPEN_H = 206;
const SHEET_H = 612;
/** Colours where two zones meet, so the scale runs on without a seam. */
const SEAMS = ['#A9D070', '#F0BB50', '#EF8450'] as const;
const FILL: Record<Zone, string> = {
  0: `linear-gradient(to top, ${AQI_STRIP[0]} 30%, ${SEAMS[0]})`,
  1: `linear-gradient(to top, ${SEAMS[0]}, ${AQI_STRIP[1]} 50%, ${SEAMS[1]})`,
  2: `linear-gradient(to top, ${SEAMS[1]}, ${AQI_STRIP[2]} 50%, ${SEAMS[2]})`,
  3: `linear-gradient(to top, ${SEAMS[2]}, ${AQI_STRIP[3]} 28%, ${AQI_STRIP[4]} 72%, #8A4392)`,
};
/** Lies over the zones that are not open. */
const VEIL = 'rgba(248,249,252,0.62)';
const ORDER: Zone[] = [3, 2, 1, 0];

export interface PlanSheetProps {
  open: boolean;
  onClose: () => void;
  plan: DayPlan;
  /** The station and the forecast disagree: say how far, never when. */
  quiet: boolean;
  /** The number on screen for now. */
  aqi: number | null;
  nowHour: number;
  /** Hour to open on, or null for now. */
  startHour: number | null;
  /** Label of the cleanest hour worth airing the room in, or null. */
  airOut: string | null;
}

export function PlanSheet(props: PlanSheetProps) {
  const { open, onClose, plan, quiet, aqi, nowHour } = props;
  const { lang } = useI18n();
  const t = useCopy(PLAN_COPY);
  const tomorrow = plan.tomorrow && !quiet;
  const start = plan.tomorrow
    ? 0
    : Math.max(
        0,
        plan.hours.findIndex((h) => h.hour === nowHour),
      );
  const zone = quiet && aqi != null ? zoneOf(aqi) : hourZone(plan, start);

  const title = () => {
    if (quiet) {
      if (aqi == null || zone < 2) return t('good');
      const n = Math.round(aqi) - ZONE_TOPS[zone === 3 ? 2 : 1];
      return t(zone === 3 ? 'overWalk' : 'overRun', { n });
    }
    // The two green zones ask for the same thing.
    const rank = (i: number) => Math.max(1, hourZone(plan, i));
    const turn = plan.hours.findIndex(
      (_, i) => i > start && rank(i) !== rank(start),
    );
    const time = turn < 0 ? '' : hourLabel(plan.hours[turn].hour, lang);
    if (turn >= 0 && rank(turn) > rank(start))
      return t(tomorrow ? 'tBefore' : 'before', { time });
    if (turn >= 0 && zone === 3)
      return t(tomorrow ? 'tWait' : 'wait', { time });
    const flat = (
      tomorrow ? ['tGood', 'tGentle', 'tStay'] : ['good', 'gentle', 'stay']
    ) as PlanKey[];
    return t(flat[Math.max(1, zone) - 1]);
  };

  return (
    <Overlay>
      <Tray open={open} onClose={onClose} title={title()} height={SHEET_H}>
        <Zones {...props} start={start} zone={zone} />
      </Tray>
    </Overlay>
  );
}

/** Mounted each time the sheet opens, so it always starts on what was asked about. */
function Zones({
  plan,
  quiet,
  aqi,
  startHour,
  airOut,
  start,
  zone,
}: PlanSheetProps & { start: number; zone: Zone }) {
  const { lang } = useI18n();
  const t = useCopy(PLAN_COPY);
  const d = useCopy(DAY_COPY);
  const reduce = useReducedMotion();
  const [open, setOpen] = useState<Zone>(() => {
    const i = quiet ? -1 : plan.hours.findIndex((h) => h.hour === startHour);
    return i < 0 ? zone : hourZone(plan, i);
  });
  // "4 pm" never breaks across lines.
  const label = (h: number) => hourLabel(h % 24, lang).replace(/\s/g, '\u00a0');
  const spans = quiet ? null : zoneSpans(plan, start);
  const here = !quiet && plan.tomorrow ? null : aqi;

  const spanOf = (s: Span) => {
    if (s.begun && s.last)
      return t(plan.tomorrow || start === 0 ? 'allDay' : 'rest');
    if (s.begun) return t('until', { time: label(s.to) });
    if (s.last) return t('from', { time: label(s.from) });
    return t('span', { span: spanText(s.from, s.to, label, d) });
  };
  const when = (z: Zone) => {
    if (!spans)
      return z === 3
        ? t('above', { n: ZONE_TOPS[2] })
        : t('upTo', { n: ZONE_TOPS[z] });
    // The first time is the one to plan with.
    const first = spans[z][0];
    return first
      ? spanOf(first)
      : t(plan.tomorrow ? 'notTomorrow' : 'notToday');
  };
  const advice = (z: Zone): [string, string] => {
    // The station that leads measures particles.
    const ozone = !quiet && zoneCause(plan, z, start) === 'ozone';
    const most = t(z === 3 && ozone ? 'most3Ozone' : `most${z}`);
    const air =
      z > 1 && z === zone && airOut && !quiet && !plan.tomorrow
        ? ` ${t('airOut', { time: airOut })}`
        : '';
    return [most + air, t(z === 2 && ozone ? 'sens2Ozone' : `sens${z}`)];
  };
  const body = { ...bodyStyle(lang, 16), margin: 0, lineHeight: 1.35 };
  const move = reduce ? undefined : `height 620ms ${CALM}`;

  return (
    <div>
      <div
        role="group"
        aria-label={t('aria')}
        style={{ position: 'relative', marginTop: SP.xs }}
      >
        {ORDER.map((z) => {
          const on = z === open;
          const [most, sensitive] = advice(z);
          const absent = !!spans && !spans[z].length;
          return (
            <div
              key={z}
              style={{
                display: 'grid',
                gridTemplateColumns: `${SCALE_W}px minmax(0, 1fr)`,
                columnGap: SP.lg + 2,
                height: on ? OPEN_H : SHUT_H,
                transition: move,
              }}
            >
              <div
                aria-hidden="true"
                style={{
                  position: 'relative',
                  background: FILL[z],
                  borderRadius:
                    z === 3 ? '30px 30px 0 0' : z === 0 ? '0 0 30px 30px' : 0,
                }}
              >
                {/* The other zones step back, and the open one fades into them. */}
                <span
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: 'inherit',
                    background:
                      Math.abs(z - open) > 1
                        ? VEIL
                        : `linear-gradient(to ${z > open ? 'top' : 'bottom'}, rgba(248,249,252,0), ${VEIL} 60%)`,
                    opacity: on ? 0 : 1,
                    transition: reduce ? undefined : `opacity 500ms ${CALM}`,
                  }}
                />
                {z > 0 && (
                  <span
                    style={{
                      ...bodyStyle(lang, 14),
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      bottom: -10,
                      zIndex: 1,
                      lineHeight: '20px',
                      textAlign: 'center',
                      fontWeight: 600,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {ZONE_TOPS[z - 1]}
                  </span>
                )}
                {here != null && zoneOf(here) === z && (
                  <motion.span
                    initial={reduce ? false : { opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.4, delay: 0.2, ease: EASE }}
                    style={{
                      ...displayStyle(lang, 24),
                      position: 'absolute',
                      zIndex: 2,
                      left: -6,
                      right: -6,
                      // Kept clear of the numbers where zones meet.
                      bottom: `calc(14px + ${heightIn(here)} * (100% - 72px))`,
                      height: 44,
                      display: 'grid',
                      placeItems: 'center',
                      borderRadius: 22,
                      background: '#fff',
                      boxShadow: '0 6px 18px -6px rgba(16,22,43,0.34)',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {Math.round(here)}
                  </motion.span>
                )}
              </div>
              <button
                type="button"
                className="app-focus"
                aria-expanded={on}
                aria-label={`${t(`zone${z}`)}, ${when(z)}.${here != null && zoneOf(here) === z ? ` ${t('nowAt', { n: Math.round(here) })}.` : ''}`}
                onClick={() => setOpen(z)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  minWidth: 0,
                  padding: 0,
                  overflow: 'hidden',
                  border: 'none',
                  borderRadius: 12,
                  background: 'transparent',
                  color: COLORS.ink,
                  textAlign: 'left',
                  cursor: 'pointer',
                  touchAction: 'manipulation',
                  WebkitTapHighlightColor: 'transparent',
                }}
              >
                <span
                  style={{
                    ...displayStyle(lang, 26),
                    display: 'block',
                    lineHeight: 1.2,
                    transformOrigin: 'left center',
                    transform: on ? undefined : 'scale(0.74)',
                    width: on ? '100%' : '135%',
                    color: on ? COLORS.ink : absent ? COLORS.ink3 : COLORS.ink2,
                    transition: reduce
                      ? undefined
                      : `transform 620ms ${CALM}, width 620ms ${CALM}, color 400ms ${CALM}`,
                  }}
                >
                  {t(`zone${z}`)}{' '}
                  <span
                    style={{ color: COLORS.ink3, fontWeight: on ? 600 : 500 }}
                  >
                    {when(z)}
                  </span>
                </span>
                <span
                  style={{
                    display: 'grid',
                    gridTemplateRows: on ? '1fr' : '0fr',
                    opacity: on ? 1 : 0,
                    visibility: on ? 'visible' : 'hidden',
                    transition: reduce
                      ? undefined
                      : `grid-template-rows 620ms ${CALM}, opacity 420ms ${CALM} ${on ? '120ms' : '0ms'}, visibility 420ms`,
                  }}
                >
                  <span style={{ minHeight: 0, overflow: 'hidden' }}>
                    {(
                      [
                        ['most', most],
                        ['sensitive', sensitive],
                      ] as const
                    ).map(([who, text]) => (
                      <span
                        key={who}
                        style={{ ...body, display: 'block', paddingTop: SP.md }}
                      >
                        <span style={{ display: 'block', color: COLORS.ink3 }}>
                          {t(who)}
                        </span>
                        <span
                          style={{
                            display: 'block',
                            fontWeight: 500,
                            textWrap: 'pretty',
                          }}
                        >
                          {text}
                        </span>
                      </span>
                    ))}
                  </span>
                </span>
              </button>
            </div>
          );
        })}
      </div>
      <p
        style={{
          ...bodyStyle(lang, TYPE.caption),
          color: COLORS.ink2,
          margin: `${SP.page}px 0 0`,
        }}
      >
        {t('who')} {t(quiet ? 'noTimes' : 'times')}
      </p>
    </div>
  );
}
