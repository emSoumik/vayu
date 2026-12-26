/**
 * The opening picture of Routes: a pale street map, seen flat from above, with the ways from here to there turning along its blocks. One takes the
 * wide road with its traffic, one cuts through small streets, one follows the edge of a park. Idle, they are drawn one after another and the clean one
 * stays lit; while real roads are being compared they light up in turn. It is a picture of the idea, never of a real place or trip.
 */
import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import { COLORS } from '../theme';
import { LINE_HUE } from './colors';

export type CityMood = 'idle' | 'compare';
type P = readonly [number, number];

/** Streets run on the whole numbers, blocks lie between them. Half a street's width, in blocks. */
const STREET = 0.075;
/** The one wide road. */
const MAIN_Y = 6;
const MAIN = 0.15;
/** The map is turned a little, as real street grids are. */
const TURN = -0.2;

const START: P = [2, 7];
const END: P = [7, 2];
/** Turn by turn, along street crossings. The last one follows the edge of the park. */
const WAYS: readonly (readonly P[])[] = [
  [START, [2, 6], [7, 6], END],
  [START, [3, 7], [3, 5], [6, 5], [6, 2], END],
  [START, [2, 4], [5, 4], [5, 2], END],
];
const GREEN = 2;
const PARK = new Set([
  '3,1',
  '4,1',
  '3,2',
  '4,2',
  '3,3',
  '4,3',
  '0,8',
  '1,8',
  '7,-3',
  '8,-3',
  '-1,2',
]);

const C = {
  street: '#FFFFFF',
  block: '#EEF0F3',
  building: '#E3E7EC',
  park: '#D8EBD9',
  tree: '#BFDFC3',
  water: '#C9E1EE',
  way: '#AEB5C3',
} as const;

/** Where a map point lands in a `w`×`h` box. The trip sits in the upper part, clear of the card. */
function mapAt(w: number, h: number) {
  const k = Math.min(w / 6.7, (h * 0.5) / 6.4);
  const cos = Math.cos(TURN) * k;
  const sin = Math.sin(TURN) * k;
  return (x: number, y: number): P => [
    w * 0.5 + (x - 4.5) * cos - (y - 4.3) * sin,
    h * 0.315 + (x - 4.5) * sin + (y - 4.3) * cos,
  ];
}

const hash = (a: number, b: number, c = 0) => {
  const n = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const ease = (t: number) => t * t * (3 - 2 * t);

/** The part of a street path from its start to `f` (0..1) of its length. */
function partOf(way: readonly P[], f: number): P[] {
  const lens = way
    .slice(1)
    .map((p, i) => Math.hypot(p[0] - way[i][0], p[1] - way[i][1]));
  let left = lens.reduce((a, b) => a + b, 0) * clamp01(f);
  const out: P[] = [way[0]];
  for (let i = 0; i < lens.length && left > 0; i++) {
    const q = Math.min(1, left / lens[i]);
    out.push([
      way[i][0] + (way[i + 1][0] - way[i][0]) * q,
      way[i][1] + (way[i + 1][1] - way[i][1]) * q,
    ]);
    left -= lens[i];
  }
  return out;
}

export function StreetCity({
  mood,
  hasEnd,
}: {
  mood: CityMood;
  /** A destination is chosen: its marker lands. */
  hasEnd: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef({ mood, hasEnd });
  live.current = { mood, hasEnd };
  const reduce = !!useReducedMotion();

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const ground = document.createElement('canvas');
    let w = 0;
    let h = 0;
    let raf = 0;
    let last = 0;
    let t = 0;
    let land = 0;
    let since = 0;
    let was: CityMood = 'idle';
    let at = mapAt(1, 1);

    const poly = (g: CanvasRenderingContext2D, pts: P[], fill: string) => {
      g.fillStyle = fill;
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
      g.fill();
    };
    /** Everything that never moves, painted once per size. */
    const paint = (dpr: number) => {
      ground.width = el.width;
      ground.height = el.height;
      const g = ground.getContext('2d');
      if (!g) return;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = C.street;
      g.fillRect(0, 0, w, h);
      const k = Math.hypot(
        at(1, 0)[0] - at(0, 0)[0],
        at(1, 0)[1] - at(0, 0)[1],
      );
      const reach = Math.ceil(Math.hypot(w, h) / k) + 1;
      const rect = (
        x0: number,
        y0: number,
        x1: number,
        y1: number,
        c: string,
      ) => poly(g, [at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)], c);
      const dot = (x: number, y: number, r: number, c: string) => {
        const [px, py] = at(x, y);
        g.fillStyle = c;
        g.beginPath();
        g.arc(px, py, r * k, 0, Math.PI * 2);
        g.fill();
      };
      for (let i = 4 - reach; i <= 4 + reach; i++)
        for (let j = 4 - reach; j <= 4 + reach; j++) {
          const park = PARK.has(`${i},${j}`);
          // Neighbouring park blocks join up: no street runs through a park.
          const x0 = i + STREET;
          const x1 =
            i + 1 - (park && PARK.has(`${i + 1},${j}`) ? -STREET : STREET);
          const y0 = j + (j === MAIN_Y ? MAIN : STREET);
          const y1 =
            j +
            1 -
            (park && PARK.has(`${i},${j + 1}`)
              ? -STREET
              : j + 1 === MAIN_Y
                ? MAIN
                : STREET);
          rect(x0, y0, x1, y1, park ? C.park : C.block);
          if (park) {
            for (let n = 0; n < 6; n++)
              dot(
                x0 + 0.14 + (x1 - x0 - 0.28) * hash(i, j, n),
                y0 + 0.14 + (y1 - y0 - 0.28) * hash(j, i, n + 9),
                0.05 + 0.035 * hash(i, n),
                C.tree,
              );
            continue;
          }
          // Two to four lots, each with a building set back from the street.
          const cx = x0 + (x1 - x0) * (0.35 + 0.3 * hash(i, j, 1));
          const cy = y0 + (y1 - y0) * (0.35 + 0.3 * hash(i, j, 2));
          const lots: [number, number, number, number][] = [
            [x0, y0, cx, cy],
            [cx, y0, x1, cy],
            [x0, cy, cx, y1],
            [cx, cy, x1, y1],
          ];
          lots.forEach(([a, b, c, d], n) => {
            if (hash(i * 3 + n, j * 5, 4) < 0.35) return;
            const m = 0.05 + 0.04 * hash(i, j, n + 5);
            if (c - a > m * 2.4 && d - b > m * 2.4)
              rect(a + m, b + m, c - m, d - m, C.building);
          });
        }
      // An avenue that ignores the grid, a river past the edge of town, and the lake in the park.
      const stroke = (pts: P[], c: string, width: number) => {
        g.strokeStyle = c;
        g.lineWidth = width * k;
        g.lineCap = 'round';
        g.beginPath();
        const p = pts.map(([x, y]) => at(x, y));
        g.moveTo(p[0][0], p[0][1]);
        for (let i = 1; i < p.length - 1; i++)
          g.quadraticCurveTo(
            p[i][0],
            p[i][1],
            (p[i][0] + p[i + 1][0]) / 2,
            (p[i][1] + p[i + 1][1]) / 2,
          );
        g.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
        g.stroke();
      };
      stroke(
        [
          [-20, 3],
          [-3, 9.4],
          [2, 9.6],
          [8, 9],
          [30, 14],
        ],
        C.water,
        0.7,
      );
      stroke(
        [
          [8, -20],
          [8, 2],
          [8, 9],
          [8, 30],
        ],
        C.street,
        0.26,
      );
      stroke(
        [
          [-20, 6.6],
          [2, -0.6],
          [24, -8],
        ],
        C.street,
        0.24,
      );
      const [lx, ly] = at(4.05, 2.35);
      g.fillStyle = C.water;
      g.beginPath();
      g.ellipse(lx, ly, k * 0.5, k * 0.32, TURN - 0.4, 0, Math.PI * 2);
      g.fill();
    };

    /** Along the streets, with every corner taken as a soft turn. */
    const line = (pts: P[], color: string | CanvasGradient, width: number) => {
      if (pts.length < 2) return;
      const p = pts.map(([x, y]) => at(x, y));
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < p.length - 1; i++) {
        const a = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
        const b = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]);
        ctx.arcTo(
          p[i][0],
          p[i][1],
          p[i + 1][0],
          p[i + 1][1],
          Math.min(13, a / 2, b / 2),
        );
      }
      ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1]);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    };

    const draw = () => {
      const compare = live.current.mood === 'compare';
      const turn = reduce ? GREEN : Math.floor(since / 0.75) % WAYS.length;
      const ways = WAYS.map((way, i) => {
        // Idle: drawn once, in order, and kept. Comparing: all there, lit in turn.
        const f =
          reduce || compare ? 1 : ease(clamp01((t - 0.25 - i * 0.8) / 1.2));
        const lit = compare ? (i === turn ? 1 : 0) : i === GREEN ? 1 : 0;
        return { pts: partOf(way, f), lit, f };
      }).sort((a, b) => a.lit - b.lit);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.drawImage(ground, 0, 0);
      const dpr = el.width / (w || 1);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const [sx, sy] = at(START[0], START[1]);
      const [ex, ey] = at(END[0], END[1]);
      // The air clears along the park.
      const clean = ctx.createLinearGradient(sx, sy, ex, ey);
      clean.addColorStop(0, LINE_HUE.yellow);
      clean.addColorStop(0.45, LINE_HUE.green);
      // Traffic keeps to the wide road, in both directions.
      for (let i = 0; i < 12; i++) {
        const back = i % 2 === 1;
        const span = 24;
        const run = (hash(i, 3) * span + t * (0.45 + 0.2 * hash(i, 9))) % span;
        const x = back ? 16 - run : run - 8;
        const y = MAIN_Y + (back ? -0.115 : 0.115);
        poly(
          ctx,
          [
            at(x - 0.1, y - 0.035),
            at(x + 0.1, y - 0.035),
            at(x + 0.1, y + 0.035),
            at(x - 0.1, y + 0.035),
          ],
          i % 3 === 0 ? LINE_HUE.orange : '#7A8499',
        );
      }
      for (const { pts, lit } of ways) {
        line(pts, '#FFFFFF', lit ? 11 : 8);
        line(pts, lit ? clean : C.way, lit ? 7 : 4.5);
      }

      // Someone walking the green way.
      const green = ways.find((x) => x.lit);
      if (green && green.f >= 1 && !reduce && !compare) {
        const walk = partOf(WAYS[GREEN], ((t - 3.2) % 11) / 10);
        const [x, y] = walk[walk.length - 1];
        const [px, py] = at(x, y);
        ctx.fillStyle = COLORS.white;
        ctx.strokeStyle = LINE_HUE.green;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(px, py, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.fillStyle = COLORS.white;
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(sx, sy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const r = 9 + 3 * Math.sin(Math.PI * land);
      ctx.fillStyle = COLORS.ink;
      ctx.strokeStyle = COLORS.white;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(ex - r, ey - r, r * 2, r * 2, 5);
      ctx.fill();
      ctx.stroke();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - (last || now)) / 1000);
      last = now;
      t += dt;
      if (live.current.mood !== was) {
        was = live.current.mood;
        since = 0;
      }
      since += dt;
      land = live.current.hasEnd ? Math.min(1, land + dt * 2.4) : 0;
      draw();
      raf = requestAnimationFrame(tick);
    };
    const size = () => {
      const rect = el.getBoundingClientRect();
      if (!el.offsetWidth) return;
      w = el.offsetWidth;
      h = el.offsetHeight;
      const dpr = Math.min(
        2,
        (window.devicePixelRatio || 1) * (rect.width / w || 1),
      );
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      at = mapAt(w, h);
      paint(dpr);
      draw();
    };
    if (reduce) t = 20;
    const ro = new ResizeObserver(size);
    ro.observe(el);
    size();
    // Nothing is drawn while another tab covers it.
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      last = 0;
      if (e.isIntersecting && !reduce) raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [reduce]);

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
      }}
    />
  );
}
