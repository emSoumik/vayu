import { useEffect, useId, useRef, useState } from 'react';
import { animate, motion, useReducedMotion } from 'motion/react';
import type { AirDaySummary, AirHistoryPoint } from '../../lib/air';
import { EASE, FONT, SYS, TEXT, UI, aqiTone, rgba } from '../ui';
import {
  aqiBarHue,
  formatHour12,
  formatHourShort,
  hourlyValues,
  weekdayLong,
  weekdayShort,
} from '../lib/summary';

/* ── CountUp ────────────────────────────────────────────────────────── */

/**
 * Counts from 0 to `value` once, on first mount. Later value changes snap, so a refresh never replays it.
 * Under reduced motion it renders the final number immediately.
 */
export function CountUp({
  value,
  duration = 0.9,
}: {
  value: number;
  duration?: number;
}) {
  const reduce = useReducedMotion();
  const [settled, setSettled] = useState(!!reduce);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (settled) return;
    const controls = animate(0, value, {
      duration,
      ease: EASE,
      onUpdate: (v) => setShown(Math.round(v)),
      onComplete: () => setSettled(true),
    });
    return () => controls.stop();
  }, [settled, value, duration]);

  return <>{settled ? value : shown}</>;
}

/* ── MiniBars (Summary highlights) ──────────────────────────────────── */

export interface MiniBarDatum {
  value: number | null;
  label: string;
}

/** Small labelled bar strip. Bars from `futureFrom` onward are drawn outlined (modelled, not yet happened). */
export function MiniBars({
  data,
  hueOf,
  highlight,
  futureFrom,
}: {
  data: MiniBarDatum[];
  hueOf: (v: number) => string;
  highlight: number;
  futureFrom?: number;
}) {
  const max = Math.max(1, ...data.map((d) => d.value ?? 0));
  return (
    <div
      aria-hidden="true"
      style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 64 }}
    >
      {data.map((d, i) => {
        const future = futureFrom != null && i >= futureFrom;
        const on = i === highlight;
        const color = d.value == null ? UI.fill : hueOf(d.value);
        return (
          <div
            key={i}
            style={{
              flex: 1,
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 4,
              height: '100%',
              justifyContent: 'flex-end',
            }}
          >
            <motion.span
              initial={{ scaleY: 0 }}
              whileInView={{ scaleY: 1 }}
              viewport={{ once: true }}
              transition={{
                duration: 0.7,
                delay: Math.min(i * 0.04, 0.3),
                ease: EASE,
              }}
              style={{
                width: '100%',
                height: d.value == null ? 3 : Math.max(3, (d.value / max) * 44),
                borderRadius: 4,
                background: future
                  ? 'transparent'
                  : on
                    ? color
                    : d.value == null
                      ? color
                      : rgba(color, 0.32),
                boxShadow:
                  future && d.value != null
                    ? `inset 0 0 0 1.5px ${rgba(color, on ? 0.9 : 0.45)}`
                    : undefined,
                transformOrigin: 'bottom',
                flexShrink: 0,
              }}
            />
            <span
              style={{
                fontFamily: FONT.text,
                fontSize: 11,
                color: on ? UI.label : UI.label3,
                fontWeight: on ? 600 : 400,
                fontVariantNumeric: 'tabular-nums',
                whiteSpace: 'nowrap',
              }}
            >
              {d.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ── Legend ─────────────────────────────────────────────────────────── */

export function ChartLegend({
  items,
}: {
  items: {
    color: string;
    label: string;
    kind?: 'line' | 'dash' | 'bar' | 'tick';
  }[];
}) {
  return (
    <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
      {items.map((i) => (
        <span
          key={i.label}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontFamily: FONT.text,
            fontSize: 13,
            color: UI.label2,
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: i.kind === 'bar' ? 10 : 14,
              height: i.kind === 'bar' ? 10 : i.kind === 'tick' ? 3 : 0,
              borderRadius: i.kind === 'bar' ? 3 : 2,
              background:
                i.kind === 'bar' || i.kind === 'tick' ? i.color : 'transparent',
              borderTop:
                i.kind === 'line'
                  ? `2.5px solid ${i.color}`
                  : i.kind === 'dash'
                    ? `2.5px dashed ${i.color}`
                    : undefined,
            }}
          />
          {i.label}
        </span>
      ))}
    </div>
  );
}

/* ── Hourly line chart (Trends · Day) ───────────────────────────────── */

const W = 340;
const H = 188;
const PL = 4;
const PR = 30;
const PT = 16;
const PB = 24;
const PW = W - PL - PR;
const PH = H - PT - PB;

type Pt = [number, number];

/** Catmull-Rom spline through the points as cubic Béziers. */
function smoothPath(pts: Pt[]): string {
  if (!pts.length) return '';
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += `C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

/** Contiguous index runs with data inside [from, to]. */
function runs(values: (number | null)[], from: number, to: number): number[][] {
  const out: number[][] = [];
  let cur: number[] = [];
  for (let i = from; i <= to; i++) {
    if (values[i] != null) cur.push(i);
    else if (cur.length) {
      out.push(cur);
      cur = [];
    }
  }
  if (cur.length) out.push(cur);
  return out;
}

const SPECTRUM_STOPS: { upTo: number; hue: keyof typeof SYS }[] = [
  { upTo: 50, hue: 'green' },
  { upTo: 100, hue: 'yellow' },
  { upTo: 150, hue: 'orange' },
  { upTo: 200, hue: 'red' },
  { upTo: 300, hue: 'purple' },
  { upTo: Infinity, hue: 'maroon' },
];

/**
 * 24-hour AQI line. Solid up to `nowHour`, dashed afterwards (modelled ahead). Colour follows the AQI spectrum.
 * Pointer or arrow keys inspect an hour. Draws in once on mount.
 */
export function HourlyChart({
  points,
  nowHour,
  peakHour,
  label,
}: {
  points: readonly AirHistoryPoint[];
  nowHour: number | null;
  peakHour: number | null;
  label: string;
}) {
  const reduce = useReducedMotion();
  const uid = useId().replace(/:/g, '');
  const values = hourlyValues(points);
  const rated = values.filter((v): v is number => v != null);
  const maxSeen = Math.max(100, ...rated);
  const step = maxSeen > 200 ? 100 : 50;
  const M = Math.ceil(maxSeen / step) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= M; v += step) ticks.push(v);

  const x = (h: number) => PL + (h / 23) * PW;
  const y = (v: number) => PT + PH - (v / M) * PH;
  const toPts = (idx: number[]): Pt[] =>
    idx.map((i) => [x(i), y(values[i] as number)]);

  const lastSolid = nowHour == null ? 23 : Math.min(23, Math.max(0, nowHour));
  const solid = runs(values, 0, lastSolid);
  const dashed =
    nowHour != null && lastSolid < 23 ? runs(values, lastSolid, 23) : [];

  // Colour stops from the AQI spectrum, top of the plot is the highest value.
  const stops: { offset: number; color: string }[] = [];
  let lower = 0;
  const bands = SPECTRUM_STOPS.map((s) => {
    const from = lower;
    lower = s.upTo;
    return { from, to: Math.min(s.upTo, M), hue: s.hue };
  }).filter((b) => b.from < M);
  for (const b of [...bands].reverse()) {
    stops.push({ offset: (M - b.to) / M, color: SYS[b.hue] });
    stops.push({ offset: (M - b.from) / M, color: SYS[b.hue] });
  }

  const defaultHour =
    nowHour != null && values[Math.min(23, nowHour)] != null
      ? Math.min(23, nowHour)
      : peakHour;
  const [picked, setPicked] = useState<number | null>(null);
  const active = picked ?? defaultHour;
  const activeValue = active != null ? values[active] : null;
  const svgRef = useRef<SVGSVGElement>(null);

  const hourAt = (clientX: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || !rect.width) return null;
    const px = ((clientX - rect.left) / rect.width) * W;
    return Math.min(23, Math.max(0, Math.round(((px - PL) / PW) * 23)));
  };

  const move = (dir: 1 | -1) => {
    let h = (active ?? 0) + dir;
    while (h >= 0 && h <= 23 && values[h] == null) h += dir;
    if (h >= 0 && h <= 23) setPicked(h);
  };

  const future = active != null && nowHour != null && active > nowHour;
  const readout =
    active != null && activeValue != null
      ? `${formatHour12(active)} · AQI ${activeValue}${future ? ' (modelled ahead)' : ''}`
      : 'No reading for this hour';

  return (
    <div>
      <div
        aria-live="polite"
        style={{
          display: 'flex',
          alignItems: 'baseline',
          gap: 8,
          minHeight: 24,
          fontFamily: FONT.text,
          fontSize: 13,
          color: UI.label2,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {active != null && activeValue != null ? (
          <>
            <span
              style={{
                fontFamily: FONT.rounded,
                fontSize: 20,
                fontWeight: 700,
                color: TEXT[aqiTone(activeValue).hue],
              }}
            >
              {activeValue}
            </span>
            <span>
              {formatHour12(active)}
              {future ? ' · modelled ahead' : ''}
            </span>
          </>
        ) : (
          <span>{readout}</span>
        )}
      </div>
      <div
        role="group"
        tabIndex={0}
        aria-label={`${label}. Use left and right arrow keys to inspect each hour.`}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            move(1);
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            move(-1);
          } else if (e.key === 'Escape') setPicked(null);
        }}
        style={{ borderRadius: 12 }}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          width="100%"
          style={{
            display: 'block',
            touchAction: 'pan-y',
            overflow: 'visible',
          }}
          onPointerDown={(e) => setPicked(hourAt(e.clientX))}
          onPointerMove={(e) => {
            if (e.pointerType === 'mouse' || e.buttons)
              setPicked(hourAt(e.clientX));
          }}
          aria-hidden="true"
        >
          <defs>
            <linearGradient
              id={`g${uid}`}
              gradientUnits="userSpaceOnUse"
              x1="0"
              y1={PT}
              x2="0"
              y2={PT + PH}
            >
              {stops.map((s, i) => (
                <stop key={i} offset={s.offset} stopColor={s.color} />
              ))}
            </linearGradient>
            <clipPath id={`c${uid}`}>
              <motion.rect
                x={0}
                y={-20}
                height={H + 40}
                initial={{ width: reduce ? W : 0 }}
                animate={{ width: W }}
                transition={{ duration: 0.9, ease: EASE }}
              />
            </clipPath>
          </defs>

          {ticks.map((v) => (
            <g key={v}>
              <line
                x1={PL}
                x2={W - PR}
                y1={y(v)}
                y2={y(v)}
                stroke={UI.sep}
                strokeWidth={1}
              />
              <text
                x={W - PR + 6}
                y={y(v) + 4}
                fontSize={11}
                fill={UI.label3}
                style={{
                  fontFamily: FONT.text,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {v}
              </text>
            </g>
          ))}
          {[0, 6, 12, 18].map((h) => (
            <text
              key={h}
              x={x(h)}
              y={H - 6}
              fontSize={11}
              fill={UI.label3}
              textAnchor={h === 0 ? 'start' : 'middle'}
              style={{ fontFamily: FONT.text }}
            >
              {formatHourShort(h)}
            </text>
          ))}

          <g clipPath={`url(#c${uid})`}>
            {solid.map((idx, i) =>
              idx.length > 1 ? (
                <path
                  key={`a${i}`}
                  d={`${smoothPath(toPts(idx))}L${x(idx[idx.length - 1])} ${y(0)}L${x(idx[0])} ${y(0)}Z`}
                  fill={`url(#g${uid})`}
                  fillOpacity={0.14}
                />
              ) : null,
            )}
            {solid.map((idx, i) =>
              idx.length > 1 ? (
                <path
                  key={`s${i}`}
                  d={smoothPath(toPts(idx))}
                  fill="none"
                  stroke={`url(#g${uid})`}
                  strokeWidth={2.6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : (
                <circle
                  key={`s${i}`}
                  cx={x(idx[0])}
                  cy={y(values[idx[0]] as number)}
                  r={2.6}
                  fill={`url(#g${uid})`}
                />
              ),
            )}
            {dashed.map((idx, i) =>
              idx.length > 1 ? (
                <path
                  key={`d${i}`}
                  d={smoothPath(toPts(idx))}
                  fill="none"
                  stroke={`url(#g${uid})`}
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  strokeDasharray="1 6"
                />
              ) : null,
            )}
          </g>

          {nowHour != null && (
            <line
              x1={x(lastSolid)}
              x2={x(lastSolid)}
              y1={PT}
              y2={PT + PH}
              stroke={UI.label3}
              strokeWidth={1}
              strokeDasharray="2 3"
            />
          )}

          {peakHour != null && values[peakHour] != null && picked == null && (
            <g>
              <circle
                cx={x(peakHour)}
                cy={y(values[peakHour] as number)}
                r={4.5}
                fill="#fff"
                stroke={SYS[aqiBarHue(values[peakHour] as number)]}
                strokeWidth={2.4}
              />
            </g>
          )}

          {active != null && activeValue != null && (
            <g>
              <line
                x1={x(active)}
                x2={x(active)}
                y1={PT}
                y2={PT + PH}
                stroke={UI.label3}
                strokeWidth={1}
              />
              <circle
                cx={x(active)}
                cy={y(activeValue)}
                r={5}
                fill="#fff"
                stroke={SYS[aqiBarHue(activeValue)]}
                strokeWidth={2.6}
              />
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}

/* ── Daily bars with max markers (Trends · Week) ────────────────────── */

const BAR_PLOT = 140;
const BAR_LABEL = 26;

/** Seven daily mean-AQI bars; a dark tick on each marks that day's maximum. Bars are buttons. */
export function DayBars({
  days,
  selected,
  onSelect,
}: {
  days: readonly AirDaySummary[];
  selected: number;
  onSelect: (i: number) => void;
}) {
  const maxSeen = Math.max(100, ...days.map((d) => d.maxAqi ?? d.meanAqi ?? 0));
  const step = maxSeen > 200 ? 100 : 50;
  const M = Math.ceil(maxSeen / step) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= M; v += step) ticks.push(v);
  const at = (v: number) => BAR_LABEL + (v / M) * BAR_PLOT;

  return (
    <div style={{ position: 'relative', height: BAR_PLOT + BAR_LABEL }}>
      {ticks.map((v) => (
        <div
          key={v}
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: at(v),
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <span style={{ flex: 1, height: 1, background: UI.sep }} />
          <span
            style={{
              width: 22,
              fontFamily: FONT.text,
              fontSize: 11,
              color: UI.label3,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {v}
          </span>
        </div>
      ))}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 28,
          top: 0,
          bottom: 0,
          display: 'flex',
        }}
      >
        {days.map((d, i) => {
          const on = i === selected;
          const mean = d.meanAqi;
          const hue = mean == null ? null : aqiBarHue(mean);
          return (
            <button
              key={d.date}
              type="button"
              aria-pressed={on}
              aria-label={`${weekdayLong(d.date)}: ${mean == null ? 'no data' : `mean AQI ${mean}${d.maxAqi != null ? `, maximum ${d.maxAqi}` : ''}`}`}
              onClick={() => onSelect(i)}
              className="transition-opacity duration-200"
              style={{
                position: 'relative',
                flex: 1,
                minWidth: 0,
                minHeight: 44,
                padding: 0,
                border: 'none',
                background: 'transparent',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'flex-end',
                touchAction: 'manipulation',
              }}
            >
              {mean != null && hue && (
                <motion.span
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{
                    duration: 0.7,
                    delay: Math.min(i * 0.04, 0.3),
                    ease: EASE,
                  }}
                  style={{
                    width: '62%',
                    height: Math.max(3, (mean / M) * BAR_PLOT),
                    borderRadius: 6,
                    background: on ? SYS[hue] : rgba(SYS[hue], 0.42),
                    transformOrigin: 'bottom',
                    flexShrink: 0,
                    marginBottom: 0,
                  }}
                />
              )}
              {d.maxAqi != null && (
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: '50%',
                    bottom: at(d.maxAqi) - 1.5,
                    width: '80%',
                    height: 3,
                    borderRadius: 2,
                    background: on ? UI.label : UI.label3,
                    transform: 'translateX(-50%)',
                  }}
                />
              )}
              <span
                style={{
                  height: BAR_LABEL,
                  display: 'flex',
                  alignItems: 'center',
                  fontFamily: FONT.text,
                  fontSize: 12,
                  color: on ? UI.label : UI.label3,
                  fontWeight: on ? 600 : 400,
                }}
              >
                {weekdayShort(d.date).slice(0, 3)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
