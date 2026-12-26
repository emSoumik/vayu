/** One small face per AQI band (0 good ... 5 hazardous). Decorative: the band word beside it carries the meaning. */
import { useId } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AQI_STRIP, BAND_PILL, EASE } from '../theme';

/** A blink once every 5s, only for people who allow motion. */
const BLINK_CSS =
  '@media (prefers-reduced-motion: no-preference){.face-blink{transform-box:fill-box;transform-origin:center;animation:face-blink 5s infinite}}@keyframes face-blink{0%,96%,100%{transform:scaleY(1)}98%{transform:scaleY(.1)}}';

/** The left eye as a stroke (x1, y1, x2, y2; the right one mirrors it), then the mouth's half width, height and bend, on a 24 grid. Every mood has the same parts, so one can morph into the next. */
const MOODS: readonly {
  eye: readonly [number, number, number, number];
  mouth: readonly [number, number, number];
}[] = [
  { eye: [8.4, 8.6, 8.4, 10.8], mouth: [4.5, 13.9, 6.4] },
  { eye: [8.4, 8.9, 8.4, 10.9], mouth: [3.7, 15.3, 2.6] },
  { eye: [8.4, 9.2, 8.4, 10.9], mouth: [3.3, 16.3, 0] },
  { eye: [8.4, 9.3, 8.4, 10.7], mouth: [3.7, 17.5, -3.6] },
  { eye: [7.5, 10.8, 9.3, 9.5], mouth: [3.9, 17.8, -4.8] },
  { eye: [6.7, 10.9, 9.8, 9.7], mouth: [2.5, 17.5, -3.8] },
];

const n = (v: number) => Number(v.toFixed(2));

function paths(band: number): { left: string; right: string; mouth: string } {
  const {
    eye: [x1, y1, x2, y2],
    mouth: [w, y, bend],
  } = MOODS[band];
  const cy = n(y + bend * 0.74);
  return {
    left: `M${x1} ${y1} L${x2} ${y2}`,
    right: `M${n(24 - x1)} ${y1} L${n(24 - x2)} ${y2}`,
    mouth: `M${n(12 - w)} ${y} C${n(12 - w * 0.62)} ${cy} ${n(12 + w * 0.62)} ${cy} ${n(12 + w)} ${y}`,
  };
}

export function BandFace({
  band,
  size = 20,
  tone = 'filled',
  alive = false,
}: {
  band: number;
  size?: number;
  tone?: 'filled' | 'bare';
  alive?: boolean;
}) {
  const reduce = useReducedMotion();
  const fillId = `face${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const i = Math.max(0, Math.min(5, Math.round(band)));
  const filled = tone === 'filled';
  const ink = filled ? (i >= 4 ? '#FFFFFF' : BAND_PILL[i].ink) : 'currentColor';
  const d = paths(i);
  const move = { duration: reduce ? 0 : 0.6, ease: EASE };
  const fade = reduce ? undefined : 'stop-color 500ms ease';
  // Closed eyes don't blink.
  const eye = alive && i < 5 ? 'face-blink' : undefined;
  return (
    <svg
      data-band={i}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
      style={{ display: 'block', flexShrink: 0 }}
    >
      {eye && <style>{BLINK_CSS}</style>}
      {filled ? (
        <>
          <radialGradient id={fillId} cx="0.5" cy="0.12" r="0.82">
            <stop
              offset="0"
              style={{ stopColor: BAND_PILL[i].light, transition: fade }}
            />
            <stop
              offset="1"
              style={{ stopColor: AQI_STRIP[i], transition: fade }}
            />
          </radialGradient>
          <circle cx="12" cy="12" r="12" fill={`url(#${fillId})`} />
        </>
      ) : (
        <circle
          cx="12"
          cy="12"
          r="10.8"
          stroke="currentColor"
          strokeWidth={1.6}
        />
      )}
      <g stroke={ink} strokeLinecap="round">
        <motion.path
          className={eye}
          strokeWidth={2.4}
          initial={false}
          animate={{ d: d.left }}
          transition={move}
        />
        <motion.path
          className={eye}
          strokeWidth={2.4}
          initial={false}
          animate={{ d: d.right }}
          transition={move}
        />
        <motion.path
          strokeWidth={1.95}
          initial={false}
          animate={{ d: d.mouth }}
          transition={move}
        />
      </g>
    </svg>
  );
}
