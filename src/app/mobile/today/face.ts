/** Pure geometry of the hours dial. One spring amount, `focus` (the ruler's `active`), drives every state: at rest (0) the old dial's row of hours and AQI numbers on a quiet curved rim, ticks lowered to 70%, around the white card; swiped (1) the rim bends into the analog wheel, the tick lens rises around the needle and the card folds into the ruler's pill, whose neck and needle reach up through the ticks. Nothing is swapped. */
import { HOURS, clamp, lerp } from './dial';
import { lensAt } from './ruler';

const LAST = HOURS - 1;

export const FACE = {
  /** Arc length (px) of one hour at every focus. */
  pitch: 70,
  /** Ticks per hour: one every ten minutes, 10px apart (the ruler's rhythm). */
  ticks: 6,
  /** Gentle horizon curve at rest; crisp circular analog arc while swiping. */
  radiusRest: 920,
  radiusHeld: 460,
  /** y of the rim at the needle inside the dial box. */
  rimY: 24,
  /** The white card at rest (a column highlight over the label and number rows; its band bar stands where the number would, the hero carries the AQI): top and height in the dial box, corner radius; its width springs to fit, never under `pillW`. */
  pillW: 80,
  pillH: 56,
  pillTop: 14,
  /** The dial box's own height (card top to the number row's foot); the card is shorter now that it holds no number, but the box keeps its size so nothing below moves. */
  boxH: 86,
  pillR: 22,
  /** The pill while swiping: its middle below the rim, its height, and how far above the rim the needle reaches. */
  heldMid: 27,
  heldH: 36,
  heldMin: 62,
  tip: -23,
  /** Radial offsets (px) outside the rim for label, AQI number, band bar and the selected hour's day-part icon at rest. */
  labelRest: 9,
  valueRest: 32,
  barRest: 32,
  glyphRest: 72,
  /** Hours either side of the needle that are drawn (the row is faint past 3). */
  reach: 4.5,
} as const;

/** The pill's label: 13px at rest (in the card), 20px while swiping, the big selected time of the old wheel. */
export const LABEL_REST = 13;
export const LABEL_HELD = 20;

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const smooth = (t: number): number => t * t * (3 - 2 * t);

/** Curvature (1 / R) interpolates linearly so the row bends evenly into the circular wheel. */
export const radiusAt = (focus: number): number => {
  const f = clamp(focus, 0, 1);
  return (
    1 / (1 / FACE.radiusRest + f * (1 / FACE.radiusHeld - 1 / FACE.radiusRest))
  );
};

export interface Pose {
  x: number;
  y: number;
  /** Degrees clockwise (negative on the right) so each hour points toward the circle's centre. */
  deg: number;
}

/** Position and angle on the rim for an hour `d` hours past the needle. */
export function rimPose(d: number, focus: number, width: number): Pose {
  const R = radiusAt(focus);
  const th = (d * FACE.pitch) / R;
  return {
    x: width / 2 + R * Math.sin(th),
    y: FACE.rimY - R * (1 - Math.cos(th)),
    deg: (-th * 180) / Math.PI,
  };
}

/** Smoothstep proximity to the needle: 1 at `a = 0`, 0 at `|a| >= 1`. */
export const near = (a: number): number => smooth(clamp(1 - Math.abs(a), 0, 1));

export const ramp = (f: number, from: number, to: number): number =>
  clamp((f - from) / (to - from), 0, 1);

/** Hour label scale relative to rest size: an even row at rest, slightly larger neighbours on the wheel (the selected hour lives in the pill). */
export const labelScale = (a: number, focus: number): number => {
  const rest = lerp(Math.abs(a), [0, 1, 2, 3, 4], [1, 0.92, 0.86, 0.8, 0.74]);
  const held = lerp(Math.abs(a), [0, 1, 2, 3, 4], [1.08, 1, 0.92, 0.82, 0.74]);
  return mix(rest, held, clamp(focus, 0, 1));
};

/** Radial distance outside the rim: on the row at rest, a step further out on the wheel so the ticks above never touch it. */
export const labelOffset = (a: number, focus: number): number =>
  mix(
    FACE.labelRest,
    lerp(Math.abs(a), [0, 1, 2, 3, 4], [FACE.heldMid, 22, 21, 21, 21]),
    clamp(focus, 0, 1),
  );

export const labelOpacity = (a: number, focus: number): number => {
  const rest = lerp(
    Math.abs(a),
    [0, 1, 2, 3, 3.6, 4.2],
    [1, 0.92, 0.8, 0.42, 0.18, 0],
  );
  const held = lerp(
    Math.abs(a),
    [0, 1, 1.8, 2.6, 3.4],
    [1, 0.78, 0.5, 0.22, 0],
  );
  return mix(rest, held, clamp(focus, 0, 1));
};

/** AQI number under each hour: crisp at rest, yields smoothly in the first half of the swipe bend. */
export const valueScale = (a: number): number =>
  lerp(Math.abs(a), [0, 1, 2, 3, 4], [1, 0.68, 0.58, 0.5, 0.44]);
export const valueOpacity = (a: number, focus: number): number =>
  (1 - ramp(focus, 0.2, 0.6)) *
  lerp(Math.abs(a), [0, 1, 2, 3, 3.6, 4.2], [1, 0.92, 0.8, 0.38, 0.16, 0]);

/** The card's band bar leaves a little sooner than its number, so the body is never empty while it shortens. */
export const barOpacity = (focus: number): number =>
  1 - ramp(focus, 0.05, 0.35);

/** Hours hand over to the pill as they near the needle. At rest the card is wide, so an hour is gone inside 0.72 of an hour and whole again by 1; held, the pill is slimmer: an hour is gone inside 0.58 of an hour and whole again by 0.8, so the pill's own hour is never repeated beside it and its neighbours clear it (`pushOut`). */
export const centreGap = (a: number, focus = 0): number => {
  const f = clamp(focus, 0, 1);
  return smooth(
    clamp(
      (Math.abs(a) - mix(0.72, 0.58, f)) /
        (mix(1, 0.8, f) - mix(0.72, 0.58, f)),
      0,
      1,
    ),
  );
};

/** Held, the hours beside the needle sit a little further out than their true offset so the one just ahead (and behind) stays readable beside the pill; whole offsets from one hour on are exact. */
export const pushOut = (a: number, focus: number): number => {
  const m = Math.abs(a);
  if (m >= 1) return a;
  return Math.sign(a) * mix(m, 0.5 + 0.5 * m, clamp(focus, 0, 1));
};

/** Wheel-only marks (the sparkles): hidden at rest, blooming only while swiping. */
export const wheelOpacity = (focus: number): number => ramp(focus, 0.3, 1);

/** The rim and its ticks are not there at rest (the old dial's clean row); they come in as the wheel forms. */
export const rimInk = (focus: number): number => ramp(focus, 0.05, 0.7);

/** The lens's own `active`: the ruler's 70% at rest, full while swiping. */
export const REST_LENS = 0.7;
export const lensActive = (focus: number): number =>
  mix(REST_LENS, 1, clamp(focus, 0, 1));

/** Continuous hairline circular arc running off both sides of the dial box. */
export function rimPath(focus: number, width: number): string {
  const R = radiusAt(focus);
  const half = width / 2 + 40;
  const th = Math.asin(Math.min(1, half / R));
  const y = (FACE.rimY - R * (1 - Math.cos(th))).toFixed(2);
  return `M ${(width / 2 - half).toFixed(2)} ${y} A ${R.toFixed(2)} ${R.toFixed(2)} 0 0 0 ${(width / 2 + half).toFixed(2)} ${y}`;
}

/** The ruler's lens on the rim: tallest at the needle, shortest at the edge of its reach (raised cosine, no corner anywhere). */
export const TICK_HOUR = 19;
export const TICK_MINOR = 10;
export const TICK_FLOOR = 0.3;
export function tickLength(s: number, hour: boolean, focus: number): number {
  const top = hour ? TICK_HOUR : TICK_MINOR;
  return top * (TICK_FLOOR + (1 - TICK_FLOOR) * lensAt(s)) * lensActive(focus);
}

/**
 * Radial ticks standing up from the rim, in two paths: one every ten minutes and a taller one at every whole hour. Their lengths
 * are the ruler's lens around the needle, scaled by the one focus spring (70% at rest), so the lens rises as the dial is held.
 * An hour tick is left out only where the needle sits (within a few px of it) and grows back at once as its hour leaves. Pure, so testable.
 */
export function tickPaths(
  pos: number,
  focus: number,
  width: number,
): { minor: string; major: string } {
  const n = FACE.ticks;
  const reach = (width / 2 + 24) / FACE.pitch;
  const q0 = Math.max(0, Math.ceil((pos - reach) * n));
  const q1 = Math.min(LAST * n, Math.floor((pos + reach) * n));
  let minor = '';
  let major = '';
  for (let q = q0; q <= q1; q++) {
    const whole = q % n === 0;
    const d = q / n - pos;
    // the needle is the one stroke at its own hour: that tick grows back as the hour leaves
    const out = whole ? smooth(clamp((Math.abs(d) - 0.04) / 0.06, 0, 1)) : 1;
    if (out <= 0.02) continue;
    const p = rimPose(d, focus, width);
    const th = (-p.deg * Math.PI) / 180;
    const ux = Math.sin(th);
    const uy = Math.cos(th);
    const len = tickLength(d * FACE.pitch, whole, focus) * out;
    const a = 0;
    const b = -len;
    const seg = `M${(p.x + ux * a).toFixed(1)} ${(p.y + uy * a).toFixed(1)}L${(p.x + ux * b).toFixed(1)} ${(p.y + uy * b).toFixed(1)}`;
    if (whole) major += seg;
    else minor += seg;
  }
  return { minor, major };
}

/** Horizontal fade for the rim and the row: everything thins out toward both ends of the dial box, well before it climbs to the place name and the Now button. */
export const EDGE = 0.2;
export const EDGE_MASK = `linear-gradient(90deg, transparent 0%, #000 ${EDGE * 100}%, #000 ${100 - EDGE * 100}%, transparent 100%)`;

/** The lens as a static horizontal mask for the ticks (the needle never moves, so the bell is fixed on screen): ink 0.32 at the lens's edge up to 1 at the needle, times the ends' fade. */
export function tickMask(width: number): string {
  const n = 16;
  const R = radiusAt(1);
  const stops: string[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const dx = (t - 0.5) * width;
    const s = R * Math.asin(clamp(dx / R, -1, 1));
    const edge = clamp(Math.min(t, 1 - t) / EDGE, 0, 1);
    const a = (0.32 + 0.68 * lensAt(s)) * smooth(edge);
    stops.push(`rgba(0,0,0,${a.toFixed(3)}) ${(t * 100).toFixed(1)}%`);
  }
  return `linear-gradient(90deg, ${stops.join(', ')})`;
}

/** The whole hour a tap at `x` px from the centre lands on at rest (the row is an arc of radius `radiusRest`, `pitch` px of arc an hour). */
export function hourAtX(x: number, pos: number): number {
  const R = FACE.radiusRest;
  const s = R * Math.asin(clamp(x / R, -1, 1));
  return clamp(Math.round(pos + s / FACE.pitch), 0, LAST);
}

/** Which glyph an hour of the day wears: sunrise, sun, sunset or moon. */
export type Phase = 'sunrise' | 'sun' | 'sunset' | 'moon';
export const phaseOf = (hour: number): Phase =>
  hour >= 5 && hour < 9
    ? 'sunrise'
    : hour >= 9 && hour < 16
      ? 'sun'
      : hour >= 16 && hour < 19
        ? 'sunset'
        : 'moon';

/** Does this hour open a new part of the day (the first hour, dawn, day, dusk, night)? Its icon stays visible along the row. */
export const isPhaseStart = (hour: number): boolean =>
  hour === 0 || phaseOf(hour) !== phaseOf(hour - 1);

/** The selected hour's own icon in the card: bold at rest, gone before the card's bottom edge passes it. */
export const selectedGlyphOpacity = (focus: number): number =>
  0.82 * (1 - ramp(focus, 0, 0.18));

/** The day-part hint, as the old dial wore it: only while swiping, only the hours near the needle (a moon at night, a sunrise in the morning), small and quiet. It travels with its hour so it never pops, and fades back after the swipe. */
export const glyphOpacity = (
  a: number,
  _start: boolean,
  focus: number,
): number => {
  const f = clamp(focus, 0, 1);
  return wheelOpacity(f) * 0.62 * near(a / 1.7) * centreGap(a, f);
};

/** Radial distance of a row icon outside the rim: under the number at rest, under the label on the wheel. */
export const glyphOffset = (a: number, focus: number): number => {
  const rest = lerp(
    Math.abs(a),
    [0, 1, 2, 3, 4],
    [FACE.glyphRest, 54, 52, 50, 48],
  );
  const held = lerp(Math.abs(a), [0, 1, 2, 3, 4], [42, 40, 38, 38, 38]);
  return mix(rest, held, clamp(focus, 0, 1));
};

/** Icon size relative to its 18px drawing: neighbours smaller than the selected one, all a little smaller at rest. */
export const glyphScale = (a: number, focus: number): number =>
  lerp(Math.abs(a), [0, 1, 2], [1.05, 0.92, 0.82]) *
  mix(1, 0.95, clamp(focus, 0, 1));

/** How far a sparkle has twinkled: a slow sine on the dial's position, so it only moves when the dial does. */
export const twinkle = (pos: number, i: number): number =>
  0.5 + 0.5 * Math.sin(pos * 0.8 + i * 2.1);

// ---- The selected hour's silhouette: the old white card at rest folding into the ruler's pill, neck and needle while held.

export interface Shape {
  /** Width, top and bottom (px from the rim at the needle; negative is above it) and corner radius of the body. */
  w: number;
  top: number;
  bottom: number;
  r: number;
  /** 0..1 how far the neck and needle have grown out of the body's top edge. */
  neck: number;
  /** y of the needle's rounded tip. */
  tip: number;
}

const NECK_W = 24;
const NECK_H = 10;
const NEEDLE_W = 3;

/** The body's place along the morph: the card's top drops and its bottom rises into the pill; the needle grows once the body is nearly a pill, so it never pokes out of a card. */
export function shapeAt(focus: number, restW: number, heldW: number): Shape {
  const t = clamp(focus, 0, 1);
  const top = mix(FACE.pillTop - FACE.rimY, FACE.heldMid - FACE.heldH / 2, t);
  const bottom = mix(
    FACE.pillTop + FACE.pillH - FACE.rimY,
    FACE.heldMid + FACE.heldH / 2,
    t,
  );
  const w = mix(restW, heldW, t);
  const r = Math.min(
    mix(FACE.pillR, FACE.heldH / 2, t),
    w / 2,
    (bottom - top) / 2,
  );
  const neck = smooth(ramp(t, 0.3, 1));
  return { w, top, bottom, r, neck, tip: mix(top, FACE.tip, neck) };
}

const f1 = (v: number) => v.toFixed(2);

/** One closed path: the body (a rounded rectangle) with the ruler's concave neck flowing out of its top edge into a thin needle. `grow` pads the body only (the focus ring). */
export function shapePath(s: Shape, grow = 0): string {
  const w = s.w + 2 * grow;
  const top = s.top - grow;
  const bottom = s.bottom + grow;
  const r = Math.min(s.r + grow, w / 2, (bottom - top) / 2);
  const L = -w / 2;
  const R = w / 2;
  const k = grow > 0 ? 0 : s.neck;
  const hw = Math.min((NECK_W / 2) * k, R - r);
  const hd = (NEEDLE_W / 2) * Math.min(1, 2 * k);
  const nh = NECK_H * k;
  const nt = top - nh;
  const tip = Math.min(grow > 0 ? top : s.tip, nt);
  const c = 4 * k;
  return [
    `M${f1(L + r)} ${f1(top)}`,
    `H${f1(-hw)}`,
    `C${f1(-c)} ${f1(top)} ${f1(-hd)} ${f1(top - 0.45 * nh)} ${f1(-hd)} ${f1(nt)}`,
    `L${f1(-hd)} ${f1(tip + hd)}`,
    `A${f1(hd)} ${f1(hd)} 0 0 1 ${f1(hd)} ${f1(tip + hd)}`,
    `L${f1(hd)} ${f1(nt)}`,
    `C${f1(hd)} ${f1(top - 0.45 * nh)} ${f1(c)} ${f1(top)} ${f1(hw)} ${f1(top)}`,
    `H${f1(R - r)}`,
    `A${f1(r)} ${f1(r)} 0 0 1 ${f1(R)} ${f1(top + r)}`,
    `V${f1(bottom - r)}`,
    `A${f1(r)} ${f1(r)} 0 0 1 ${f1(R - r)} ${f1(bottom)}`,
    `H${f1(L + r)}`,
    `A${f1(r)} ${f1(r)} 0 0 1 ${f1(L)} ${f1(bottom - r)}`,
    `V${f1(top + r)}`,
    `A${f1(r)} ${f1(r)} 0 0 1 ${f1(L + r)} ${f1(top)}`,
    'Z',
  ].join('');
}

/** The label inside the body: at the card's top line at rest, centred in the pill while held; 13 → 20 px. */
export const pillLabelY = (focus: number): number =>
  mix(FACE.labelRest, FACE.heldMid, smooth(ramp(focus, 0, 1)));
export const pillLabelSize = (focus: number): number =>
  mix(LABEL_REST, LABEL_HELD, clamp(focus, 0, 1));
