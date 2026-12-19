/** PROTOTYPE (throwaway): the hour wheel that fades in over the hour dial while it is dragged. The geometry lives here, pure, so it can be tested without a browser. The hours sit on one large circle that hangs from above (its centre is over the dial); the circle turns under a fixed spot at its lowest point, and the hour at the spot is the one that is selected. */
import { HOURS, clamp } from './dial';
import { EASE_V3 } from './theme';

const LAST = HOURS - 1;

/**
 * How the wheel comes and goes (seconds): in quickly, because the finger is already moving; out a touch slower, after the dial has been at rest for a
 * beat, so two quick drags in a row do not make it blink. `near` is how close (in hours) the drum must be to its stop to count as at rest: waiting
 * for the spring's last thousandth would hold the wheel a quarter second after the drum has visibly stopped. The dial's own hours give way to the
 * wheel (`strip`: out first, the wheel a beat behind it) and come back once the wheel is nearly gone, so the two are never a pile of numbers.
 */
export const VEIL = { in: 0.24, out: 0.36, hold: 0.3, near: 0.05, strip: { out: 0.14, lag: 0.06, in: 0.26, back: 0.16 } } as const;
/** In: the strong ease-out every enter uses. Out: the same family with a gentler start, so the fade is spread over the time it has instead of being over in the first 100 ms. */
export const VEIL_EASE = { in: EASE_V3, out: [0.3, 0.55, 0.3, 1] as const } as const;

/** Distance between two neighbouring hours along the wheel (px). A drag is measured in it, so a dot stays under the finger that is dragging it. */
export const PITCH = 40;

export interface Wheel {
  /** Centre of the circle, in the wheel's own box (px). It is above the box's spot: the circle hangs from it. */
  cx: number;
  cy: number;
  r: number;
  /** Angle between two neighbouring hours (radians). */
  step: number;
}

export interface WheelSpec {
  /** Radius of the rim. */
  radius: number;
  /** Distance between two neighbouring hours along the rim (px). */
  pitch: number;
  /** y of the spot (the lowest point of the rim) in the box. */
  spotY: number;
}

export interface Spot {
  x: number;
  y: number;
  /** Degrees clockwise a label turns to follow the rim: zero at the spot, leaning outward (like a dial face) on both sides. */
  deg: number;
}

/** The wheel for a box `width` wide: its spot is at the bottom centre of the rim. */
export function wheelOf(width: number, { radius, pitch, spotY }: WheelSpec): Wheel {
  const r = Math.max(1, radius);
  return { cx: width / 2, cy: spotY - r, r, step: pitch / r };
}

/** Where the hour `d` hours past the selected one is on the wheel (a float, negative before it), at `radius` from the centre (the rim by default). */
export function spotOf(wheel: Wheel, d: number, radius = wheel.r): Spot {
  const a = d * wheel.step;
  return { x: wheel.cx + radius * Math.sin(a), y: wheel.cy + radius * Math.cos(a), deg: -(a * 180) / Math.PI };
}

/** How selected an hour `d` hours from the spot is: 1 on it, 0 a whole hour away, smooth in between (a smoothstep, so it eases in and out of the spot). */
export function emphasis(d: number): number {
  const t = clamp(1 - Math.abs(d), 0, 1);
  return t * t * (3 - 2 * t);
}

/** The hairline rim as an SVG arc through the spot, as wide as `reach` either side of the centre line. */
export function rimPath(wheel: Wheel, reach: number): string {
  const a = Math.asin(Math.min(1, reach / wheel.r));
  const y = (wheel.cy + wheel.r * Math.cos(a)).toFixed(2);
  const x0 = (wheel.cx - wheel.r * Math.sin(a)).toFixed(2);
  const x1 = (wheel.cx + wheel.r * Math.sin(a)).toFixed(2);
  return `M ${x0} ${y} A ${wheel.r} ${wheel.r} 0 0 0 ${x1} ${y}`;
}

/** The hours worth drawing around `center`: those that can be on screen (half the width, plus a margin) with one to spare, kept to the day. */
export function visibleHours(center: number, width: number, pitch: number, margin = 30): number[] {
  const reach = Math.ceil((width / 2 + margin) / Math.max(1, pitch)) + 1;
  const out: number[] = [];
  for (let h = Math.max(0, center - reach); h <= Math.min(LAST, center + reach); h++) out.push(h);
  return out;
}

/** An hour label as the number that is drawn on the wheel and the rest ("8 am" is 8 and am). ":00" of a 24-hour label says nothing the number does not, so it is dropped; a word ("Now") is all number. */
export function splitLabel(text: string): { main: string; suffix: string } {
  const m = /^(\d+)\s*(.*)$/.exec(text.trim());
  if (!m) return { main: text.trim(), suffix: '' };
  return { main: m[1], suffix: /^:\d{2}$/.test(m[2]) ? '' : m[2] };
}
