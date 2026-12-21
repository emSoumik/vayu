// Final Vayu gust: hand-steered heading curve + broad-nib width. node gust_final.cjs [json overrides]
const fs = require('fs');
const base = '/Users/soumik/.claude/jobs/6f6c7b53/tmp/favicon/';
const src = fs.readFileSync(
  base + 'v3/variants/' + (process.env.SRC || '31-gust-a') + '.svg',
  'utf8',
);
const C = Object.assign(
  {
    N: 900,
    L: 1000,
    th0: -13,
    thMid: -3,
    s1: 0.56, // body heading (deg, screen; negative = up)
    turn: 372,
    curlPow: 1.75, // curl: total turn, tightening
    nib: -38,
    hair: 0.3,
    W: 0.13, // nib angle, thinnest ratio, max width (fraction of L)
    pIn: 0.34,
    pOutA: 0.5,
    pEnd: 0.1, // pressure envelope
    fitW: 378,
    cap: 0.8,
    cx: 250,
    cy: 238,
    small: false,
  },
  JSON.parse(process.argv[2] || '{}'),
);
const rad = (d) => (d * Math.PI) / 180;
const ss = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
function heading(s) {
  if (s <= C.s1) {
    const u = s / C.s1;
    return C.th0 + (C.thMid - C.th0) * ss(0, 1, u);
  }
  const u = (s - C.s1) / (1 - C.s1);
  return C.thMid - C.turn * Math.pow(u, C.curlPow);
}
function pressure(s) {
  const a = ss(0, C.pIn, s);
  const b = 1 - (1 - C.pEnd) * ss(C.pOutA, 1, s);
  return Math.pow(a, 0.8) * b;
}
// integrate centreline
const P = [];
let x = 0,
  y = 0;
const ds = C.L / C.N;
for (let i = 0; i <= C.N; i++) {
  const s = i / C.N,
    th = rad(heading(s));
  const kap =
    Math.abs(
      rad(heading(Math.min(1, s + 0.001)) - heading(Math.max(0, s - 0.001))),
    ) /
    (0.002 * C.L);
  let w =
    C.L *
    C.W *
    pressure(s) *
    (C.hair + (1 - C.hair) * Math.abs(Math.sin(th - rad(C.nib))));
  if (kap > 0) w = Math.min(w, (C.cap * 2) / kap);
  P.push({ x, y, th, w: Math.max(w, C.L * 0.0015) });
  x += Math.cos(th) * ds;
  y += Math.sin(th) * ds;
}
const Lf = [],
  Rt = [];
for (const p of P) {
  const nx = -Math.sin(p.th),
    ny = Math.cos(p.th);
  Lf.push([p.x + (nx * p.w) / 2, p.y + (ny * p.w) / 2]);
  Rt.push([p.x - (nx * p.w) / 2, p.y - (ny * p.w) / 2]);
}
const all = Lf.concat(Rt);
const minx = Math.min(...all.map((p) => p[0])),
  maxx = Math.max(...all.map((p) => p[0]));
const miny = Math.min(...all.map((p) => p[1])),
  maxy = Math.max(...all.map((p) => p[1]));
const k = C.fitW / (maxx - minx);
const T = ([a, b]) => [
  (a - (minx + maxx) / 2) * k + C.cx,
  (b - (miny + maxy) / 2) * k + C.cy,
];
const f = (n) => +n.toFixed(1);
const poly = (pts) =>
  pts.map((p, i) => (i ? 'L' : 'M') + f(T(p)[0]) + ' ' + f(T(p)[1])).join('');
const outline = poly(Lf.concat(Rt.slice().reverse())) + 'Z';
// top edge highlight = the "upper" side over the body only
const hl = poly(Rt.slice(Math.round(C.N * 0.06), Math.round(C.N * 0.62)));
let out = src.replace(
  /<g filter="url\(#v31a-sh\)">[\s\S]*<\/g><\/svg>/,
  C.small
    ? `<path d="${outline}" fill="#FFFFFF"/></svg>`
    : `<g filter="url(#v31a-sh)"><path d="${outline}" fill="url(#v31a-mk)"/><path d="${hl}" fill="none" stroke="#fff" stroke-opacity="0.9" stroke-width="1.2" stroke-linecap="round"/></g></svg>`,
);
const name = process.env.OUT || 'gust-final';
fs.writeFileSync(base + 'v3/variants/' + name + '.svg', out);
console.log(
  'bbox h',
  f((maxy - miny) * k),
  'thick',
  f(Math.max(...P.map((p) => p.w)) * k),
);
