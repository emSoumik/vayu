// Paints the Vayu icon pixel by pixel: one gust of air as a frosted ribbon that
// curls around its own light and crosses back over itself, under a sky going
// from blue to a warm dawn. The shape is a smooth spine with a varying radius,
// so every edge, glow and shadow is measured from the same curve, and the whole
// gust is fitted to a circle so round masks never cut it.
const clamp = (t) => Math.min(1, Math.max(0, t));
const ss = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const mix = (a, b, t) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t);
const hex = (h) =>
  [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
const bell = (d, w) => Math.exp(-((d / w) ** 2));

const C = {
  blue: hex('#2F86F5'),
  sky: hex('#6DB4FB'),
  pale: hex('#BEDFFC'),
  frost: hex('#F4FAFF'),
  white: hex('#FFFFFF'),
  deep: hex('#1C62DC'),
  blush: hex('#FFDCC8'),
  apricot: hex('#FFAE72'),
  dawn: hex('#FFE1C9'),
  peach: hex('#FFB072'),
  cream: hex('#FFF9F2'),
  lilac: hex('#9ACBFF'),
  shade: hex('#2F5FB8'),
};

// The curve: a level run, then one turn that tightens steadily as it closes,
// far enough for the tip to cross the ribbon below it.
const spine = (() => {
  const N = 1600;
  const LEN = 2000;
  const pts = [];
  let x = 0;
  let y = 0;
  for (let i = 0; i <= N; i++) {
    const s = i / N;
    const h =
      ((5 - 5 * ss(0, 0.3, s) - 405 * Math.max(0, (s - 0.18) / 0.82) ** 1.25) *
        Math.PI) /
      180;
    const [cos, sin] = [Math.cos(h), Math.sin(h)];
    // nx, ny point into the curl.
    pts.push({
      s,
      x,
      y,
      nx: sin,
      ny: -cos,
      r: 40 + 62 * ss(-0.05, 0.5, s) - 50 * ss(0.5, 1.02, s),
    });
    x += (cos * LEN) / N;
    y += (sin * LEN) / N;
  }
  // The smallest circle that holds the gust.
  let [cx, cy] = [
    pts.reduce((a, p) => a + p.x, 0) / pts.length,
    pts.reduce((a, p) => a + p.y, 0) / pts.length,
  ];
  let reach = 0;
  for (let i = 1; i < 4000; i++) {
    let far = pts[0];
    reach = 0;
    for (const p of pts) {
      const d = Math.hypot(p.x - cx, p.y - cy) + p.r;
      if (d > reach) [reach, far] = [d, p];
    }
    cx += (far.x - cx) / (i + 8);
    cy += (far.y - cy) / (i + 8);
  }
  return pts.map((p) => ({
    ...p,
    x: (p.x - cx) / reach,
    y: (p.y - cy) / reach,
    r: p.r / reach,
  }));
})();

/** Sky behind the ribbon, in linear light: blue overhead, dawn below. */
const sky = (x, y) => {
  const [u, v] = [x / 1024, y / 1024];
  const t = v + 0.14 * (u - 0.5);
  let c = mix(C.blue, C.sky, ss(0.05, 0.5, t));
  c = mix(c, C.pale, ss(0.4, 0.7, t));
  c = mix(c, C.blush, ss(0.62, 0.88, t));
  c = mix(c, C.apricot, ss(0.78, 1.08, t));
  c = mix(c, C.pale, 0.7 * bell(Math.hypot(u, v), 0.55));
  c = mix(c, C.frost, 0.7 * bell(Math.hypot(u + 0.02, v + 0.02), 0.34));
  c = mix(c, C.deep, 0.7 * bell(Math.hypot(u - 0.56, v - 0.43), 0.24));
  return c;
};

/** The frosted ribbon over whatever colour is already there. */
const glass = (under, d, p, x, y, solid) => {
  const inward = (x - p.x) * p.nx + (y - p.y) * p.ny;
  const inner = Math.max(0, p.r - inward); // depth from the inner edge
  const outer = Math.max(0, p.r + inward); // depth from the outer edge
  // Frosted body: what is behind showing through, whiter along the crest.
  const crest = ss(0.6, 0.9, p.s);
  let c = mix(under, C.lilac, 0.4);
  c = mix(c, C.frost, 0.46 + 0.22 * crest + 0.16 * ss(0.3, 0, p.s));
  c = mix(c, C.frost, 0.34 * bell(outer, 46) * ss(0.4, 0.7, p.s));
  c = mix(c, C.frost, 0.3 * bell(inner, 40) * ss(0.45, 0.2, p.s));
  c = mix(c, C.white, 0.6 * solid);
  // The light held inside the curl: cream at the edge, peach as it fades.
  const lit = ss(0.26, 0.5, p.s) * ss(0.86, 0.64, p.s);
  const reach = 0.42 + 0.58 * lit;
  c = mix(c, C.peach, 0.6 * lit * bell(inner - 62 * reach, 54 * reach));
  c = mix(c, C.cream, lit ** 0.8 * (1 - ss(0, 118 * reach, inner)));
  // A hairline of light where the glass ends.
  return mix(c, C.white, 0.6 * bell(-d, 2.6));
};

/**
 * radius: the gust's size, as the radius in canvas px of the circle holding it.
 * weight: extra ribbon width in canvas px; solid: 0-1, less see-through. Both
 * are for small sizes, where thin and pale shapes disappear.
 * Returns size x size x 3 sRGB bytes.
 */
export function render(
  size,
  samples,
  { radius = 390, weight = 0, solid = 0 } = {},
) {
  const all = spine.map((p) => ({
    ...p,
    x: 500 + p.x * radius,
    y: 532 + p.y * radius,
    r: p.r * radius + weight,
  }));
  // Where the gust crosses itself, `over` lies on `lower`. The other two only
  // overlap each other, to make one unbroken ribbon.
  const under = all.filter((p) => p.s <= 0.74);
  const lower = all.filter((p) => p.s <= 0.46);
  const over = all.filter((p) => p.s >= 0.68);
  // Nearest point of the ribbon: a coarse pass, then every point around the hit.
  const near = (pts, x, y) => {
    let best = Infinity;
    let hit = 0;
    const scan = (from, to, step) => {
      for (let i = from; i <= to; i += step) {
        const d = Math.hypot(x - pts[i].x, y - pts[i].y) - pts[i].r;
        if (d < best) [best, hit] = [d, i];
      }
    };
    scan(0, pts.length - 1, 6);
    scan(Math.max(0, hit - 5), Math.min(pts.length - 1, hit + 5), 1);
    return { d: best, p: pts[hit] };
  };

  const px = 1024 / size;
  const raw = Buffer.alloc(size * size * 3);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const sum = [0, 0, 0];
      for (let a = 0; a < samples * samples; a++) {
        const x = (i + ((a % samples) + 0.5) / samples) * px;
        const y = (j + (Math.floor(a / samples) + 0.5) / samples) * px;
        const air = sky(x, y);
        const shadow = (c, pts) => {
          const d = Math.max(0, near(pts, x - 6, y - 22).d);
          return mix(c, C.shade, (0.2 + 0.3 * solid) * Math.exp(-d / 34));
        };
        const a1 = near(under, x, y);
        const top = near(over, x, y);
        const low = near(lower, x, y);
        let c;
        if (top.d <= 0 && low.d <= 0) {
          // Frosted: the ribbon underneath shows through the one crossing it.
          const back = shadow(glass(air, low.d, low.p, x, y, solid), over);
          c = glass(back, top.d, top.p, x, y, solid);
        } else {
          // One ribbon: the edge is wherever neither part reaches further.
          const { d, p } = top.d < a1.d ? top : a1;
          if (d > 0) c = shadow(air, all);
          else {
            c = glass(air, d, p, x, y, solid);
            if (low.d <= 0) c = shadow(c, over);
          }
        }
        for (let k = 0; k < 3; k++) sum[k] += c[k];
      }
      let g = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
      g = (g - Math.floor(g) - 0.5) * (size >= 180 ? 0.009 : 0); // hides banding
      for (let k = 0; k < 3; k++)
        raw[(j * size + i) * 3 + k] = Math.round(
          255 * clamp((sum[k] / samples ** 2) ** (1 / 2.2) + g),
        );
    }
  }
  return raw;
}
