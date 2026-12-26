/** Behind a line of the day: one large AQI scale. The air stands on it where it is now, the zone asked about is open with its advice for everyone, and the others say when the day gets there. */
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { useReducedMotion } from 'motion/react';
import { useI18n } from '../../../i18n/useI18n';
import { Overlay, Tray } from '../../chrome/Tray';
import { useCopy } from '../../copy';
import { hourLabel } from '../../helpers';
import {
  AQI_STRIP,
  COLORS,
  DUR,
  SP,
  TYPE,
  bodyStyle,
  displayStyle,
} from '../../theme';
import { DAY_COPY } from './copy';
import type { DayPlan } from './plan';
import { PLAN_COPY, type PlanKey } from './planCopy';
import { LINE_SIZE, type LineBox } from './DayLines';
import { spanText } from './words';
import { elementScale } from '../../measure';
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
const SETTLE = 'cubic-bezier(0.32,0.72,0,1)';
/** Every part of the scale moves for this long, on one curve, so it reads as one thing. */
const MOVE_MS = 440;
const HEAD = 26;
const SCALE_W = 76;
const SHUT_H = 66;
const OPEN_H = 214;
const SHEET_H = 620;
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
const fadeTo = (side: 'top' | 'bottom') =>
  `linear-gradient(to ${side}, rgba(248,249,252,0), ${VEIL} 60%)`;
const TOTAL = OPEN_H + 3 * SHUT_H;
const MARKER_H = 44;
const ORDER: Zone[] = [3, 2, 1, 0];
const heightOf = (z: Zone, open: Zone) => (z === open ? OPEN_H : SHUT_H);
/** Where a zone starts, from the top of the scale. */
const topOf = (z: Zone, open: Zone) =>
  (3 - z) * SHUT_H + (open > z ? OPEN_H - SHUT_H : 0);

/** The marker stands at its own height in its zone, kept clear of the numbers where zones meet. */
function markerTop(aqi: number, open: Zone) {
  const z = zoneOf(aqi);
  const h = heightOf(z, open);
  const room = Math.max(0, h - MARKER_H - 28);
  return topOf(z, open) + h - 14 - MARKER_H - heightIn(aqi) * room;
}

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
  /** The line that was tapped: the sheet and its heading start there. */
  from?: LineBox | null;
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
      <Tray
        open={open}
        onClose={onClose}
        title={title()}
        height={SHEET_H}
        origin={props.from?.line}
      >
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
  from,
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
  const move = (...props: string[]) =>
    reduce
      ? undefined
      : props.map((p) => `${p} ${MOVE_MS}ms ${CALM}`).join(', ');

  // The tapped words travel to the heading, the colour grows out of that zone, and the rest follows by distance from it.
  const root = useRef<HTMLDivElement>(null);
  const arrival = useRef({ from, open });
  useLayoutEffect(() => {
    const el = root.current;
    const { from, open } = arrival.current;
    if (reduce || !el || typeof el.animate !== 'function') return;
    const head = el.querySelector<HTMLElement>(
      '[aria-expanded="true"] [data-head]',
    );
    if (from && head) {
      const k = elementScale(el);
      const range = document.createRange();
      range.selectNodeContents(head);
      const to = range.getBoundingClientRect();
      const box = head.getBoundingClientRect();
      const scale = LINE_SIZE / HEAD;
      const x = (from.words.left - to.left) / k;
      const y = (from.words.top - box.top - (to.top - box.top) * scale) / k;
      head.animate(
        [
          {
            transform: `translate(${x}px, ${y}px) scale(${scale})`,
            transformOrigin: 'left top',
          },
          { transform: 'none', transformOrigin: 'left top' },
        ],
        { duration: DUR.morphIn * 1000, easing: SETTLE },
      );
    }
    const top = topOf(open, open);
    el.querySelector('[data-bar]')?.animate(
      [
        {
          clipPath: `inset(${top}px 0px ${TOTAL - top - OPEN_H}px 0px round 30px)`,
        },
        { clipPath: 'inset(0px 0px 0px 0px round 30px)' },
      ],
      { duration: DUR.morphIn * 1000, easing: SETTLE },
    );
    el.querySelectorAll<HTMLElement>('[data-in]').forEach((part) => {
      const away = Number(part.dataset.in) - open;
      const still = part.dataset.still != null;
      part.animate(
        [
          {
            opacity: 0,
            translate: still ? '0 0' : `0 ${away > 0 ? 10 : -10}px`,
          },
          { opacity: 1, translate: '0 0' },
        ],
        {
          duration: 260,
          delay: 100 + 45 * Math.abs(away),
          easing: SETTLE,
          fill: 'backwards',
        },
      );
    });
    el.querySelector('[data-marker]')?.animate(
      [
        { opacity: 0, scale: 0.9 },
        { opacity: 1, scale: 1 },
      ],
      { duration: 280, delay: 170, easing: SETTLE, fill: 'backwards' },
    );
  }, [reduce]);

  return (
    <div ref={root}>
      <div
        role="group"
        aria-label={t('aria')}
        style={{ position: 'relative', height: TOTAL, marginTop: SP.xs }}
      >
        <div
          aria-hidden="true"
          data-bar=""
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: SCALE_W,
            height: TOTAL,
            borderRadius: 30,
            overflow: 'hidden',
          }}
        >
          {ORDER.map((z) => (
            <div
              key={z}
              style={{
                position: 'absolute',
                inset: '0 0 auto',
                height: OPEN_H,
                background: FILL[z],
                transformOrigin: 'top',
                // A pixel over the next zone, so no line shows between them.
                transform: `translateY(${topOf(z, open)}px) scaleY(${(heightOf(z, open) + 1) / OPEN_H})`,
                transition: move('transform'),
              }}
            >
              {/* The other zones step back, and the open one fades into them. */}
              {(
                [
                  [VEIL, Math.abs(z - open) > 1],
                  [fadeTo('top'), z - open === 1],
                  [fadeTo('bottom'), z - open === -1],
                ] as const
              ).map(([background, shown]) => (
                <span
                  key={background}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background,
                    opacity: shown ? 1 : 0,
                    transition: move('opacity'),
                  }}
                />
              ))}
            </div>
          ))}
        </div>
        {ORDER.filter((z) => z > 0).map((z) => (
          <span
            key={z}
            aria-hidden="true"
            style={{
              ...bodyStyle(lang, 14),
              position: 'absolute',
              top: -10,
              left: 0,
              width: SCALE_W,
              lineHeight: '20px',
              textAlign: 'center',
              fontWeight: 600,
              fontVariantNumeric: 'tabular-nums',
              transform: `translateY(${topOf(z, open) + heightOf(z, open)}px)`,
              transition: move('transform'),
            }}
          >
            <span
              data-in={z > open ? z : z - 1}
              data-still=""
              style={{ display: 'block' }}
            >
              {ZONE_TOPS[z - 1]}
            </span>
          </span>
        ))}
        {here != null && (
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              zIndex: 2,
              top: 0,
              left: -6,
              width: SCALE_W + 12,
              transform: `translateY(${markerTop(here, open)}px)`,
              transition: move('transform'),
            }}
          >
            <span
              data-marker=""
              style={{
                ...displayStyle(lang, 24),
                height: MARKER_H,
                display: 'grid',
                placeItems: 'center',
                borderRadius: 22,
                background: '#fff',
                boxShadow: '0 6px 18px -6px rgba(16,22,43,0.34)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {Math.round(here)}
            </span>
          </span>
        )}
        {ORDER.map((z) => {
          const on = z === open;
          const [most, sensitive] = advice(z);
          return (
            <button
              key={z}
              type="button"
              className="app-focus"
              aria-expanded={on}
              aria-label={`${t(`zone${z}`)}, ${when(z)}.${here != null && zoneOf(here) === z ? ` ${t('nowAt', { n: Math.round(here) })}.` : ''}`}
              onClick={() => setOpen(z)}
              style={{
                position: 'absolute',
                top: 0,
                left: SCALE_W + SP.lg + 2,
                right: 0,
                height: heightOf(z, open),
                transform: `translateY(${topOf(z, open)}px)`,
                transition: move('transform'),
                // A button centres what it holds; the heading stays at the top.
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-start',
                padding: 0,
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
                {...(on ? null : { 'data-in': z })}
                style={{
                  display: 'grid',
                  alignContent: 'center',
                  flex: 'none',
                  boxSizing: 'border-box',
                  minHeight: SHUT_H,
                  padding: '6px 0',
                }}
              >
                <Heading
                  name={t(`zone${z}`)}
                  when={when(z)}
                  on={on}
                  still={!!reduce}
                  style={{
                    ...displayStyle(lang, HEAD),
                    color: on
                      ? COLORS.ink
                      : spans && !spans[z].length
                        ? COLORS.ink3
                        : COLORS.ink2,
                    transition: move('transform', 'color'),
                  }}
                />
              </span>
              <span
                style={{
                  display: 'block',
                  opacity: on ? 1 : 0,
                  transform: on || reduce ? 'none' : 'translateY(-8px)',
                  visibility: on ? 'visible' : 'hidden',
                  transition: reduce
                    ? undefined
                    : on
                      ? `opacity 260ms ${SETTLE} 140ms, transform 320ms ${SETTLE} 120ms`
                      : `opacity 120ms ${SETTLE}, transform 0ms 120ms, visibility 0ms 120ms`,
                }}
              >
                {(
                  [
                    ['most', most],
                    ['sensitive', sensitive],
                  ] as const
                ).map(([who, text], i) => (
                  <span
                    key={who}
                    {...(on ? { 'data-in': z } : null)}
                    style={{
                      ...body,
                      display: 'block',
                      paddingTop: i ? SP.md : 0,
                    }}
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
            </button>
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

/** A zone's name and when. Only its scale changes; if the larger size takes a second line, the words that moved travel there instead of jumping. */
function Heading({
  name,
  when,
  on,
  still,
  style,
}: {
  name: string;
  when: string;
  on: boolean;
  still: boolean;
  style: CSSProperties;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const was = useRef<[number, number][]>([]);
  useLayoutEffect(() => {
    const parts = Array.from(ref.current?.children ?? []) as HTMLElement[];
    const now = parts.map((p): [number, number] => [p.offsetLeft, p.offsetTop]);
    parts.forEach((p, i) => {
      const old = was.current[i];
      if (!old || still || typeof p.animate !== 'function') return;
      const [x, y] = [old[0] - now[i][0], old[1] - now[i][1]];
      if (x || y)
        p.animate(
          [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }],
          { duration: MOVE_MS, easing: CALM },
        );
    });
    was.current = now;
  }, [on, still, name, when]);
  return (
    <span
      ref={ref}
      data-head=""
      style={{
        ...style,
        display: 'block',
        lineHeight: 1.2,
        transformOrigin: 'left center',
        transform: on ? 'none' : 'scale(0.74)',
        width: on ? '100%' : '135%',
      }}
    >
      <span style={{ display: 'inline-block' }}>{name}</span>{' '}
      <span
        style={{
          display: 'inline-block',
          color: COLORS.ink3,
          fontWeight: on ? 600 : 500,
        }}
      >
        {when}
      </span>
    </span>
  );
}
