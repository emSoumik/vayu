/** PROTOTYPE (throwaway): scrubbable 24-hour curve on glass (logic ported from the original mobile Day curve). Hours with no data stay gaps. */
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { motion, useReducedMotion, useSpring } from 'motion/react';
import type { DaySlot, DayTimeline } from '../../../lib/air/dayTimeline';
import type { Lang } from '../../../i18n/useI18n';
import { SYS } from '../../ui';
import { bandOf, hourLabel, spectrumRgb } from './helpers';
import { BODY_FAMILY, V3 } from './theme';

const PAD_X = 12;
const TOP = 26;
const H = 140;
const BOTTOM = 8;

type Pt = { x: number; y: number; hour: number };

export function smooth(pts: Pt[]): string {
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    d += ` C ${(p1.x + (p2.x - p0.x) / 6).toFixed(1)} ${(p1.y + (p2.y - p0.y) / 6).toFixed(1)} ${(p2.x - (p3.x - p1.x) / 6).toFixed(1)} ${(p2.y - (p3.y - p1.y) / 6).toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

/** Consecutive hours with data; a null hour ends a run so no line crosses it. */
export function runs(slots: DaySlot[], from: number, to: number, toPt: (s: DaySlot) => Pt): Pt[][] {
  const out: Pt[][] = [];
  let cur: Pt[] = [];
  for (let h = from; h <= to; h++) {
    const s = slots[h];
    if (s && s.aqi != null) cur.push(toPt(s));
    else if (cur.length) {
      out.push(cur);
      cur = [];
    }
  }
  if (cur.length) out.push(cur);
  return out;
}

export function DayCurve({
  timeline,
  nowHour,
  scrubHour,
  onScrub,
  onReset,
  lang,
  labels,
}: {
  timeline: DayTimeline;
  nowHour: number;
  scrubHour: number | null;
  onScrub: (h: number | null) => void;
  /** Escape: back to now. */
  onReset?: () => void;
  lang: Lang;
  labels: { peak: string; low: string; slider: string; noData: string };
}) {
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(300);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => e.contentRect.width > 0 && setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { slots, peak, low, bestWindow } = timeline;
  const hi = peak?.aqi ?? 100;
  const lo = low?.aqi ?? 0;
  const spread = Math.max(hi - lo, 30);
  const yMax = hi + spread * 0.35;
  const yMin = Math.max(0, lo - spread * 0.6);
  const step = (w - PAD_X * 2) / 23;
  const x = (h: number) => PAD_X + h * step;
  const y = (v: number) => TOP + (1 - (Math.min(Math.max(v, yMin), yMax) - yMin) / (yMax - yMin)) * (H - TOP - BOTTOM);
  const toPt = (s: DaySlot): Pt => ({ x: x(s.hour), y: y(s.aqi as number), hour: s.hour });
  const pastRuns = runs(slots, 0, nowHour, toPt);
  const futureRuns = runs(slots, nowHour, 23, toPt);
  const nowSlot = slots[nowHour];

  const vh = scrubHour ?? nowHour;
  const vs = slots[vh];
  const springCfg = reduce ? { stiffness: 1000, damping: 100 } : { stiffness: 320, damping: 32 };
  const cursorX = useSpring(x(vh), springCfg);
  const cursorY = useSpring(vs?.aqi != null ? y(vs.aqi) : y(nowSlot?.aqi ?? lo), springCfg);
  useEffect(() => {
    cursorX.set(x(vh));
    if (vs?.aqi != null) cursorY.set(y(vs.aqi));
  });

  const hourAt = (clientX: number) => {
    const r = box.current!.getBoundingClientRect();
    return Math.max(0, Math.min(23, Math.round((clientX - r.left - PAD_X) / step)));
  };
  const onDown = (e: PointerEvent) => {
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    onScrub(hourAt(e.clientX));
  };
  const onMove = (e: PointerEvent) => {
    if (scrubHour != null) onScrub(hourAt(e.clientX));
  };
  const onUp = () => onScrub(null);
  const onKey = (e: KeyboardEvent) => {
    const cur = scrubHour ?? nowHour;
    const go = (h: number) => {
      e.preventDefault();
      onScrub(Math.max(0, Math.min(23, h)));
    };
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') go(cur - 1);
    else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') go(cur + 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(23);
    else if (e.key === 'Escape') {
      if (onReset) onReset();
      else onScrub(null);
    }
  };

  const labelBox = (hour: number) => Math.min(Math.max(x(hour) - 40, 0), w - 80);
  const now = nowSlot?.aqi != null ? bandOf(nowSlot.aqi) : null;
  const tick: CSSProperties = { position: 'absolute', width: 80, textAlign: 'center', fontFamily: BODY_FAMILY, fontSize: 12.5, fontWeight: 600, color: V3.ink2, lineHeight: 1.5, pointerEvents: 'none' };

  return (
    <div
      ref={box}
      role="slider"
      tabIndex={0}
      className="v3-focus"
      aria-label={labels.slider}
      aria-valuemin={0}
      aria-valuemax={23}
      aria-valuenow={vh}
      aria-valuetext={`${hourLabel(vh, lang)}, ${vs?.aqi != null ? 'AQI ' + Math.round(vs.aqi) : labels.noData}`}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onKeyDown={onKey}
      onBlur={() => scrubHour != null && onScrub(null)}
      style={{ position: 'relative', touchAction: 'pan-y', cursor: 'ew-resize', userSelect: 'none', WebkitUserSelect: 'none', borderRadius: 14 }}
    >
      <svg width={w} height={H} style={{ display: 'block', overflow: 'visible' }} aria-hidden="true">
        {[50, 100, 150, 200, 300]
          .filter((v) => v < yMax && v > yMin)
          .map((v) => (
            <line key={v} x1={PAD_X} x2={w - PAD_X} y1={y(v)} y2={y(v)} stroke={V3.ink} strokeOpacity={0.12} strokeDasharray="2 6" strokeLinecap="round" />
          ))}
        {bestWindow && <rect x={x(bestWindow.startHour) - step * 0.5} y={TOP - 6} width={step * 2} height={H - TOP + 2 - BOTTOM} rx={12} fill="#fff" fillOpacity={0.55} />}
        {pastRuns.map((r, i) =>
          r.length > 1 ? (
            <path key={'p' + i} d={smooth(r)} fill="none" stroke={V3.accent} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
          ) : (
            <circle key={'p' + i} cx={r[0].x} cy={r[0].y} r={2.6} fill={V3.accent} />
          ),
        )}
        {futureRuns.map((r, i) =>
          r.length > 1 ? (
            <path key={'f' + i} d={smooth(r)} fill="none" stroke={V3.accent} strokeOpacity={0.8} strokeWidth={3.2} strokeDasharray="0.1 7" strokeLinecap="round" />
          ) : (
            <circle key={'f' + i} cx={r[0].x} cy={r[0].y} r={2} fill={V3.accent} fillOpacity={0.8} />
          ),
        )}
        <line x1={x(nowHour)} x2={x(nowHour)} y1={TOP - 6} y2={H} stroke={V3.ink} strokeOpacity={0.25} strokeDasharray="1 4" strokeLinecap="round" />
        {nowSlot?.aqi != null && now && <circle cx={x(nowHour)} cy={y(nowSlot.aqi)} r={5.5} fill={SYS[now.hue]} stroke="#fff" strokeWidth={2.5} />}
        <g opacity={scrubHour != null && vs?.aqi != null ? 1 : 0} style={{ transition: 'opacity .15s' }}>
          <motion.line x1={cursorX} x2={cursorX} y1={TOP - 14} y2={H} stroke={V3.ink} strokeOpacity={0.5} strokeWidth={1.5} />
          <motion.circle cx={cursorX} cy={cursorY} r={8} fill={vs?.aqi != null ? SYS[bandOf(vs.aqi).hue] : '#fff'} stroke="#fff" strokeWidth={3} />
        </g>
        {scrubHour != null && vs?.aqi == null && <motion.line x1={cursorX} x2={cursorX} y1={TOP - 14} y2={H} stroke={V3.ink} strokeOpacity={0.4} strokeWidth={1.5} strokeDasharray="3 4" />}
      </svg>
      {peak && scrubHour == null && (
        <span style={{ ...tick, left: labelBox(peak.hour), top: Math.max(y(peak.aqi) - 28, -6) }}>
          {labels.peak} {Math.round(peak.aqi)}
        </span>
      )}
      {low && scrubHour == null && low.hour !== peak?.hour && (
        <span style={{ ...tick, left: labelBox(low.hour), top: Math.min(y(low.aqi) + 6, H - 6) }}>
          {labels.low} {Math.round(low.aqi)}
        </span>
      )}
      <div aria-hidden="true" style={{ position: 'relative', height: 24, marginTop: 8 }}>
        {[0, 6, 12, 18, 23].map((h) => (
          <span
            key={h}
            style={{ position: 'absolute', left: x(h), transform: h === 0 ? 'none' : h === 23 ? 'translateX(-100%)' : 'translateX(-50%)', fontFamily: BODY_FAMILY, fontSize: 12, color: V3.ink2, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', lineHeight: 1.5 }}
          >
            {hourLabel(h, lang)}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Small always-visible 24-hour line for the sheet's peek. Gaps stay gaps. */
export function MiniCurve({ timeline, nowHour, width }: { timeline: DayTimeline; nowHour: number; width: number }) {
  const gid = useId();
  const { slots, peak, low } = timeline;
  const h = 52;
  const hi = peak?.aqi ?? 100;
  const lo = low?.aqi ?? 0;
  const spread = Math.max(hi - lo, 30);
  const yMax = hi + spread * 0.2;
  const yMin = Math.max(0, lo - spread * 0.3);
  const step = (width - 16) / 23;
  const x = (hr: number) => 8 + hr * step;
  const y = (v: number) => 6 + (1 - (v - yMin) / (yMax - yMin)) * (h - 12);
  const toPt = (s: DaySlot): Pt => ({ x: x(s.hour), y: y(s.aqi as number), hour: s.hour });
  const all = runs(slots, 0, 23, toPt);
  const nowSlot = slots[nowHour];
  const stops = Array.from({ length: 6 }, (_, i) => {
    const [r, g, b] = spectrumRgb(yMax - ((yMax - yMin) * i) / 5);
    return { off: i / 5, c: `rgb(${r},${g},${b})` };
  });
  return (
    <svg width={width} height={h} aria-hidden="true" style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        <linearGradient id={gid} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={y(yMax)} y2={y(yMin)}>
          {stops.map((s) => (
            <stop key={s.off} offset={s.off} stopColor={s.c} />
          ))}
        </linearGradient>
      </defs>
      {all.map((r, i) =>
        r.length > 1 ? (
          <path key={i} d={smooth(r)} fill="none" stroke={`url(#${gid})`} strokeWidth={3} strokeLinecap="round" />
        ) : (
          <circle key={i} cx={r[0].x} cy={r[0].y} r={2.4} fill={`url(#${gid})`} />
        ),
      )}
      <line x1={x(nowHour)} x2={x(nowHour)} y1={2} y2={h} stroke={V3.ink} strokeOpacity={0.25} strokeDasharray="1 4" strokeLinecap="round" />
      {nowSlot?.aqi != null && <circle cx={x(nowHour)} cy={y(nowSlot.aqi)} r={5} fill={SYS[bandOf(nowSlot.aqi).hue]} stroke="#fff" strokeWidth={2.5} />}
      {peak && <circle cx={x(peak.hour)} cy={y(peak.aqi)} r={2.6} fill={V3.ink} fillOpacity={0.55} />}
      {low && low.hour !== peak?.hour && <circle cx={x(low.hour)} cy={y(low.aqi)} r={2.6} fill={V3.ink} fillOpacity={0.55} />}
    </svg>
  );
}
