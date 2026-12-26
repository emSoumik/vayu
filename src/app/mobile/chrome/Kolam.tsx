import { COLORS } from '../theme';

const G = 26;
const DOTS = [-1, 0, 1].flatMap((r) =>
  [-1, 0, 1].map((c) => [c * G, r * G] as const),
);

const KOLAM_PATH = (() => {
  const d = G * 1.9;
  const diamond = `M 0 ${-d} Q ${d * 0.12} ${-d * 0.12} ${d} 0 Q ${d * 0.12} ${d * 0.12} 0 ${d} Q ${-d * 0.12} ${d * 0.12} ${-d} 0 Q ${-d * 0.12} ${-d * 0.12} 0 ${-d} Z`;
  const petal = (a: number) => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    const L = G * 1.25;
    const w = G * 0.55;
    const px = (x: number, y: number) =>
      `${(x * c - y * s).toFixed(1)} ${(x * s + y * c).toFixed(1)}`;
    return `M ${px(0, 0)} Q ${px(L / 2, -w)} ${px(L, 0)} Q ${px(L / 2, w)} ${px(0, 0)}`;
  };
  return [
    diamond,
    petal(-Math.PI / 4),
    petal(Math.PI / 4),
    petal((3 * Math.PI) / 4),
    petal((-3 * Math.PI) / 4),
  ].join(' ');
})();

/** Quiet kolam for empty states. */
export function KolamMark({
  size = 56,
  color = COLORS.accent,
}: {
  size?: number;
  color?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="-60 -60 120 120"
      aria-hidden="true"
    >
      {DOTS.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={3.2} fill={color} opacity={0.8} />
      ))}
      <path
        d={KOLAM_PATH}
        fill="none"
        stroke={color}
        strokeWidth={2.6}
        strokeLinecap="round"
        opacity={0.6}
      />
    </svg>
  );
}
