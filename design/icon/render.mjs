// Paints the Vayu icon pixel by pixel: a V with a breeze woven through it, over
// the left arm and under the right. Every edge, glow and shadow is measured from
// the same curves, and the mark is fitted to a circle so round masks suit it.
const clamp = (t) => Math.min(1, Math.max(0, t));
const ss = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t);
const hex = (h) =>
  [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
const bell = (d, w) => Math.exp(-((d / w) ** 2));
const ramp = (stops) => {
  const c = stops.map(hex);
  return (t) => {
    const x = clamp(t) * (c.length - 1);
    const i = Math.min(c.length - 2, Math.floor(x));
    return mix(c[i], c[i + 1], x - i);
  };
};

const WHITE = hex('#FFFFFF');
const SKY = {
  base: hex('#E4F0FF'),
  white: hex('#FFFFFF'),
  blue: hex('#B5D6FF'),
  peach: hex('#FFD9C4'),
  aqua: hex('#C4F1EE'),
};
const HALO_SHADE = hex('#5B7FC4');

// Cubic Bezier chains, sampled into points.
const curve = (start, ...segs) => {
  const pts = [];
  let [ax, ay] = start;
  for (const [bx, by, cx, cy, dx, dy] of segs) {
    for (let i = pts.length ? 1 : 0; i <= 160; i++) {
      const t = i / 160;
      const u = 1 - t;
      pts.push({
        x: u ** 3 * ax + 3 * u * u * t * bx + 3 * u * t * t * cx + t ** 3 * dx,
        y: u ** 3 * ay + 3 * u * u * t * by + 3 * u * t * t * cy + t ** 3 * dy,
      });
    }
    [ax, ay] = [dx, dy];
  }
  pts.forEach((p, i) => (p.t = i / (pts.length - 1)));
  return pts;
};

const V = curve(
  [318, 270],
  [378, 420, 430, 560, 482, 682],
  [494, 712, 505, 722, 516, 722],
  [528, 722, 540, 712, 552, 682],
  [604, 560, 652, 420, 714, 270],
);
// The V is coloured by place, not along its length, so its arms meet unseamed.
const vee = {
  r: 74,
  across: true,
  color: ramp(['#2440E6', '#1661EE', '#1B78F4', '#12A8F2', '#2FD6D8']),
};

// Back to front: the V, the breeze, then the V's right arm again on top of it.
const STROKES = [
  { ...vee, pts: V, glass: 1 },
  {
    pts: curve(
      [212, 500],
      [262, 594, 372, 610, 500, 532],
      [610, 462, 700, 400, 778, 434],
      [846, 466, 838, 570, 760, 566],
    ),
    r: 60,
    color: ramp(['#FFB23C', '#FF7A4E', '#FF5670', '#EF4596']),
    glass: 0.82,
  },
  { ...vee, pts: V.filter((p) => p.t > 0.58), glass: 0.88, over: true },
];
const HALO = 34;

// Centre the smallest circle that holds the whole mark, and measure its radius.
const BOUND = (() => {
  const all = STROKES.flatMap((s) => s.pts.map((p) => [p.x, p.y, s.r + HALO]));
  let [x, y] = [512, 512];
  const far = () =>
    all.reduce(
      (m, [px, py, r]) => {
        const d = Math.hypot(px - x, py - y) + r;
        return d > m.d ? { d, px, py } : m;
      },
      { d: 0 },
    );
  for (let i = 1; i < 3000; i++) {
    const f = far();
    x += (f.px - x) / (i + 8);
    y += (f.py - y) / (i + 8);
  }
  return { x, y, r: far().d };
})();

/** Soft daylight behind the mark, in linear light. */
const sky = (x, y) => {
  const [u, v] = [x / 1024, y / 1024];
  let c = SKY.base;
  c = mix(c, SKY.blue, bell(Math.hypot(u - 1, v), 0.62));
  c = mix(c, SKY.aqua, 0.8 * bell(Math.hypot(u, v - 0.95), 0.46));
  c = mix(c, SKY.peach, bell(Math.hypot(u - 1, v - 0.98), 0.56));
  c = mix(c, SKY.white, 0.95 * bell(Math.hypot(u - 0.12, v - 0.08), 0.5));
  return c;
};

/**
 * radius: the mark's size, as the radius in canvas px of the circle holding it.
 * weight: extra stroke width in canvas px, and halo: false drops the white
 * border; both are for small sizes. Returns size x size x 3 sRGB bytes.
 */
export function render(size, samples, { radius = 360, weight = 0, halo = true } = {}) {
  const k = radius / BOUND.r;
  const paintAt = (s, hit, x, y) =>
    s.color(s.across ? 0.5 + ((x - 512) / k - (y - 512) / (5 * k)) / 430 : hit.t);
  const strokes = STROKES.map((s) => ({
    ...s,
    r: (s.r + weight) * k,
    pts: s.pts.map((p) => ({
      t: p.t,
      x: 512 + (p.x - BOUND.x) * k,
      y: 512 + (p.y - BOUND.y) * k,
    })),
  }));
  // Signed distance to a stroke: a coarse pass, then every point around the hit.
  const near = ({ pts, r }, x, y) => {
    let best = Infinity;
    let hit = 0;
    const scan = (from, to, step) => {
      for (let i = from; i <= to; i += step) {
        const d = (x - pts[i].x) ** 2 + (y - pts[i].y) ** 2;
        if (d < best) [best, hit] = [d, i];
      }
    };
    scan(0, pts.length - 1, 8);
    scan(Math.max(0, hit - 7), Math.min(pts.length - 1, hit + 7), 1);
    return { d: Math.sqrt(best) - r, t: pts[hit].t };
  };

  const px = 1024 / size;
  const raw = Buffer.alloc(size * size * 3);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const sum = [0, 0, 0];
      for (let a = 0; a < samples * samples; a++) {
        const x = (i + ((a % samples) + 0.5) / samples) * px;
        const y = (j + (Math.floor(a / samples) + 0.5) / samples) * px;
        let c = sky(x, y);
        if (halo) {
          const edge = HALO * k;
          const under = Math.min(...strokes.map((s) => near(s, x, y - 24).d)) - edge;
          c = mix(c, HALO_SHADE, 0.26 * Math.exp(-Math.max(0, under) / 34));
          const d = Math.min(...strokes.map((s) => near(s, x, y).d)) - edge;
          if (d <= 0) c = mix(c, WHITE, 0.82);
        }
        let painted = 0;
        strokes.forEach((s, n) => {
          const hit = near(s, x, y);
          const own = paintAt(s, hit, x, y);
          // The arm on top is only needed where it crosses the breeze.
          const solid = s.over ? ss(14 * k, 6 * k, near(strokes[1], x, y).d) : 1;
          // A shadow only where this stroke passes over paint already there.
          if (painted && hit.d > 0) {
            const under = Math.max(0, near(s, x - 4, y - 16).d);
            c = mix(c, mix(c, own, 0.5).map((v) => v * 0.55), 0.3 * painted * solid * Math.exp(-under / 20));
          }
          if (hit.d > 0) return;
          const depth = -hit.d / s.r; // 0 at the edge, 1 along the middle
          // Light falls from the top left: a lit flank and a deeper one.
          const lit = near(s, x + 0.34 * s.r, y + 0.42 * s.r).d;
          const dim = near(s, x - 0.34 * s.r, y - 0.42 * s.r).d;
          let ink = mix(own, WHITE, 0.3 * ss(-0.5 * s.r, 0.3 * s.r, lit) * ss(0, 0.45, depth));
          ink = mix(ink, own.map((v) => v * 0.7), 0.45 * ss(-0.5 * s.r, 0.3 * s.r, dim));
          ink = mix(ink, WHITE, 0.5 * bell(-hit.d - 3, 4));
          // Frosted: what is underneath shows through, with soft edges.
          let clear = 0;
          if (painted && n) {
            let below = c;
            for (const u of strokes.slice(0, n)) {
              const h = near(u, x, y);
              const cover = ss(34, -34, h.d);
              below = mix(below, paintAt(u, h, x, y), cover);
              clear = Math.max(clear, cover);
            }
            ink = mix(ink, below, (1 - s.glass) * 1.5 * clear);
          }
          c = mix(c, ink, solid);
          painted = 1;
        });
        for (let q = 0; q < 3; q++) sum[q] += c[q];
      }
      let g = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
      g = (g - Math.floor(g) - 0.5) * (size >= 180 ? 0.012 : 0); // hides banding
      for (let q = 0; q < 3; q++)
        raw[(j * size + i) * 3 + q] = Math.round(
          255 * clamp((sum[q] / samples ** 2) ** (1 / 2.2) + g),
        );
    }
  }
  return raw;
}
