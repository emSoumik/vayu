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
  actsNow,
  headlineOf,
  maskIsUseless,
  spellAt,
  type Act,
  type Headline,
  type Spell,
} from './outdoors';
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

export interface PlanSheetProps {
  open: boolean;
  onClose: () => void;
  plan: DayPlan;
  /** The station and the forecast disagree: answer for now only. */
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
  const now = quiet ? actsNow(props.aqi, false) : null;
  const kind: Headline['kind'] =
    head?.kind ??
    (now?.walk === 2 ? 'good' : now?.walk === 1 ? 'gentle' : 'stay');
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
        height={quiet ? SHEET_H - 56 : SHEET_H}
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
  const last = plan.hours.length - 1;
  const [sensitive, setSensitive] = useState(
    () => readStorage<boolean>(KEY, false) === true,
  );
  const [at, setAt] = useState(() => {
    const i = plan.hours.findIndex((h) => h.hour === startHour);
    return i >= 0 ? i : Math.max(0, nowAt);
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
  }, [quiet]);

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
  }, [quiet]);

  // Half an hour in, where the line for now stands.
  const past = nowAt < 0 ? 0 : nowAt + 0.5;
  const isNow = quiet || at === nowAt;
  const hours = actHours(plan, sensitive);
  const air = plan.hours.map((h) => h.aqi);
  const here = air[at];
  const only = quiet ? actsNow(aqi, sensitive) : null;
  const value = isNow ? aqi : plan.hours[at].aqi;
  const answer = (act: Act) => {
    if (quiet && !only) return '–';
    const spell: Spell = only
      ? { amount: only[act], end: null, always: false }
      : spellAt(hours[act], at);
    return t(
      answerKey(act, spell, {
        ozone: !quiet && maskIsUseless(plan, at),
        airOut: isNow && !quiet && !!airOut,
        tomorrow: plan.tomorrow,
      }),
      {
        time: spell.end != null ? label(spell.end) : (airOut ?? ''),
      },
    );
  };
  const when = isNow ? t('now') : label(at);
  const small = { ...bodyStyle(lang, TYPE.caption), color: COLORS.ink2 };
  const pick = (clientX: number) => {
    const b = area.current?.getBoundingClientRect();
    if (!b?.width) return;
    const i = Math.floor(((clientX - b.left) / b.width) * plan.hours.length);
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
          gridTemplateColumns: quiet
            ? 'minmax(0, 1fr)'
            : `${NAME_W}px minmax(0, 1fr)`,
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
              flexDirection: quiet ? 'row' : 'column',
              justifyContent: quiet ? 'space-between' : 'center',
              alignItems: quiet ? 'center' : undefined,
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
                    height: quiet ? 48 : ROW_H,
                    display: 'flex',
                    flexDirection: quiet ? 'row' : 'column',
                    alignItems: quiet ? 'center' : undefined,
                    justifyContent: quiet ? 'space-between' : 'center',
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
                      ...bodyStyle(lang, quiet ? 16 : 14),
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
          {!isNow && nowAt >= 0 && (
            <button
              type="button"
              className="app-focus"
              onClick={() => setAt(nowAt)}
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
        {!quiet && (
          <div>
            <div
              ref={area}
              role="slider"
              tabIndex={0}
              className="app-focus"
              aria-label={t('aria')}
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
                  transform: `translateX(${((at + 0.5) / plan.hours.length) * width}px)`,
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
                    amounts={hours[act]}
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
              {plan.hours.map((h, i) =>
                [6, 12, 18].includes(h.hour) ? (
                  <span
                    key={h.hour}
                    style={{
                      position: 'absolute',
                      left: (i / plan.hours.length) * width,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {label(i)}
                  </span>
                ) : null,
              )}
            </div>
          </div>
        )}
      </div>
      <p style={{ ...small, margin: `${SP.lg}px 0 0` }}>
        {sensitive ? `${t('sensitiveWho')} ` : ''}
        {t(quiet ? 'legendNow' : 'legend')}
      </p>
    </div>
  );
}
