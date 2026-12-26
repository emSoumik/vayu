/** The chosen route as a street: trees for its share of green, water where it passes some, low houses for quiet streets, tall blocks and cars for
 * busy roads. The path in front carries the air along the way. Switching routes grows and shrinks the same street. A summary of the whole route,
 * not a view of one spot (the source note says so). */
import { motion, useReducedMotion } from 'motion/react';
import type { RouteOption, RouteTravelMode } from '../../lib/routes';
import { COLORS } from '../theme';
import { bandHue } from './colors';
import { effectivePm25Of } from './compare';
import { LOTS, MAX_CARS, sceneOf, type Lot } from './sceneModel';
import { bandOf, type Stretch } from './stretches';

const W = 350;
const H = 132;
/** Empty sky left out at the top. */
const CROP = 24;
/** Where everything stands. */
const BASE = 98;
const LOT = W / LOTS;
const KINDS: readonly Lot[] = ['water', 'tower', 'house', 'tree'];
const CSS = `
  @keyframes rtCar { from { transform: translateX(-30px) } to { transform: translateX(${W + 30}px) } }
  @keyframes rtCarBack { from { transform: translateX(${W + 30}px) } to { transform: translateX(-30px) } }
  @keyframes rtWalk { from { transform: translateX(10px) } to { transform: translateX(${W - 10}px) } }
  @media (prefers-reduced-motion: reduce) { .rt-move { animation-play-state: paused !important } }
`;
const wob = (i: number, k: number) => {
  const n = Math.sin(i * 91.7 + k * 47.3) * 9173.1;
  return n - Math.floor(n);
};

function LotArt({ kind, i }: { kind: Lot; i: number }) {
  const x = i * LOT;
  const c = x + LOT / 2;
  if (kind === 'water')
    return (
      <>
        <rect
          x={x - 1}
          y={BASE - 9}
          width={LOT + 2}
          height={9}
          fill="#A9D6EE"
        />
        <rect
          x={x + 4 + 8 * wob(i, 1)}
          y={BASE - 6}
          width={11}
          height={1.6}
          rx={0.8}
          fill="#FFFFFF"
        />
      </>
    );
  if (kind === 'tree') {
    const r = 11 + 4 * wob(i, 2);
    const y = BASE - 13 - r;
    return (
      <>
        <rect
          x={c - 1.25}
          y={BASE - 18}
          width={2.5}
          height={18}
          fill="#8A9A86"
        />
        <circle cx={c} cy={y} r={r} fill="#7FC48D" />
        <circle
          cx={c - r * 0.25}
          cy={y - r * 0.28}
          r={r * 0.62}
          fill="#9DD6A7"
        />
        <circle cx={c + 11} cy={BASE - 11} r={7} fill="#8FCD9B" />
      </>
    );
  }
  const tall = kind === 'tower';
  const h = tall ? 50 + 24 * wob(i, 3) : 19 + 9 * wob(i, 4);
  const w = LOT - (tall ? 5 : 4);
  const side = w * 0.28;
  const rows = tall ? Math.floor((h - 10) / 9) : 1;
  return (
    <>
      <rect
        x={c - w / 2}
        y={BASE - h}
        width={w}
        height={h}
        rx={1.5}
        fill="#FFFFFF"
      />
      <rect
        x={c + w / 2 - side}
        y={BASE - h}
        width={side}
        height={h}
        rx={1.5}
        fill={tall ? '#C6CEDC' : '#DCE2EB'}
      />
      {Array.from({ length: rows }, (_, k) => (
        <g key={k} fill="#CBD5E3">
          <rect
            x={c - w / 2 + 4}
            y={BASE - h + 7 + k * 9}
            width={3.6}
            height={4}
          />
          <rect
            x={c - w / 2 + 10}
            y={BASE - h + 7 + k * 9}
            width={3.6}
            height={4}
          />
        </g>
      ))}
    </>
  );
}

export function StreetScene({
  route,
  mode,
  stretches,
}: {
  route: RouteOption;
  mode: RouteTravelMode;
  stretches: readonly Stretch[] | null;
}) {
  const reduce = !!useReducedMotion();
  const scene = sceneOf(route);
  if (!scene) return null;
  const parts =
    stretches && stretches.length > 1
      ? stretches.map((s) => ({ id: s.id, km: s.km, band: s.band }))
      : [{ id: 'all', km: 1, band: bandOf(effectivePm25Of(route)) }];
  const total = parts.reduce((a, b) => a + b.km, 0) || 1;
  let from = 0;
  return (
    <svg
      viewBox={`0 ${CROP} ${W} ${H - CROP}`}
      width="100%"
      aria-hidden="true"
      style={{ display: 'block', borderRadius: 20, background: '#E4EFF8' }}
    >
      <style>{CSS}</style>
      {/* The city behind, the same for every route. */}
      {Array.from({ length: 16 }, (_, i) => {
        const h = 26 + 44 * wob(i, 7);
        return (
          <rect
            key={i}
            x={i * 23 - 6}
            y={BASE - h}
            width={20}
            height={h}
            fill="#D3E2EF"
          />
        );
      })}
      {scene.lots.map((lot, i) =>
        KINDS.map((kind) => (
          <motion.g
            key={i + kind}
            initial={reduce ? false : { scaleY: 0 }}
            animate={{ scaleY: lot === kind ? 1 : 0 }}
            transition={
              reduce
                ? { duration: 0 }
                : {
                    type: 'spring',
                    duration: 0.6,
                    bounce: 0.18,
                    delay: (lot === kind ? 0.08 : 0) + i * 0.018,
                  }
            }
            style={{
              transformBox: 'view-box',
              transformOrigin: `0px ${BASE}px`,
            }}
          >
            <LotArt kind={kind} i={i} />
          </motion.g>
        )),
      )}
      <rect y={BASE} width={W} height={12} fill="#F6F8FB" />
      <rect y={BASE + 12} width={W} height={H - BASE - 12} fill="#C3CBD8" />
      <line
        x1={0}
        x2={W}
        y1={BASE + 23}
        y2={BASE + 23}
        stroke="#FFFFFF"
        strokeWidth={1.2}
        strokeDasharray="9 9"
        opacity={0.8}
      />
      {parts.map((p) => {
        const x = (from / total) * W;
        from += p.km;
        return (
          <rect
            key={p.id}
            x={x}
            y={BASE + 3.5}
            width={(p.km / total) * W}
            height={5}
            fill={bandHue(p.band)}
            style={{ transition: 'fill 300ms' }}
          />
        );
      })}
      {Array.from({ length: MAX_CARS }, (_, i) => {
        const back = i % 2 === 1;
        const s = 7 + 5 * wob(i, 5);
        const y = back ? BASE + 14 : BASE + 25;
        return (
          <g
            key={i}
            style={{
              opacity: i < scene.cars ? 1 : 0,
              transition: `opacity 320ms ${i * 40}ms`,
            }}
          >
            <g
              className="rt-move"
              style={{
                animation: `${back ? 'rtCarBack' : 'rtCar'} ${s}s linear ${-s * wob(i, 6)}s infinite`,
              }}
            >
              <rect
                y={y}
                width={i % 3 === 2 ? 26 : 17}
                height={6.5}
                rx={2.6}
                fill={
                  i % 3 === 0 ? '#E8832E' : i % 3 === 1 ? '#4C5670' : '#FFFFFF'
                }
              />
            </g>
          </g>
        );
      })}
      <g
        className="rt-move"
        style={{
          animation: `rtWalk ${mode === 'cycle' ? 9 : 18}s linear -4s infinite`,
        }}
      >
        <circle
          cy={BASE + 6}
          r={5.5}
          fill={COLORS.white}
          stroke={COLORS.ink}
          strokeWidth={3.2}
        />
      </g>
    </svg>
  );
}
