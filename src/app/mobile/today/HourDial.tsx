/** Hours dial on the Today sky. At rest, the old dial: a row of hours, AQI numbers and day-part icons on a quiet curved rim around the white card. Swiped, the same pieces morph on one spring into the ruler: the rim bends into the analog wheel, the tick lens rises around the needle, and the card folds into the ruler's pill whose needle reaches up through the ticks. Drag 1:1, flick with momentum, settle on a whole hour with a critically damped spring; the selected hour's label and number roll like an odometer. Tap an hour to go to it. */
import {
  memo,
  startTransition,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import {
  animate,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  useTransform,
  type AnimationPlaybackControls,
} from 'motion/react';
import type { DaySlot } from '../../lib/air/dayTimeline';
import { useI18n } from '../../i18n/useI18n';
import { bandOf, hourLabel } from '../helpers';
import { rollDir } from './ruler';
import { useAtSkyHour } from '../chrome/skyClock';
import { lightAt } from '../chrome/skyPalette';
import { EASE_INOUT, EASE, PRESS_T, bodyStyle } from '../theme';
import { elementScale } from '../measure';
import {
  HOURS,
  clamp,
  rubber,
  snapTarget,
  springRate,
  velocityOf,
  type Sample,
} from './dial';
import { Cell, PAD, Pill, Wheel } from './DialFace';
import { FACE, LABEL_HELD, LABEL_REST, hourAtX } from './face';

const P = FACE.pitch;
const DIAL_H = FACE.boxH;
const REACH = Math.ceil(FACE.reach);
const SLOP = 7;
const LAST = HOURS - 1;
const NEAR = 0.05;
const HOLD = 0.4;
const TAP_MS = 1000;
const PILL_PAD = 15;
const HELD_PAD = 12;
const ROW_MASK =
  'linear-gradient(90deg, transparent 0%, #000 14%, #000 86%, transparent 100%)';
/** Critically damped (damping = 2 sqrt(stiffness)): the dial's one `active` spring, the ruler's. */
const ACTIVE_SPRING = {
  stiffness: 320,
  damping: 2 * Math.sqrt(320),
  restDelta: 0.001,
};
const PILL_SPRING = {
  stiffness: 520,
  damping: 2 * Math.sqrt(520),
  restDelta: 0.01,
};

/** First-visit lean hint: shown once, remembered in this browser. */
export const HINT_KEY = 'vayu.dialHint';
const hinted = () => {
  try {
    return window.localStorage.getItem(HINT_KEY) === '1';
  } catch {
    return false;
  }
};
const markHinted = () => {
  try {
    window.localStorage.setItem(HINT_KEY, '1');
  } catch {
    /* private mode */
  }
};

interface Drag {
  id: number;
  x0: number;
  y0: number;
  startPos: number;
  k: number;
  live: boolean;
  caught: boolean;
  t0: number;
  samples: Sample[];
}

export const HourDial = memo(function HourDial({
  slots,
  nowHour,
  selected,
  onSelect,
  label,
  measuredHour = null,
}: {
  slots: (DaySlot | undefined)[] | null;
  nowHour: number;
  selected: number;
  onSelect: (h: number) => void;
  label: string;
  /** An hour holding a station reading that disagrees with the model around it. No trend is drawn to or from it: the gap is between two sources, not a change in the air. */
  measuredHour?: number | null;
}) {
  const { s, lang } = useI18n();
  const reduce = useReducedMotion() ?? false;
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) =>
      setW(Math.round(e.contentRect.width)),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const ready0 = W > 0;

  const pos = useMotionValue(selected);
  // one pulse per hour crossed (the pill) and a press that tightens it a hair
  const pulse = useMotionValue(1);
  const press = useMotionValue(0);
  const pillScale = useTransform(
    [pulse, press],
    ([k, p]: number[]) => k * (1 - 0.035 * p),
  );
  // the hour under the needle: React state only when the whole hour changes, never per frame
  const [center, setCenter] = useState(selected);
  const dir = useRef<1 | -1>(1);
  const centerRef = useRef(selected);
  useMotionValueEvent(pos, 'change', (p) => {
    const c = clamp(Math.round(p), 0, LAST);
    if (c === centerRef.current) return;
    dir.current = rollDir(centerRef.current, c) === -1 ? -1 : 1;
    centerRef.current = c;
    setCenter(c);
  });

  const play = useRef<AnimationPlaybackControls | null>(null);
  const drag = useRef<Drag | null>(null);
  const live = useRef(false);
  const cur = useRef(selected);
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  const [ring, setRing] = useState(false);
  const grab = useMotionValue(0);
  const focus = useSpring(grab, ACTIVE_SPRING);
  // The same hour and darkness the sky is painted with.
  const night = useAtSkyHour((h) => lightAt(h).d >= 0.78);
  const holdTimer = useRef(0);
  const show = useCallback(() => {
    window.clearTimeout(holdTimer.current);
    if (!reduce) grab.set(1);
  }, [grab, reduce]);
  const rest = useCallback(() => {
    if (live.current || drag.current) return;
    window.clearTimeout(holdTimer.current);
    holdTimer.current = window.setTimeout(() => grab.set(0), HOLD * 1000);
  }, [grab]);
  const stopAt = useRef<number | null>(null);
  // a tap or key press is flying: a new tap retargets it instead of being swallowed as a catch
  const tapFlight = useRef(false);
  useMotionValueEvent(pos, 'change', (p) => {
    if (stopAt.current == null || Math.abs(p - stopAt.current) > NEAR) return;
    stopAt.current = null;
    rest();
  });
  useEffect(
    () => () => {
      window.clearTimeout(holdTimer.current);
      play.current?.stop();
      pulse.stop();
      press.stop();
    },
    [pulse, press],
  );

  const settle = useCallback(
    (to: number, v = 0) => {
      play.current?.stop();
      const from = pos.get();
      stopAt.current = null;
      if (reduce || (Math.abs(to - from) < 0.002 && Math.abs(v) < 0.02)) {
        pos.set(to);
        rest();
        return;
      }
      stopAt.current = to;
      const w = springRate(Math.abs(to - from), Math.abs(v));
      const run = animate(pos, to, {
        type: 'spring',
        stiffness: w * w,
        damping: 2 * w,
        mass: 1,
        velocity: v,
        restDelta: 0.002,
        restSpeed: 0.02,
      });
      play.current = run;
      // the fold-back is armed by NEAR (above) when the dial visibly stops, never again at the spring's tail
    },
    [pos, reduce, rest],
  );

  const emit = useCallback(
    (h: number, tick: boolean) => {
      if (h === cur.current) return;
      cur.current = h;
      // a live drag crosses hours quickly: let Today's re-render yield to the next frame. Settled emits stay synchronous
      if (tick && live.current) startTransition(() => onSelectRef.current(h));
      else onSelectRef.current(h);
      // a small impulse on the spring, so the pill never jumps a frame
      if (tick && !reduce) {
        pulse.set(1);
        animate(pulse, 1, {
          type: 'spring',
          stiffness: 900,
          damping: 30,
          velocity: 0.8,
        });
      }
    },
    [pulse, reduce],
  );

  useEffect(() => {
    // while a drag is live the parent's value may lag a transition behind: the dial's own hour wins
    if (selected === cur.current || live.current) return;
    cur.current = selected;
    tapFlight.current = false;
    settle(selected);
  }, [selected, settle]);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (drag.current || !ready0) return;
    setRing(false);
    const p = pos.get();
    // caught mid-flight: the dial stops under the finger and stays raised
    const caught = stopAt.current != null && !tapFlight.current;
    if (caught) {
      play.current?.stop();
      stopAt.current = null;
      show();
    }
    drag.current = {
      id: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      startPos: p,
      k: elementScale(e.currentTarget),
      live: false,
      caught,
      t0: e.timeStamp,
      samples: [{ t: e.timeStamp, p }],
    };
    // a touch of weight under the finger: the pill tightens a hair
    if (!reduce) animate(press, 1, PRESS_T);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = (e.clientX - d.x0) / d.k;
    const dy = (e.clientY - d.y0) / d.k;
    if (!d.live) {
      if (Math.abs(dy) >= SLOP && Math.abs(dy) >= Math.abs(dx)) {
        drag.current = null;
        animate(
          press,
          0,
          reduce ? { duration: 0 } : { duration: 0.32, ease: EASE },
        );
        if (d.caught) {
          const h = clamp(Math.round(pos.get()), 0, LAST);
          emit(h, false);
          settle(h);
        }
        return;
      }
      if (Math.abs(dx) < SLOP) return;
      d.live = true;
      tapFlight.current = false;
      // take up the slop so the dial moves from where the finger is, not with a jump
      d.x0 = e.clientX;
      live.current = true;
      markHinted();
      play.current?.stop();
      show();
      e.currentTarget.style.cursor = 'grabbing';
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* capture is best effort */
      }
      return;
    }
    const p = rubber(d.startPos - dx / P);
    pos.set(p);
    d.samples.push({ t: e.timeStamp, p });
    if (d.samples.length > 24) d.samples.shift();
    emit(clamp(Math.round(p), 0, LAST), true);
  };

  const finish = (e: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    live.current = false;
    e.currentTarget.style.cursor = '';
    animate(
      press,
      0,
      reduce ? { duration: 0 } : { duration: 0.32, ease: EASE },
    );
    if (!d.live) {
      if (d.caught || cancelled || e.timeStamp - d.t0 > TAP_MS) {
        if (d.caught) {
          const h = clamp(Math.round(pos.get()), 0, LAST);
          emit(h, false);
          settle(h);
        }
        return;
      }
      // a tap goes to the hour it lands on, never further than the ring shows (the Now chip goes back to now). Taps never raise the wheel: that is for swipes
      const r = e.currentTarget.getBoundingClientRect();
      const x = (e.clientX - r.left) / d.k - W / 2;
      const h = clamp(hourAtX(x, pos.get()), cur.current - 2, cur.current + 2);
      if (h === cur.current) return;
      tapFlight.current = true;
      emit(h, true);
      settle(h);
      return;
    }
    // no momentum when motion is reduced: the hour it is on is the hour it snaps to
    const v = cancelled || reduce ? 0 : velocityOf(d.samples, e.timeStamp);
    const to =
      cancelled || reduce
        ? clamp(Math.round(pos.get()), 0, LAST)
        : snapTarget(pos.get(), v);
    emit(to, false);
    tapFlight.current = false;
    settle(to, v);
  };

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let idle = 0;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      if (!ready0 || drag.current) return;
      markHinted();
      tapFlight.current = false;
      play.current?.stop();
      live.current = true;
      show();
      const dx = (e.deltaX * (e.deltaMode === 1 ? 16 : 1)) / elementScale(el);
      const p = clamp(pos.get() + dx / P, 0, LAST);
      pos.set(p);
      emit(clamp(Math.round(p), 0, LAST), true);
      window.clearTimeout(idle);
      idle = window.setTimeout(() => {
        live.current = false;
        settle(clamp(Math.round(pos.get()), 0, LAST));
      }, 150);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
      window.clearTimeout(idle);
    };
  }, [pos, emit, settle, show, ready0]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const k = e.key;
    const to =
      k === 'ArrowLeft' || k === 'ArrowDown'
        ? cur.current - 1
        : k === 'ArrowRight' || k === 'ArrowUp'
          ? cur.current + 1
          : k === 'PageDown'
            ? cur.current - 6
            : k === 'PageUp'
              ? cur.current + 6
              : k === 'Home'
                ? 0
                : k === 'End'
                  ? LAST
                  : null;
    if (to == null) return;
    e.preventDefault();
    setRing(true);
    const h = clamp(to, 0, LAST);
    tapFlight.current = false;
    emit(h, true);
    play.current?.stop();
    stopAt.current = null;
    pos.set(h);
    rest();
  };

  // One-time gentle lateral lean on first visit to hint that the hours row slides smoothly.
  const ready = W > 0 && slots != null;
  useEffect(() => {
    if (!ready || reduce || hinted()) return;
    const t = window.setTimeout(() => {
      if (live.current || drag.current || hinted()) return;
      markHinted();
      const from = pos.get();
      const lean = from + 0.45 > LAST ? -0.45 : 0.45;
      play.current = animate(pos, [from, from + lean, from], {
        duration: 1.2,
        times: [0, 0.42, 1],
        ease: EASE_INOUT,
      });
    }, 950);
    return () => window.clearTimeout(t);
  }, [ready, reduce, pos]);

  const text = (h: number) => (h === nowHour ? s('now') : hourLabel(h, lang));
  const labels = useMemo(
    () =>
      Array.from({ length: HOURS }, (_, h) =>
        h === nowHour ? s('now') : hourLabel(h, lang),
      ),
    [nowHour, s, lang],
  );
  const aqiOf = (h: number) => slots?.[h]?.aqi ?? null;
  const valueOf = (h: number) =>
    aqiOf(h) != null ? String(Math.round(aqiOf(h) as number)) : '–';
  const valueText = `${selected === nowHour ? `${s('now')}, ${hourLabel(selected, lang)}` : text(selected)}, ${aqiOf(selected) != null ? `AQI ${valueOf(selected)}, ${s(bandOf(aqiOf(selected) as number).label)}` : s('hourNoData')}`;
  const hours = useMemo(() => {
    const out: number[] = [];
    for (let h = center - REACH; h <= center + REACH; h++)
      if (h >= 0 && h <= LAST) out.push(h);
    return out;
  }, [center]);
  // The pill's width springs to fit: the card fits the label or the number at rest, the held pill fits the label at its held size.
  const measureLabel = useRef<HTMLSpanElement>(null);
  const restTarget = useMotionValue<number>(FACE.pillW);
  const heldTarget = useMotionValue<number>(FACE.heldMin);
  const restW = useSpring(restTarget, PILL_SPRING);
  const heldW = useSpring(heldTarget, PILL_SPRING);
  const seeded = useRef(false);
  const readLabel = labels[center];
  const labelScaleRef = useRef(1);
  const measureLabelWidth = useCallback(() => {
    const a = measureLabel.current;
    if (!a) return;
    const la = a.getBoundingClientRect().width / labelScaleRef.current;
    const rw = Math.max(FACE.pillW, Math.ceil(la) + 2 * PILL_PAD);
    const hw = Math.max(
      FACE.heldMin,
      Math.ceil((la * LABEL_HELD) / LABEL_REST) + 2 * HELD_PAD,
    );
    restTarget.set(rw);
    heldTarget.set(hw);
    if (reduce || !seeded.current) {
      restW.jump(rw);
      heldW.jump(hw);
    }
    seeded.current = true;
  }, [reduce, restTarget, heldTarget, restW, heldW]);
  useLayoutEffect(() => {
    const a = measureLabel.current;
    if (!a) return;
    labelScaleRef.current = elementScale(a);
    measureLabelWidth();
    const ro = new ResizeObserver(measureLabelWidth);
    ro.observe(a);
    return () => ro.disconnect();
  }, [W, measureLabelWidth]);
  useLayoutEffect(() => {
    measureLabelWidth();
  }, [readLabel, measureLabelWidth]);

  const isNow = center === nowHour;
  // The number row's trend face looks three hours ahead
  const deltaOf = (h: number): number | null => {
    const later = Math.min(LAST, h + 3);
    if (h === measuredHour || later === measuredHour) return null;
    const a = aqiOf(h);
    const b = aqiOf(later);
    return a != null && b != null && h < LAST ? b - a : null;
  };

  return (
    <div
      ref={box}
      role="slider"
      aria-label={label}
      aria-orientation="horizontal"
      aria-valuemin={0}
      aria-valuemax={LAST}
      aria-valuenow={selected}
      aria-valuetext={valueText}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => finish(e, false)}
      onPointerCancel={(e) => finish(e, true)}
      onLostPointerCapture={(e) =>
        e.target === e.currentTarget && finish(e, true)
      }
      onFocus={(e) => setRing(e.currentTarget.matches(':focus-visible'))}
      onBlur={() => setRing(false)}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        position: 'relative',
        height: DIAL_H + 2 * PAD,
        margin: `-${PAD}px 0`,
        overflowX: 'clip',
        outline: 'none',
        cursor: 'grab',
        touchAction: 'pan-y pinch-zoom',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
        WebkitTapHighlightColor: 'transparent',
      }}
    >
      {W > 0 && (
        <>
          <Wheel pos={pos} focus={focus} width={W} top={PAD} night={night} />
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              maskImage: ROW_MASK,
              WebkitMaskImage: ROW_MASK,
            }}
          >
            {hours.map((h) => (
              <Cell
                key={h}
                h={h}
                pos={pos}
                focus={focus}
                width={W}
                label={labels[h]}
                value={valueOf(h)}
                lang={lang}
              />
            ))}
          </div>
          <Pill
            focus={focus}
            restW={restW}
            heldW={heldW}
            scale={pillScale}
            width={W}
            ring={ring}
            label={readLabel}
            isNow={isNow}
            hour={center}
            delta={deltaOf(center)}
            dir={dir.current}
            reduce={reduce}
            lang={lang}
          />
          <span
            ref={measureLabel}
            aria-hidden="true"
            style={{
              ...bodyStyle(lang, LABEL_REST),
              fontWeight: 600,
              letterSpacing: '-0.02em',
              position: 'absolute',
              visibility: 'hidden',
              whiteSpace: 'pre',
              left: 0,
              top: 0,
            }}
          >
            {readLabel}
          </span>
        </>
      )}
    </div>
  );
});
