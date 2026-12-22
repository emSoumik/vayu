// Paints the Vayu icon pixel by pixel: one gust of air as a frosted ribbon that
// rolls in from the edge and curls around its own light. The shape is a smooth
// spine with a varying radius, so every edge, glow and shadow is measured from
// the same curve.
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
  blue: hex('#3D98FF'),
  pale: hex('#A2D6FF'),
  white: hex('#FFFFFF'),
  frost: hex('#F4FAFF'),
  deep: hex('#1263E8'),
  azure: hex('#2A80F6'),
  dawn: hex('#FFE1C9'),
  peach: hex('#FFB072'),
  cream: hex('#FFF9F2'),
  lilac: hex('#9ACBFF'),
  shade: hex('#0B5AD6'),
};

// The curve: a level run, then one turn that tightens steadily as it closes.
// Fitted to the 1024 canvas so the curl is 800 tall, centred, 120 from the right.
const spine = (() => {
  const N = 1400;
  const LEN = 2060;
  const pts = [];
  let x = 0;
  let y = 0;
  for (let i = 0; i <= N; i++) {
    const s = i / N;
    const h =
      ((5 - 5 * ss(0, 0.3, s) - 338 * Math.max(0, (s - 0.2) / 0.8) ** 1.42) *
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
      r: 50 + 62 * ss(-0.05, 0.5, s) - 66 * ss(0.5, 1.02, s),
    });
    x += (cos * LEN) / N;
    y += (sin * LEN) / N;
  }
  const curl = pts.filter((p) => p.s > 0.24);
  const top = Math.min(...curl.map((p) => p.y - p.r));
  const bottom = Math.max(...curl.map((p) => p.y + p.r));
  const right = Math.max(...curl.map((p) => p.x + p.r));
  const k = 800 / (bottom - top);
  return pts.map((p) => ({
    ...p,
    x: 904 + (p.x - right) * k,
    y: 512 + (p.y - (top + bottom) / 2) * k,
    r: p.r * k,
  }));
})();

/** Sky behind the ribbon, in linear light. */
const sky = (x, y) => {
  const [u, v] = [x / 1024, y / 1024];
  let c = mix(C.blue, C.azure, ss(0.35, 1, u) * ss(1, 0.3, v));
  c = mix(c, C.pale, 0.8 * bell(Math.hypot(u, v - 0.62), 0.42));
  c = mix(c, C.pale, 0.55 * bell(Math.hypot(u - 0.42, v), 0.36));
  c = mix(c, C.frost, 0.98 * bell(Math.hypot(u + 0.02, v + 0.02), 0.4));
  c = mix(
    c,
    C.deep,
    0.94 * bell(Math.hypot((u - 0.51) * 1.02, v - 0.44), 0.26),
  );
  // Pale blue first, so blue never turns grey or mauve on its way to dawn.
  c = mix(c, C.pale, 0.85 * bell(Math.hypot((u - 1.02) * 0.8, v - 1.02), 0.4));
  c = mix(c, C.dawn, 0.97 * bell(Math.hypot((u - 1.02) * 0.85, v - 1.0), 0.24));
  return c;
};

/**
 * weight: extra ribbon width in canvas px; solid: 0-1, less see-through. Both
 * are for small sizes, where thin and pale shapes disappear.
 * Returns size x size x 3 sRGB bytes.
 */
export function render(size, samples, { weight = 0, solid = 0 } = {}) {
  const pts = spine.map((p) => ({ ...p, r: p.r + weight }));
  // Nearest point of the ribbon: a coarse pass, then every point around the hit.
  const near = (x, y) => {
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
        let c = sky(x, y);
        const { d, p } = near(x, y);
        if (d > 0) {
          const under = Math.max(0, near(x - 6, y - 22).d);
          c = mix(c, C.shade, (0.22 + 0.3 * solid) * Math.exp(-under / 34));
        } else {
          const inward = (x - p.x) * p.nx + (y - p.y) * p.ny;
          const inner = Math.max(0, p.r - inward); // depth from the inner edge
          const outer = Math.max(0, p.r + inward); // depth from the outer edge
          // Frosted body: the sky showing through, whiter along the crest.
          const crest = ss(0.6, 0.9, p.s);
          c = mix(c, C.lilac, 0.55);
          c = mix(c, C.frost, 0.42 + 0.26 * crest + 0.16 * ss(0.3, 0, p.s));
          c = mix(c, C.frost, 0.34 * bell(outer, 46) * ss(0.4, 0.7, p.s));
          c = mix(c, C.frost, 0.3 * bell(inner, 40) * ss(0.45, 0.2, p.s));
          c = mix(c, C.white, 0.6 * solid);
          // The light held inside the curl: cream at the edge, peach as it fades.
          const lit = ss(0.26, 0.5, p.s) * ss(0.88, 0.64, p.s);
          const reach = 0.42 + 0.58 * lit;
          c = mix(c, C.peach, 0.6 * lit * bell(inner - 62 * reach, 54 * reach));
          c = mix(c, C.cream, lit ** 0.8 * (1 - ss(0, 118 * reach, inner)));
          // A hairline of light where the glass ends.
          c = mix(c, C.white, 0.75 * bell(-d, 2.6));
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
