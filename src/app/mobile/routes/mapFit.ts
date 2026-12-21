/** Where a route lands on screen once the map frames it. The same Web Mercator fit MapLibre's fitBounds does, so the placeholder drawn before the map loads sits exactly where the real line will. Pure. */

export interface Pad {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export type LngLat = readonly [number, number];

/** MapLibre's tile size: world width in px at zoom 0. */
const TILE = 512;
export const FIT_MAX_ZOOM = 15.5;
/** Least map height left to frame into; a tall sheet gives up some of its padding rather than misframing. */
const MIN_ROOM = 96;

/** Padding the fit actually uses for a map `height` px tall. */
export function fitPadding(pad: Pad, height: number): Pad {
  const room = height - pad.top - pad.bottom;
  return room < MIN_ROOM
    ? { ...pad, bottom: Math.max(24, height - pad.top - MIN_ROOM) }
    : pad;
}

/** Longitude/latitude to the unit Web Mercator square (0..1, y down). */
export function mercator([lng, lat]: LngLat): [number, number] {
  const phi = (Math.max(-85.0511, Math.min(85.0511, lat)) * Math.PI) / 180;
  return [
    (lng + 180) / 360,
    (1 - Math.log(Math.tan(phi) + 1 / Math.cos(phi)) / Math.PI) / 2,
  ];
}

export function boundsOf(
  points: readonly LngLat[],
): [[number, number], [number, number]] | null {
  if (!points.length) return null;
  let w = Infinity,
    s = Infinity,
    e = -Infinity,
    n = -Infinity;
  for (const [x, y] of points) {
    w = Math.min(w, x);
    e = Math.max(e, x);
    s = Math.min(s, y);
    n = Math.max(n, y);
  }
  return [
    [w, s],
    [e, n],
  ];
}

/** A projector from lng/lat to screen px for a `w`×`h` map framed on `points`, or null with nothing to frame. */
export function fitProjector(
  points: readonly LngLat[],
  w: number,
  h: number,
  pad: Pad,
  maxZoom = FIT_MAX_ZOOM,
): ((p: LngLat) => [number, number]) | null {
  const b = boundsOf(points);
  if (!b || w <= 0 || h <= 0) return null;
  const p = fitPadding(pad, h);
  const [x0, y1] = mercator(b[0]);
  const [x1, y0] = mercator(b[1]);
  const boxW = Math.max(1, w - p.left - p.right);
  const boxH = Math.max(1, h - p.top - p.bottom);
  const dx = Math.max(x1 - x0, 1e-12);
  const dy = Math.max(y1 - y0, 1e-12);
  const scale = Math.min(boxW / dx, boxH / dy, TILE * 2 ** maxZoom);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const ox = p.left + boxW / 2;
  const oy = p.top + boxH / 2;
  return (pt) => {
    const [x, y] = mercator(pt);
    return [ox + (x - cx) * scale, oy + (y - cy) * scale];
  };
}
