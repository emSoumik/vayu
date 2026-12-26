/** Behind a line of the day: what to do and when. Four ribbons share one day; drag across them to ask about any hour. */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useI18n } from '../../../i18n/useI18n';
import { readStorage, writeStorage } from '../../../lib/storage';
import { Overlay, Tray } from '../../chrome/Tray';
import { Segmented, SwapText } from '../../chrome/Ui';
import { useCopy } from '../../copy';
import { hourLabel } from '../../helpers';
import { COLORS, SP, TYPE, bodyStyle, displayStyle } from '../../theme';
import {
  ACTS,
  actHours,
  actLimits,
  aqiScale,
  stepOf,
  AQI_STEP,
  headlineOf,
  maskIsUseless,
  spellAt,
  type Act,
  type Headline,
  type Spell,
} from './outdoors';
import { guideLevel } from '../sections/guide';
import type { DayPlan } from './plan';
import { PLAN_COPY, type PlanKey } from './planCopy';
import { AIR_H, AirLine, airY, RIBBON_H, Ribbon } from './Ribbon';

const KEY = 'vayu.sensitive';
const NAME_W = 126;
const ROW_H = 58;
const AIR_ROW = 72;
/** Room for the switch, the air, four rows and the notes. */
const SHEET_H = 580;
const TITLE: Record<Headline['kind'], [PlanKey, PlanKey]> = {
  before: ['before', 'tBefore'],
  wait: ['wait', 'tWait'],
  cleaner: ['cleaner', 'tCleaner'],
  good: ['good', 'tGood'],
  gentle: ['gentle', 'tGentle'],
  stay: ['stay', 'tStay'],
};

function answerKey(
  act: Act,
  { amount, end, always }: Spell,
  o: { ozone: boolean; airOut: boolean; tomorrow: boolean },
): PlanKey {
  const until = end != null;
  if (act === 'windows')
    return amount
      ? until
        ? 'openUntil'
        : 'open'
      : until
        ? 'shutUntil'
        : o.airOut
          ? 'airOut'
          : 'shut';
  if (act === 'mask')
    return amount === 2
      ? until
        ? 'wearUntil'
        : 'wear'
      : amount === 1
        ? 'optional'
        : o.ozone
          ? 'ozone'
          : 'noMask';
  if (!amount && always) return o.tomorrow ? 'notTomorrow' : 'notToday';
  return `out${amount}${until ? 'Until' : ''}`;
}

/** The answer against the AQI: what to do at this number, and the number it changes at. */
function limitKey(act: Act, amount: Spell['amount']): PlanKey {
  if (act === 'windows') return amount ? 'openTo' : 'shutOver';
  if (act === 'mask')
    return amount === 2 ? 'wearOver' : amount ? 'optional' : 'noMask';
  return amount ? `out${amount}To` : 'out0Over';
}

export interface PlanSheetProps {
  open: boolean;
  onClose: () => void;
  plan: DayPlan;
  /** The station and the forecast disagree: ribbons run over the AQI, not over hours. */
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
  const { open, onClose, plan, quiet, nowHour } = props;
  const { lang } = useI18n();
  const t = useCopy(PLAN_COPY);
  const nowAt = plan.tomorrow
    ? -1
    : plan.hours.findIndex((h) => h.hour === nowHour);
  const from = Math.max(0, nowAt);
  const head = quiet ? null : headlineOf(actHours(plan, false).walk, from);
  const level = guideLevel(props.aqi);
  const kind: Headline['kind'] =
    head?.kind ??
    (level === 'ok' ? 'good' : level === 'caution' ? 'gentle' : 'stay');
  const title = t(
    TITLE[kind][plan.tomorrow && !quiet ? 1 : 0],
    head && 'at' in head
      ? { time: hourLabel(plan.hours[head.at].hour, lang) }
      : undefined,
  );
  return (
    <Overlay>
      <Tray
        open={open}
        onClose={onClose}
        title={title}
        height={quiet ? SHEET_H + 20 : SHEET_H}
      >
        <PlanBody {...props} nowAt={nowAt} />
      </Tray>
    </Overlay>
  );
}

/** Mounted each time the sheet opens, so it always starts on the hour that was asked about. */
function PlanBody({
  plan,
  quiet,
  aqi,
  startHour,
  airOut,
  nowAt,
}: PlanSheetProps & { nowAt: number }) {
  const { lang } = useI18n();
  const t = useCopy(PLAN_COPY);
  const label = (i: number) => hourLabel(plan.hours[i].hour, lang);
  const air: (number | null)[] = quiet
    ? aqiScale(aqi)
    : plan.hours.map((h) => h.aqi);
  const count = air.length;
  const last = count - 1;
  // Where the number on screen stands: an hour of the day, or a step of the scale.
  const home = quiet ? stepOf(aqi ?? 0, count) : nowAt;
  const [sensitive, setSensitive] = useState(
    () => readStorage<boolean>(KEY, false) === true,
  );
  const [at, setAt] = useState(() => {
    const i = quiet ? -1 : plan.hours.findIndex((h) => h.hour === startHour);
    return Math.min(last, i >= 0 ? i : Math.max(0, home));
  });
  const area = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(210);
  useLayoutEffect(() => {
    const el = area.current;
    if (!el) return;
    const read = () => {
      if (el.clientWidth) setWidth(el.clientWidth);
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // A sideways drag belongs to the hours. Without this the sheet takes it as soon as the finger drifts down.
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    let from: { x: number; y: number } | null = null;
    let mine = false;
    const start = (e: TouchEvent) => {
      const p = e.touches[0];
      from = p ? { x: p.clientX, y: p.clientY } : null;
      mine = false;
    };
    const move = (e: TouchEvent) => {
      const p = e.touches[0];
      if (!from || !p) return;
      const dx = Math.abs(p.clientX - from.x);
      const dy = Math.abs(p.clientY - from.y);
      if (!mine && dx > dy && dx > 3) mine = true;
      if (mine) e.stopPropagation();
    };
    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('touchmove', move, { passive: true });
    return () => {
      el.removeEventListener('touchstart', start);
      el.removeEventListener('touchmove', move);
    };
  }, []);

  // Half an hour in, where the line for now stands.
  const past = quiet || nowAt < 0 ? 0 : nowAt + 0.5;
  const isNow = at === home;
  const amounts = quiet
    ? actLimits(aqiScale(aqi), sensitive)
    : actHours(plan, sensitive);
  const here = air[at];
  const value = isNow ? aqi : here;
  const answer = (act: Act) => {
    const spell = spellAt(amounts[act], at);
    if (quiet) {
      const key = limitKey(act, spell.amount);
      const n = key.endsWith('Over')
        ? amounts[act].indexOf(spell.amount)
        : (spell.end ?? count);
      return t(key, { n: n * AQI_STEP });
    }
    return t(
      answerKey(act, spell, {
        ozone: maskIsUseless(plan, at),
        airOut: isNow && !!airOut,
        tomorrow: plan.tomorrow,
      }),
      {
        time: spell.end != null ? label(spell.end) : (airOut ?? ''),
      },
    );
  };
  const when = isNow ? t('now') : quiet ? t('at') : label(at);
  const ticks = quiet
    ? [0, 1, 2].map((k) => ({
        at: (k * count) / 3,
        text: `${k ? '' : 'AQI '}${Math.round((k * count * AQI_STEP) / 3)}`,
      }))
    : plan.hours.flatMap((h, i) =>
        [6, 12, 18].includes(h.hour) ? [{ at: i, text: label(i) }] : [],
      );
  const small = { ...bodyStyle(lang, TYPE.caption), color: COLORS.ink2 };
  const pick = (clientX: number) => {
    const b = area.current?.getBoundingClientRect();
    if (!b?.width) return;
    const i = Math.floor(((clientX - b.left) / b.width) * count);
    setAt(Math.max(0, Math.min(last, i)));
  };

  return (
    <div>
      <Segmented
        id="plan-who"
        label={t('who')}
        value={sensitive ? 'sensitive' : 'most'}
        options={[
          { value: 'most', label: t('most') },
          { value: 'sensitive', label: t('sensitive') },
        ]}
        onChange={(v) => {
          setSensitive(v === 'sensitive');
          writeStorage(KEY, v === 'sensitive');
        }}
      />
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `${NAME_W}px minmax(0, 1fr)`,
          columnGap: SP.md,
          marginTop: SP.lg,
        }}
      >
        <div>
          <div
            style={{
              ...displayStyle(lang, 24),
              height: AIR_ROW,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              lineHeight: 1.2,
              fontVariantNumeric: 'tabular-nums',
              whiteSpace: 'nowrap',
            }}
          >
            <span>{when}</span>
            <span style={{ color: COLORS.ink3 }}>AQI {value ?? '–'}</span>
          </div>
          <dl style={{ margin: 0 }}>
            {ACTS.map((act) => {
              const text = answer(act);
              return (
                <div
                  key={act}
                  style={{
                    height: ROW_H,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                  }}
                >
                  <dt
                    style={{
                      ...bodyStyle(lang, 16),
                      fontWeight: 600,
                      lineHeight: 1.3,
                    }}
                  >
                    {t(act)}
                  </dt>
                  <dd
                    style={{
                      ...bodyStyle(lang, 14),
                      margin: 0,
                      lineHeight: 1.25,
                      color: COLORS.ink2,
                    }}
                  >
                    <SwapText id={text}>{text}</SwapText>
                  </dd>
                </div>
              );
            })}
          </dl>
          {!isNow && home >= 0 && (
            <button
              type="button"
              className="app-focus"
              onClick={() => setAt(home)}
              style={{
                ...bodyStyle(lang, 14),
                minHeight: 44,
                margin: '-12px -8px',
                padding: '0 8px',
                border: 'none',
                borderRadius: 12,
                background: 'transparent',
                color: COLORS.accent,
                cursor: 'pointer',
                touchAction: 'manipulation',
                WebkitTapHighlightColor: 'transparent',
              }}
            >
              {t('backToNow')}
            </button>
          )}
        </div>
        <div>
          <div
            ref={area}
            role="slider"
            tabIndex={0}
            className="app-focus"
            aria-label={t(quiet ? 'ariaAqi' : 'aria')}
            aria-valuemin={0}
            aria-valuemax={last}
            aria-valuenow={at}
            aria-valuetext={`${when}, AQI ${value ?? '–'}. ${ACTS.map((a) => `${t(a)}: ${answer(a)}`).join('. ')}`}
            onPointerDown={(e) => pick(e.clientX)}
            onPointerMove={(e) => {
              if (e.buttons) pick(e.clientX);
            }}
            onKeyDown={(e) => {
              const to = {
                ArrowRight: at + 1,
                ArrowUp: at + 1,
                ArrowLeft: at - 1,
                ArrowDown: at - 1,
                Home: 0,
                End: last,
              }[e.key];
              if (to == null) return;
              e.preventDefault();
              setAt(Math.max(0, Math.min(last, to)));
            }}
            style={{
              position: 'relative',
              borderRadius: 12,
              cursor: 'ew-resize',
              touchAction: 'pan-y',
              userSelect: 'none',
              WebkitUserSelect: 'none',
              WebkitTouchCallout: 'none',
              WebkitTapHighlightColor: 'transparent',
            }}
          >
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                top:
                  (AIR_ROW - AIR_H) / 2 +
                  (here == null ? AIR_H : airY(air)(here)),
                bottom: 0,
                left: -1,
                width: 2,
                borderRadius: 2,
                background: COLORS.ink,
                transform: `translateX(${((at + 0.5) / count) * width}px)`,
                transition: 'transform 140ms cubic-bezier(0.23,1,0.32,1)',
                pointerEvents: 'none',
              }}
            />
            <div
              style={{
                position: 'relative',
                padding: `${(AIR_ROW - AIR_H) / 2}px 0`,
              }}
            >
              <AirLine values={air} width={width} past={past} at={at} />
            </div>
            {ACTS.map((act, i) => (
              <div
                key={act}
                style={{ padding: `${(ROW_H - RIBBON_H) / 2}px 0` }}
              >
                <Ribbon
                  amounts={amounts[act]}
                  wear={act === 'mask'}
                  width={width}
                  past={past}
                  delay={i * 0.07}
                />
              </div>
            ))}
          </div>
          <div
            aria-hidden="true"
            style={{ ...small, position: 'relative', height: 20 }}
          >
            {ticks.map((k) => (
              <span
                key={k.text}
                style={{
                  position: 'absolute',
                  left: (k.at / count) * width,
                  whiteSpace: 'nowrap',
                }}
              >
                {k.text}
              </span>
            ))}
          </div>
        </div>
      </div>
      <p style={{ ...small, margin: `${SP.lg}px 0 0` }}>
        {sensitive ? `${t('sensitiveWho')} ` : ''}
        {t(quiet ? 'legendNow' : 'legend')}
      </p>
    </div>
  );
}
