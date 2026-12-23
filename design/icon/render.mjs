// Paints the Vayu icon pixel by pixel: a wave of air curling under a sky that
// falls from blue into a warm dawn. The wave is a smooth spine with a varying
// radius, so its edge and shadows are measured from the same curve, and it is
// placed for a round mask.
const clamp = (t) => Math.min(1, Math.max(0, t));
const ss = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const hex = (h) =>
  [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
const mix = (a, b, t) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t);

// The curve: an easy run that turns ever tighter and stops short of closing.
const spine = (() => {
  const N = 900;
  const LEN = 2000;
  const [TAIL, FULL, TIP] = [22, 114, 34]; // radius along the wave
  let pts = [];
  let x = 0;
  let y = 0;
  for (let i = 0; i <= N; i++) {
    const s = i / N;
    const h =
      ((14 * Math.cos((Math.PI * s) / 0.3) * (1 - ss(0.4, 0.62, s)) -
        338 * Math.max(0, (s - 0.24) / 0.76) ** 1.36) *
        Math.PI) /
      180;
    const r =
      s < 0.52
        ? TAIL + (FULL - TAIL) * (0.55 * ss(0, 0.52, s) + (0.45 * s) / 0.52)
        : FULL +
          (TIP - FULL) * (0.5 * ss(0.52, 1, s) + (0.5 * (s - 0.52)) / 0.48);
    pts.push({ x, y: y * 0.96, r });
    x += (Math.cos(h) * LEN) / N;
    y += (Math.sin(h) * LEN) / N;
  }
  // Round off the change of width at the thickest point.
  for (let n = 0; n < 3; n++) {
    pts = pts.map((p, i) => {
      const w = Math.min(60, i, N - i);
      const span = pts.slice(i - w, i + w + 1);
      return { ...p, r: span.reduce((t, q) => t + q.r, 0) / span.length };
    });
  }
  return pts;
})();

// Where a round mask wants it: mostly the centre of the smallest circle that
// holds the wave, leaning a little toward its centre of mass.
const PLACE = (() => {
  const weight = spine.reduce((t, p) => t + p.r, 0);
  const mass = ['x', 'y'].map(
    (k) => spine.reduce((t, p) => t + p[k] * p.r, 0) / weight,
  );
  const reach = ([cx, cy]) =>
    spine.reduce(
      (m, p) => {
        const d = Math.hypot(p.x - cx, p.y - cy) + p.r;
        return d > m.d ? { d, p } : m;
      },
      { d: 0 },
    );
  const mid = [...mass];
  for (let i = 1; i < 4000; i++) {
    const { p } = reach(mid);
    mid[0] += (p.x - mid[0]) / (i + 8);
    mid[1] += (p.y - mid[1]) / (i + 8);
  }
  const [x, y] = mid.map((v, i) => v + 0.3 * (mass[i] - v));
  return { x, y, r: reach([x, y]).d };
})();

// The sky, top to bottom. White sits between blue and peach so neither muddies
// the other, and the whole run fits inside a round mask.
const SKY = [
  [0.04, '#2F6FE0'],
  [0.32, '#5A9DF3'],
  [0.56, '#A6D2FA'],
  [0.71, '#EAF5FD'],
  [0.81, '#FFF0E4'],
  [0.98, '#FFBF97'],
].map(([at, colour]) => [at, hex(colour)]);
const SHADE = hex('#2B55A8');
const WHITE = hex('#FFFFFF');
const TAIL_TINT = hex('#EAF3FF');
const BODY_TINT = hex('#EDF6FF');
const DEEP = hex('#2459CC');
const WARM = hex('#FFA987');

const glow = (c, colour, du, dv, k) =>
  mix(c, colour, k * Math.exp(-(du * du + dv * dv)));

const sky = (u, v) => {
  const t = v + 0.1 * (u - 0.5);
  let i = 0;
  while (i < SKY.length - 2 && t > SKY[i + 1][0]) i++;
  const [[a, from], [b, to]] = [SKY[i], SKY[i + 1]];
  const p = clamp((t - a) / (b - a));
  let c = mix(from, to, (ss(0, 1, p) + p) / 2);
  c = glow(c, DEEP, (u - 0.02) / 0.45, (v - 0.02) / 0.38, 0.6);
  return glow(c, WARM, (u - 0.82) / 0.36, (v - 0.98) / 0.2, 0.55);
};

/**
 * radius: how far the wave reaches from the centre, in canvas px of 1024.
 * weight: extra width in canvas px, for small sizes.
 * Returns size x size x 3 sRGB bytes.
 */
export function render(size, { radius = 372, weight = 0 } = {}) {
  const k = radius / PLACE.r;
  const pts = spine.map((p) => ({
    x: 512 + (p.x - PLACE.x) * k,
    y: 512 + (p.y - PLACE.y) * k,
    r: p.r * k + weight,
  }));
  const near = (x, y) => {
    let best = Infinity;
    for (const p of pts) {
      const d = Math.hypot(x - p.x, y - p.y) - p.r;
      if (d < best) best = d;
    }
    return best;
  };

  const px = 1024 / size;
  const raw = Buffer.alloc(size * size * 3);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const [x, y] = [(i + 0.5) * px, (j + 0.5) * px];
      const [u, v] = [x / 1024, y / 1024];
      // A tight contact shadow and a wide soft one give the wave a little lift.
      let c = mix(
        sky(u, v),
        SHADE,
        0.12 * Math.exp(-Math.max(0, near(x - 2, y - 10)) / 16) +
          0.17 * Math.exp(-Math.max(0, near(x - 6, y - 40)) / 80),
      );
      const cover = ss(px * 0.9, -px * 0.9, near(x, y));
      if (cover > 0) {
        let ink = glow(
          WHITE,
          TAIL_TINT,
          (u - 0.16) / 0.34,
          (v - 0.72) / 0.28,
          0.9,
        );
        ink = glow(ink, BODY_TINT, (u - 0.74) / 0.26, (v - 0.66) / 0.24, 0.8);
        c = mix(c, ink, 0.975 * cover);
      }
      let g = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
      g = (g - Math.floor(g) - 0.5) * (size >= 180 ? 0.022 : 0); // fine grain
      for (let n = 0; n < 3; n++)
        raw[(j * size + i) * 3 + n] = Math.round(
          255 * clamp(c[n] ** (1 / 2.2) + g),
        );
    }
  }
  return raw;
}
