export const TABS = ['today', 'routes', 'trends', 'you'] as const;
export type Tab = (typeof TABS)[number];

/** Tallest dock (px). Layout that must clear the dock reads --vw-dock-h; this is only the ceiling and test fallback. */
export const DOCK_H = 64;
/** Dock height scales with the screen's width (never its height: Safari's toolbar changes that mid-scroll): 56 on a 320 phone, 63 on a 393 one, 64 from 400 up. */
export const DOCK_H_CSS = 'clamp(56px, calc(14cqi + 8px), 64px)';
/** Shell padding around the capsule. Capsule radius = shell radius - pad, so the two stay concentric. */
export const DOCK_PAD = 6;
/** Space between tab slots. */
export const DOCK_GAP = 4;
/** Scale the dock steps back to while minimised on scroll. A transform of the whole pill, so its box, radii and capsule stay concentric and nothing reflows. */
export const DOCK_MINIMISED = 0.86;
/** Icon box inside each slot. */
export const DOCK_ICON = 22;
/** Icon to label inside the capsule. */
export const DOCK_LABEL_GAP = 8;
const LABEL_GAP = DOCK_LABEL_GAP;
/** Text side of the capsule gets a little more room than the icon side (optical balance). */
const LABEL_TAIL = 4;

export const dockBottom = (framed: boolean) =>
  framed
    ? '24px'
    : 'calc(var(--vw-edge-bottom, max(12px, env(safe-area-inset-bottom, 0px))) + clamp(8px, 3cqi, 12px))';

/** Same formula as DOCK_H_CSS, for the JS geometry. `width` is the shell's width. */
export function dockHeight(width: number): number {
  return Math.round(Math.min(DOCK_H, Math.max(56, 0.14 * width + 8)));
}

export interface DockGeom {
  /** Slot (inactive tab) size: square, = dock height - 2 * pad. */
  s: number;
  /** Capsule width (the active tab): equal to s when the dock is condensed. */
  cap: number;
  /** Label slot width inside the capsule (0 when condensed). */
  label: number;
}

/** Geometry for a dock of height `h`. The capsule holds the icon and the widest label of the current language, so its width never changes between tabs and the dock never resizes on a switch. `maxTrack` caps it on narrow screens (the label then ellipsizes). */
export function dockGeom(
  h: number,
  widestLabel: number,
  maxTrack: number,
  condensed: boolean,
): DockGeom {
  const s = h - DOCK_PAD * 2;
  if (condensed) return { s, cap: s, label: 0 };
  const side = (s - DOCK_ICON) / 2;
  const full = side + DOCK_ICON + LABEL_GAP + widestLabel + side + LABEL_TAIL;
  const room = maxTrack - (TABS.length - 1) * (s + DOCK_GAP);
  const cap = Math.max(s, Math.min(full, room));
  return {
    s,
    cap,
    label: Math.max(
      0,
      cap - (side + DOCK_ICON + LABEL_GAP + side + LABEL_TAIL),
    ),
  };
}

/** Left edge of slot i while tab `active` holds the capsule. */
export function slotX(i: number, active: number, g: DockGeom): number {
  return i * (g.s + DOCK_GAP) + (i > active ? g.cap - g.s : 0);
}

export function slotW(i: number, active: number, g: DockGeom): number {
  return i === active ? g.cap : g.s;
}

export function trackW(g: DockGeom): number {
  return (TABS.length - 1) * (g.s + DOCK_GAP) + g.cap;
}

/** Hit hysteresis (px): a finger must be this far into a neighbouring slot before the capsule moves to it. */
export const SCRUB_HYSTERESIS = 6;

/**
 * Which tab is under `x` (track-local px) while the capsule sits on `current`. Tested against the layout the capsule has now (the capsule is wide,
 * the others are discs). Moving the capsule to slot k makes the new capsule cover the old slot k, so the finger stays inside it and the choice is stable;
 * the hysteresis keeps a finger resting on a boundary from flickering.
 */
export function scrubIndex(x: number, current: number, g: DockGeom): number {
  const n = TABS.length;
  const cur0 = slotX(current, current, g);
  const cur1 = cur0 + slotW(current, current, g);
  if (x >= cur0 - SCRUB_HYSTERESIS && x <= cur1 + SCRUB_HYSTERESIS)
    return current;
  let best = current;
  let bestD = Infinity;
  for (let i = 0; i < n; i++) {
    const a = slotX(i, current, g);
    const b = a + slotW(i, current, g);
    const d = x < a ? a - x : x > b ? x - b : 0;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}
