/** The static plot: best-window column, area, the colour-along-time line, now marker, annotations, axis. Memoised: scrubbing never re-renders it. */
import { memo, useEffect, useId, useMemo, useRef } from 'react';
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useTransform,
} from 'motion/react';
import type { SeriesView } from '../../../lib/air/airSeries';
import type { Lang } from '../../../i18n/useI18n';
import { BODY_FAMILY, EASE, COLORS } from '../../theme';
import { TOP, type PlotLayout } from './layout';
import {
  aroundDot,
  areaPath,
  bandInk,
  clamp,
  curveBoxes,
  linePath,
  placeBest,
  textWidth,
  type Box,
} from './geometry';
import { constantZoneOffsetMs, zoneParts } from '../../../lib/air/time';
import {
  BAND_KEYS,
  dayColumns,
  dayTicks,
  rangeText,
  weekdayShort,
  hourText,
} from './format';
import { useI18n } from '../../../i18n/useI18n';
import { bandForAqi } from '../../../lib/air/airSeries';
import { localDateKey } from '../../../lib/air/time';
import { useCopy, type CopyTable } from '../../copy';

/** The second line of the best-window label: what the number is, and how much cleaner it is than the worst still ahead. */
const BEST_COPY = {
  under: {
    en: '{n} below the peak',
    hi: 'उच्चतम से {n} कम',
    kn: 'ಗರಿಷ್ಠಕ್ಕಿಂತ {n} ಕಡಿಮೆ',
  },
} satisfies CopyTable<string>;

export interface PlotLabels {
  now: string;
  forecast: string;
  today: string;
  peak: string;
  low: string;
  /** "Best 7-9 pm" from the window text. */
  best: (when: string) => string;
}

interface Props {
  /** Line, area, day labels and the now dot only. */
  minimal?: boolean;
  view: SeriesView;
  L: PlotLayout;
  lang: Lang;
  labels: PlotLabels;
  reduce: boolean;
  /** Hide the value labels while the user holds the chart. */
  holding: boolean;
}

const label = (size = 12, weight = 500, fill: string = COLORS.ink2) => ({
  fontFamily: BODY_FAMILY,
  fontSize: size,
  fontWeight: weight,
  fill,
  fontVariantNumeric: 'tabular-nums' as const,
});
const halo = {
  paintOrder: 'stroke' as const,
  stroke: '#fff',
  strokeOpacity: 0.85,
  strokeWidth: 3,
  strokeLinejoin: 'round' as const,
};

/** The entrance, in seconds from the moment the plot is scrolled into view: the line is drawn first (the Now marker with it, as it passes), the best-window column settles in as the line goes by, the labels come last. */
const REVEAL = { line: 0.5, bestGrow: 0.42, labels: 0.56 } as const;
/** After the plot is held and let go, the labels come back this long after the release. */
const LABELS_BACK = 0.4;

/** Line weight, and the fill's strength at the line and at the baseline (flat: the area is a tint, never a glow). */
const LINE_W = 3.5;
const FILL_PAST = 0.62;
const FILL_FORECAST = 0.4;
const FADE_END = 0.05;

/** Best-window label: one line, or a title over a quieter line. */
const CHIP = { padL: 22, padR: 10, one: 22, two: 36 } as const;

function PlotImpl({
  minimal = false,
  view,
  L,
  lang,
  labels,
  reduce,
  holding,
}: Props) {
  const { s } = useI18n();
  const bc = useCopy(BEST_COPY);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const gLine = 'gl' + uid;
  const gFill = 'gp' + uid;
  const gFade = 'gf' + uid;
  const gBest = 'gb' + uid;
  const mFade = 'mf' + uid;
  const cReveal = 'cr' + uid;
  const tz = view.timeZone;
  const pts = view.points;

  // Entrance: it waits until the plot is on screen (below the fold it would play unseen), then the line and fill are revealed left to right once
  // (the parent remounts this on a range change). Reduced motion, or no way to tell what is on screen: everything is simply there.
  const box = useRef<SVGSVGElement>(null);
  const seen = useInView(box, { once: true, amount: 0.3 });
  const drawn = reduce || seen || typeof IntersectionObserver === 'undefined';
  const p = useMotionValue(reduce ? 1 : 0);
  const revealW = useTransform(p, (v) => v * (L.x1 - L.x0 + 14));
  useEffect(() => {
    if (reduce) {
      p.set(1);
      return;
    }
    if (!drawn) {
      p.set(0);
      return;
    }
    const c = animate(p, 1, { duration: REVEAL.line, ease: EASE });
    return () => c.stop();
  }, [p, reduce, drawn]);

  const pastD = useMemo(() => linePath(L.past), [L.past]);
  const forecastD = useMemo(() => linePath(L.forecast), [L.forecast]);
  const areaPast = useMemo(() => areaPath(L.past, L.baseY), [L.past, L.baseY]);
  const areaForecast = useMemo(
    () => areaPath(L.forecast, L.baseY),
    [L.forecast, L.baseY],
  );

  const is3d = view.range === '3d';
  const whenOf = (t: number) =>
    (is3d ? weekdayShort(t, tz, lang) + ' ' : '') + hourText(t, tz, lang);

  // ---- labels. Placement order is priority: Now is fixed, then Best (the one thing to plan around), Peak, Forecast, Lowest. Peak, Best and Lowest have a
  // shorter variant (no time / no "Best") that is tried before a label would have to cross the now hairline.
  /** The lowest hour is the one the Now dot sits on: nothing more to say about it. */
  const lowOnNow = !!L.low && Math.abs(L.low.x - L.nowX) < 7;
  const placed = useMemo(() => {
    const bounds: Box = { x: L.x0, y: 1, w: L.w, h: L.baseY - 3 };
    const nowW = textWidth(labels.now, 11, 600);
    const fcW = textWidth(labels.forecast, 11, 500);
    const rightRoom = L.x1 - L.nowX;
    // Labels keep off the line itself; the Now label is the other hard obstacle.
    const hard: Box[] = [...curveBoxes(L.segs)];
    let now: { x: number; anchor: 'start' | 'end' } | null = null;
    if (L.nowX - L.x0 >= nowW + 10) {
      now = { x: L.nowX - 6, anchor: 'end' };
      hard.push({ x: L.nowX - 6 - nowW, y: 3, w: nowW, h: 14 });
    } else if (rightRoom >= nowW + 14) {
      now = { x: L.nowX + 6, anchor: 'start' };
      hard.push({ x: L.nowX + 6, y: 3, w: nowW, h: 14 });
    }
    // The now hairline starts below the top row.
    const soft: Box[] = [
      { x: L.nowX - 1, y: TOP - 10, w: 2, h: L.baseY - (TOP - 10) },
    ];

    const peakTexts =
      L.peak && view.peak
        ? [
            labels.peak +
              ' ' +
              Math.round(view.peak.aqi) +
              ' · ' +
              whenOf(view.peak.t),
            labels.peak + ' ' + Math.round(view.peak.aqi),
          ]
        : [];
    const lowTexts =
      L.low && view.low && !lowOnNow
        ? [
            labels.low +
              ' ' +
              Math.round(view.low.aqi) +
              ' · ' +
              whenOf(view.low.t),
            labels.low + ' ' + Math.round(view.low.aqi),
          ]
        : [];
    const bw = view.bestWindow && L.best ? view.bestWindow : null;
    // On 3 days the window can be tomorrow: then it names the day.
    const otherDay =
      !!bw &&
      is3d &&
      localDateKey(bw.from, tz) !==
        localDateKey(pts[L.nowIdx]?.t ?? bw.from, tz);
    const bestWhen = bw
      ? (otherDay ? weekdayShort(bw.from, tz, lang) + ' ' : '') +
        rangeText(bw.from, bw.to, tz, lang)
      : null;
    // How much cleaner than the worst hour still ahead (the past peak is no use for planning); said only when it is a real gap.
    let ahead: number | null = null;
    for (let i = L.nowIdx; i < pts.length; i++)
      if (
        pts[i].aqi != null &&
        (ahead == null || (pts[i].aqi as number) > ahead)
      )
        ahead = pts[i].aqi as number;
    const gap = bw && ahead != null ? Math.round(ahead - bw.meanAqi) : 0;
    const meaning = bw
      ? 'AQI ' +
        Math.round(bw.meanAqi) +
        ' · ' +
        s(BAND_KEYS[bandForAqi(bw.meanAqi)])
      : '';
    /** Variants, richest first: [title, second line | null]. */
    const bestTexts: [string, string | null][] =
      bestWhen && bw
        ? [
            ...(gap >= 10
              ? [
                  [
                    labels.best(bestWhen),
                    meaning + ' · ' + bc('under', { n: gap }),
                  ] as [string, string],
                ]
              : []),
            [labels.best(bestWhen), meaning],
            [labels.best(bestWhen) + ' · AQI ' + Math.round(bw.meanAqi), null],
            [labels.best(bestWhen), null],
            [bestWhen, null],
          ]
        : [];
    // The lowest hour inside the window is already said by the window's label.
    const lowInBest =
      !!bw && !!view.low && view.low.t >= bw.from && view.low.t < bw.to;
    const forecastOk = rightRoom >= fcW + 22 && L.nowIdx < pts.length - 1;

    const around =
      (
        dot: { x: number; y: number },
        side: 'above' | 'below',
        gap = 9,
        both = false,
      ) =>
      (text: string) => {
        const w = textWidth(text, 12, 500) + 2;
        return {
          w,
          h: 15,
          candidates: aroundDot(dot.x, dot.y, w, 15, gap, side, both),
        };
      };
    const bestOption = ([title, sub]: [string, string | null]) => {
      const w =
        Math.max(textWidth(title, 12, 600), sub ? textWidth(sub, 11, 500) : 0) +
        CHIP.padL +
        CHIP.padR;
      const h = sub ? CHIP.two : CHIP.one;
      const cx = L.best ? (L.best.a + L.best.b) / 2 : L.nowX;
      // Centred on its column, as near as the plot's edges allow; then hung from either edge of the column.
      const xs = [
        clamp(cx - w / 2, L.x0, L.x1 - w),
        (L.best?.a ?? 0) - 6,
        (L.best?.b ?? 0) - w + 6,
      ];
      // Top row first; then just under it; then on the ground.
      const ys = sub
        ? [1, L.baseY - h - 8]
        : [1, 24, L.baseY - 30, L.baseY - 52];
      return { w, h, candidates: ys.flatMap((y) => xs.map((x) => ({ x, y }))) };
    };
    const specs: Parameters<typeof placeBest>[0] = [];
    if (bestTexts.length)
      specs.push({
        id: 'best',
        ignoreSoft: true,
        options: bestTexts.map(bestOption),
      });
    if (L.peak && peakTexts.length)
      specs.push({
        id: 'peak',
        crossSoft: true,
        options: peakTexts.map(around(L.peak, 'above')),
      });
    // The chip stays with its own column and ignores the Now hairline: a label away from what it names matters more than a clear line behind the text.
    // Top right when there is room; otherwise down on the ground, still at the right edge.
    if (forecastOk)
      specs.push({
        id: 'forecast',
        options: [
          {
            w: fcW,
            h: 14,
            candidates: [
              { x: L.x1 - 2 - fcW, y: 3 },
              { x: L.x1 - 2 - fcW, y: L.baseY - 20 },
            ],
          },
        ],
      });
    // Below the dot, in the fill, when there is room; above it when the low sits on the ground.
    if (L.low && lowTexts.length && !lowInBest)
      specs.push({
        id: 'low',
        crossSoft: true,
        options: lowTexts.map(around(L.low, 'below', 7, true)),
      });
    let out = placeBest(specs, bounds, hard, soft, 3);
    // A wide best label may not crowd out the peak: if it did, the peak goes first and the label takes a shorter form or the next spot.
    if (specs[0]?.id === 'best' && specs[1]?.id === 'peak' && !out.peak)
      out = placeBest(
        [specs[1], specs[0], ...specs.slice(2)],
        bounds,
        hard,
        soft,
        3,
      );
    return { out, now, peakTexts, lowTexts, bestTexts };
  }, [L, labels, view, lang, tz, is3d, lowOnNow, s, bc]); // eslint-disable-line react-hooks/exhaustive-deps

  const columns = useMemo(
    () => (is3d ? dayColumns(pts, tz) : []),
    [is3d, pts, tz],
  );
  const ticks = useMemo(
    () => (is3d ? [] : dayTicks(pts, tz, lang)),
    [is3d, pts, tz, lang],
  );
  /** The ruler on the ground: a tick per hour (day) or per 6 hours (3 days); labelled hours and day starts get a taller one. */
  const ruler = useMemo(() => {
    const major = new Set<number>(
      is3d ? columns.map((c) => c.start) : ticks.map((tk) => tk.idx),
    );
    const fixedOffset =
      pts.length > 0
        ? constantZoneOffsetMs(pts[0].t, pts[pts.length - 1].t, tz)
        : null;
    let minorD = '';
    let majorD = '';
    for (let i = 0; i < pts.length; i += 1) {
      let hourly = !is3d;
      if (!hourly) {
        if (fixedOffset != null) {
          const d = new Date(pts[i].t + fixedOffset);
          hourly = d.getUTCMinutes() === 0 && d.getUTCHours() % 6 === 0;
        } else {
          const z = zoneParts(pts[i].t, tz);
          hourly = z.minute === 0 && z.hour % 6 === 0;
        }
      }
      const isMajor = major.has(i);
      if (!hourly && !isMajor) continue;
      const x = Math.round(L.xs[i]) + 0.5;
      if (isMajor) majorD += `M${x} ${L.baseY}V${L.baseY - 6}`;
      else minorD += `M${x} ${L.baseY}V${L.baseY - 3}`;
    }
    return { minorD, majorD };
  }, [is3d, columns, ticks, pts, tz, L.xs, L.baseY]);
  const nowDayKey = useMemo(
    () => columns.find((c) => c.start <= L.nowIdx && L.nowIdx <= c.end)?.key,
    [columns, L.nowIdx],
  );

  /** Holding hides the labels at once and brings them back a beat after the release. The entrance is a separate fade around them (below), so it never changes this wait. */
  const labelMotion = {
    initial: false as const,
    animate: { opacity: holding ? 0 : 1 },
    transition: {
      duration: holding ? 0.1 : 0.25,
      delay: holding || reduce ? 0 : LABELS_BACK,
      ease: EASE,
    },
  };
  const nowAqi = pts[L.nowIdx]?.aqi ?? null;
  /** Minimal: one hue (the band now) for the line, its area and the dots. */
  const hue = nowAqi != null ? bandInk(nowAqi) : COLORS.ink;
  const oneHue = [
    { offset: 0, color: hue },
    { offset: 1, color: hue },
  ];
  const bestColour = view.bestWindow
    ? bandInk(view.bestWindow.meanAqi)
    : COLORS.ink;
  const best = useMemo(() => {
    const bw = view.bestWindow;
    if (!bw || !L.best) return null;
    const idx = pts.flatMap((q, i) =>
      q.t >= bw.from && q.t < bw.to && L.ys[i] != null ? [i] : [],
    );
    if (!idx.length) return null;
    const [i0, i1] = [idx[0], idx[idx.length - 1]];
    const segs = L.segs.filter((s) => s.i >= i0 && s.j <= i1);
    // The column is the window itself (at least a finger wide), top to ground, its ends rounded.
    const min = 16;
    const w = Math.max(min, L.best.b - L.best.a);
    const x = Math.min(
      L.x1 - w,
      Math.max(L.x0, (L.best.a + L.best.b) / 2 - w / 2),
    );
    // The bracket on the ground spans the window exactly (at least a few px), even when the column is wider than it.
    const ba = Math.max(
      L.x0,
      Math.min(L.best.a, (L.best.a + L.best.b) / 2 - 3),
    );
    const bb = Math.min(
      L.x1,
      Math.max(L.best.b, (L.best.a + L.best.b) / 2 + 3),
    );
    // The column rises as the line's reveal passes its middle.
    const at = ((L.best.a + L.best.b) / 2 - L.x0) / Math.max(1, L.w);
    return { d: linePath(segs), x, w, ba, bb, at };
  }, [view.bestWindow, pts, L]);
  const hairTop = TOP - 10;

  return (
    <svg
      ref={box}
      width={L.W}
      height={L.svgH}
      viewBox={`0 0 ${L.W} ${L.svgH}`}
      aria-hidden="true"
      style={{ display: 'block', overflow: 'visible' }}
    >
      <defs>
        <linearGradient
          id={gLine}
          gradientUnits="userSpaceOnUse"
          x1={L.x0}
          x2={L.x1}
          y1="0"
          y2="0"
        >
          {(minimal ? oneHue : L.lineStops).map((s, k) => (
            <stop key={k} offset={s.offset} stopColor={s.color} />
          ))}
        </linearGradient>
        <linearGradient
          id={gFill}
          gradientUnits="userSpaceOnUse"
          x1={L.x0}
          x2={L.x1}
          y1="0"
          y2="0"
        >
          {(minimal ? oneHue : L.stops).map((s, k) => (
            <stop key={k} offset={s.offset} stopColor={s.color} />
          ))}
        </linearGradient>
        <linearGradient
          id={gBest}
          gradientUnits="userSpaceOnUse"
          x1="0"
          x2="0"
          y1={TOP - 8}
          y2={L.baseY}
        >
          <stop offset="0" stopColor={bestColour} stopOpacity="0.07" />
          <stop offset="1" stopColor={bestColour} stopOpacity="0.2" />
        </linearGradient>
        <linearGradient
          id={gFade}
          gradientUnits="userSpaceOnUse"
          x1="0"
          x2="0"
          y1={L.fadeTop}
          y2={L.baseY}
        >
          <stop offset="0" stopColor="#fff" stopOpacity="1" />
          <stop offset="1" stopColor="#fff" stopOpacity={FADE_END} />
        </linearGradient>
        <mask
          id={mFade}
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width={L.W}
          height={L.svgH}
        >
          <rect
            x="0"
            y={L.fadeTop - 2}
            width={L.W}
            height={L.baseY - L.fadeTop + 2}
            fill={`url(#${gFade})`}
          />
        </mask>
        <clipPath id={cReveal}>
          <motion.rect x={L.x0 - 7} y={0} height={L.svgH} width={revealW} />
        </clipPath>
      </defs>

      {/* best window: a quiet column, top to ground, rising as the line reaches it */}
      {!minimal && best && (
        <motion.rect
          x={best.x}
          y={TOP - 3}
          width={best.w}
          height={L.baseY - (TOP - 3)}
          rx={Math.min(6, best.w / 2)}
          fill={`url(#${gBest})`}
          style={{ transformBox: 'fill-box', originY: 1 }}
          initial={false}
          animate={{ scaleY: drawn ? 1 : 0, opacity: drawn ? 1 : 0 }}
          transition={
            reduce
              ? { duration: 0 }
              : {
                  duration: REVEAL.bestGrow,
                  delay: REVEAL.line * best.at * 0.8,
                  ease: EASE,
                }
          }
        />
      )}

      {/* day separators (3 days) */}
      {is3d &&
        columns
          .slice(1)
          .map((c) => (
            <line
              key={c.key}
              x1={L.xs[c.start]}
              x2={L.xs[c.start]}
              y1={hairTop}
              y2={L.baseY}
              stroke={COLORS.ink}
              strokeOpacity={minimal ? 0.05 : 0.08}
              shapeRendering="crispEdges"
            />
          ))}

      {/* area + line, revealed left to right: past solid, forecast lighter and dashed */}
      <g clipPath={`url(#${cReveal})`}>
        <path
          d={areaPast}
          fill={`url(#${gFill})`}
          fillOpacity={minimal ? 0.3 : FILL_PAST}
          mask={`url(#${mFade})`}
        />
        <path
          d={areaForecast}
          fill={`url(#${gFill})`}
          fillOpacity={minimal ? 0.2 : FILL_FORECAST}
          mask={`url(#${mFade})`}
        />
        <path
          d={pastD}
          fill="none"
          stroke={`url(#${gLine})`}
          strokeWidth={LINE_W}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={forecastD}
          fill="none"
          stroke={`url(#${gLine})`}
          strokeOpacity={0.8}
          strokeWidth={LINE_W}
          strokeLinecap="butt"
          strokeDasharray="6 5"
        />
        {/* inside the best window the prediction is drawn solid: the stretch to plan around */}
        {!minimal && best && best.d && (
          <path
            d={best.d}
            fill="none"
            stroke={bestColour}
            strokeWidth={LINE_W}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {L.dots.map((d) => (
          <circle
            key={d.idx}
            cx={d.x}
            cy={d.y}
            r={2.75}
            fill={minimal ? hue : bandInk(pts[d.idx].aqi as number)}
            fillOpacity={d.forecast ? 0.8 : 1}
          />
        ))}
      </g>

      {/* the ground the day stands on */}
      <line
        x1={L.x0}
        x2={L.x1}
        y1={L.baseY + 0.5}
        y2={L.baseY + 0.5}
        stroke={COLORS.ink}
        strokeOpacity={0.1}
        shapeRendering="crispEdges"
      />

      {!minimal && (
        <path
          d={ruler.minorD}
          fill="none"
          stroke={COLORS.ink}
          strokeOpacity={0.16}
          strokeWidth={1}
          shapeRendering="crispEdges"
        />
      )}
      <path
        d={ruler.majorD}
        fill="none"
        stroke={COLORS.ink}
        strokeOpacity={0.32}
        strokeWidth={1}
        shapeRendering="crispEdges"
      />

      {/* the window's span on the ground: a bracket from its first hour to its last */}
      {!minimal && best && (
        <motion.path
          d={`M${best.ba} ${L.baseY - 7}V${L.baseY}H${best.bb}V${L.baseY - 7}`}
          fill="none"
          stroke={bestColour}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{ pathLength: drawn ? 1 : 0, opacity: drawn ? 1 : 0 }}
          transition={
            reduce
              ? { duration: 0 }
              : {
                  duration: 0.32,
                  delay: REVEAL.line * best.at * 0.8 + 0.12,
                  ease: EASE,
                }
          }
        />
      )}

      {/* now marker: drawn with the line, as it passes */}
      {!minimal && (
        <line
          x1={L.nowX}
          x2={L.nowX}
          y1={hairTop}
          y2={L.baseY}
          stroke={COLORS.ink}
          strokeOpacity={0.26}
          shapeRendering="crispEdges"
          clipPath={`url(#${cReveal})`}
        />
      )}
      {!minimal && (
        <motion.g
          initial={false}
          animate={{ opacity: drawn ? 1 : 0 }}
          transition={
            reduce
              ? { duration: 0 }
              : { duration: 0.25, delay: REVEAL.labels, ease: EASE }
          }
        >
          <motion.g {...labelMotion}>
            {placed.now && (
              <text
                x={placed.now.x}
                y={14}
                textAnchor={placed.now.anchor}
                style={label(11, 600, COLORS.ink)}
              >
                {labels.now}
              </text>
            )}
            {placed.out.forecast && (
              <text
                x={placed.out.forecast.x}
                y={placed.out.forecast.y + 11}
                style={label(11, 500, COLORS.ink3)}
              >
                {labels.forecast}
              </text>
            )}
          </motion.g>

          {/* peak and low, marked on the curve itself */}
          <motion.g {...labelMotion}>
            {L.peak && view.peak && placed.out.peak && (
              <circle
                cx={L.peak.x}
                cy={L.peak.y}
                r={4}
                fill={bandInk(view.peak.aqi)}
                stroke="#fff"
                strokeWidth={2}
              />
            )}
            {L.low && view.low && placed.out.low && (
              <circle
                cx={L.low.x}
                cy={L.low.y}
                r={4}
                fill={bandInk(view.low.aqi)}
                stroke="#fff"
                strokeWidth={2}
              />
            )}
            {placed.out.peak && view.peak && (
              <text
                x={placed.out.peak.x}
                y={placed.out.peak.y + 12}
                style={{ ...label(12, 500, COLORS.ink2), ...halo }}
              >
                {labels.peak + ' '}
                <tspan style={label(12, 600, COLORS.ink)}>
                  {Math.round(view.peak.aqi)}
                </tspan>
                {placed.out.peak.option === 0
                  ? ' · ' + whenOf(view.peak.t)
                  : ''}
              </text>
            )}
            {placed.out.low && view.low && (
              <text
                x={placed.out.low.x}
                y={placed.out.low.y + 12}
                style={{ ...label(12, 500, COLORS.ink2), ...halo }}
              >
                {labels.low + ' '}
                <tspan style={label(12, 600, COLORS.ink)}>
                  {Math.round(view.low.aqi)}
                </tspan>
                {placed.out.low.option === 0 ? ' · ' + whenOf(view.low.t) : ''}
              </text>
            )}
            {placed.out.best &&
              view.bestWindow &&
              (() => {
                const [title, sub] = placed.bestTexts[placed.out.best.option];
                const { x, y } = placed.out.best;
                const w =
                  Math.max(
                    textWidth(title, 12, 600),
                    sub ? textWidth(sub, 11, 500) : 0,
                  ) +
                  CHIP.padL +
                  CHIP.padR;
                const h = sub ? CHIP.two : CHIP.one;
                return (
                  <g>
                    <rect
                      x={x + 0.5}
                      y={y + 0.5}
                      width={w - 1}
                      height={h - 1}
                      rx={8}
                      fill="#fff"
                      stroke={COLORS.ink}
                      strokeOpacity={0.1}
                    />
                    <circle cx={x + 12} cy={y + 11} r={3.5} fill={bestColour} />
                    <text
                      x={x + CHIP.padL}
                      y={y + 15.5}
                      style={label(12, 600, COLORS.ink)}
                    >
                      {title}
                    </text>
                    {sub && (
                      <text
                        x={x + CHIP.padL}
                        y={y + 29.5}
                        style={label(11, 500, COLORS.ink2)}
                      >
                        {sub}
                      </text>
                    )}
                  </g>
                );
              })()}
          </motion.g>
        </motion.g>
      )}
      {L.nowY != null && nowAqi != null && (
        <circle
          cx={L.nowX}
          cy={L.nowY}
          r={5.5}
          fill={bandInk(nowAqi)}
          stroke="#fff"
          strokeWidth={2.5}
          clipPath={`url(#${cReveal})`}
        />
      )}

      {/* x axis */}
      <g>
        {is3d
          ? columns.map((c) => {
              const a = c.start === 0 ? L.x0 : L.xs[c.start];
              const b =
                c.end === pts.length - 1 ? L.x1 : (L.xs[c.end + 1] ?? L.x1);
              const text =
                c.key === nowDayKey
                  ? labels.today
                  : weekdayShort(c.t, tz, lang);
              if (b - a < textWidth(text, 12, 500) + 8) return null;
              return (
                <text
                  key={c.key}
                  x={(a + b) / 2}
                  y={L.axisY + 12}
                  textAnchor="middle"
                  style={label(
                    12,
                    c.key === nowDayKey ? 600 : 500,
                    c.key === nowDayKey ? COLORS.ink : COLORS.ink2,
                  )}
                >
                  {text}
                </text>
              );
            })
          : ticks.map((tk, k) => {
              const x = L.xs[tk.idx];
              const w = textWidth(tk.label, 12, 500);
              const anchor =
                x - w / 2 < L.x0 - 2
                  ? 'start'
                  : x + w / 2 > L.x1 + 2
                    ? 'end'
                    : 'middle';
              return (
                <text
                  key={k}
                  x={anchor === 'start' ? Math.max(x, L.x0) : x}
                  y={L.axisY + 12}
                  textAnchor={anchor}
                  style={label(12, 500, COLORS.ink2)}
                >
                  {tk.label}
                </text>
              );
            })}
      </g>
    </svg>
  );
}

export const Plot = memo(PlotImpl);
