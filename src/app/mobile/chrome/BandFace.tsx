/** One small face per AQI band (0 good ... 5 hazardous). Decorative: the band word beside it carries the meaning. */
import { AQI_STRIP } from '../theme';

const SW = 1.6;

/** A blink once every 5s, only for people who allow motion. */
const BLINK_CSS =
  '@media (prefers-reduced-motion: no-preference){.face-blink{transform-box:fill-box;transform-origin:center;animation:face-blink 5s infinite}}@keyframes face-blink{0%,96%,100%{transform:scaleY(1)}98%{transform:scaleY(.1)}}';

/** Mouth and extras per band, on a 24 grid. Eyes are shared so the six read as one family. */
const FACES: Record<
  number,
  { eyes: 'dots' | 'x'; brows?: string; draw: string }
> = {
  0: { eyes: 'dots', draw: 'M7.5 14c1 2.8 2.7 3.8 4.5 3.8s3.5-1 4.5-3.8' },
  1: { eyes: 'dots', draw: 'M8.5 15.6c2.2 1.1 4.8 1.1 7 0' },
  2: {
    eyes: 'dots',
    brows: 'M6.4 8l3.4-1.5M17.6 8l-3.4-1.5',
    draw: 'M8.5 16.2h7',
  },
  3: { eyes: 'dots', draw: 'M8 17.2c1.2-2 2.8-2.7 4-2.7s2.8.7 4 2.7' },
  4: {
    eyes: 'dots',
    draw: 'M6.8 13.4h10.4v3.2a2.4 2.4 0 0 1-2.4 2.4H9.2a2.4 2.4 0 0 1-2.4-2.4ZM6.8 14.2l-2.6-.6M17.2 14.2l2.6-.6M9.6 15.6h4.8',
  },
  5: { eyes: 'x', draw: 'M7.5 16.6c1.5-1.8 3-1.8 4.5 0s3 1.8 4.5 0' },
};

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
  const i = Math.max(0, Math.min(5, Math.round(band)));
  const f = FACES[i];
  const filled = tone === 'filled';
  const ink = filled ? (i >= 4 ? '#FFFFFF' : '#10162B') : 'currentColor';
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
      {alive && f.eyes === 'dots' && <style>{BLINK_CSS}</style>}
      {filled ? (
        <circle cx="12" cy="12" r="12" fill={AQI_STRIP[i]} />
      ) : (
        <circle
          cx="12"
          cy="12"
          r="10.8"
          stroke="currentColor"
          strokeWidth={SW}
        />
      )}
      <g
        stroke={ink}
        strokeWidth={SW}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {f.eyes === 'dots' ? (
          <>
            <circle
              className={alive ? 'face-blink' : undefined}
              cx="8.6"
              cy="10.6"
              r="1.1"
              fill={ink}
              stroke="none"
            />
            <circle
              className={alive ? 'face-blink' : undefined}
              cx="15.4"
              cy="10.6"
              r="1.1"
              fill={ink}
              stroke="none"
            />
          </>
        ) : (
          <path d="M7.4 9.4l2.4 2.4M9.8 9.4l-2.4 2.4M14.2 9.4l2.4 2.4M16.6 9.4l-2.4 2.4" />
        )}
        {f.brows && <path d={f.brows} />}
        <path d={f.draw} />
      </g>
    </svg>
  );
}
