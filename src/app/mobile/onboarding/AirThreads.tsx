/**
 * The first run's one picture: a loose ribbon of air, drawn as fine threads across the real sky.
 * It carries the wait. Idle, the threads drift open; while the visitor is being located they gather into one quick stream; once the place is
 * known they open again. Every state is the same threads at another value, so nothing cuts or crossfades.
 */
import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';

export type AirMood = 'idle' | 'gather' | 'open';

const MOOD: Record<AirMood, { spread: number; speed: number }> = {
  idle: { spread: 1, speed: 1 },
  gather: { spread: 0.3, speed: 3.4 },
  open: { spread: 1.3, speed: 1.5 },
};
const THREADS = 72;
const STEP = 9;
/** Seconds for the ribbon to cross the screen on arrival. */
const ARRIVE = 2.6;
const MOTES = 9;
const SIDES =
  'linear-gradient(90deg, transparent, rgba(0,0,0,0.5) 14%, #000 32%, #000 78%, rgba(0,0,0,0.5) 91%, transparent)';

const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeInOut = (t: number) => t * t * (3 - 2 * t);
/** Opaque up to the leading edge at `head` (0..1 across), easing to clear over the 35% before it. */
const arriving = (head: number) =>
  `linear-gradient(90deg, ${[0, 0.25, 0.5, 0.75, 1]
    .map(
      (k) =>
        `rgba(0,0,0,${easeInOut(1 - k)}) ${((head - 0.35 * (1 - k)) * 100).toFixed(2)}%`,
    )
    .join(', ')})`;

/** `shade`: the colour of the ribbon's folds. White lifts them on a night sky; by day a deeper tone of the sky gives the white threads something to sit on. */
export function AirThreads({ mood, shade }: { mood: AirMood; shade: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const moodRef = useRef(mood);
  moodRef.current = mood;
  const shadeRef = useRef(shade);
  shadeRef.current = shade;
  const reduce = !!useReducedMotion();

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    let w = 0;
    let h = 0;
    let raf = 0;
    let last = 0;
    let age = 0;
    let masked = '';
    let t = 0;
    let spread: number = MOOD.idle.spread * 0.6;
    let speed: number = MOOD.idle.speed * 2;

    /** Height of thread k (-1..1) at u (0..1 across the screen). The ribbon rises left to right and turns over as it goes. */
    const yAt = (u: number, k: number) => {
      const spine =
        h * (0.78 - 0.42 * easeInOut(Math.min(1, Math.max(0, u)))) +
        h * 0.07 * Math.sin(u * 4.1 - t * 0.32);
      const width = h * 0.18 * spread * (0.45 + 0.55 * Math.sin(Math.PI * u));
      const turn = u * 3.6 - t * 0.24 + 0.5;
      return (
        spine +
        width *
          (k * Math.cos(turn) + 0.42 * Math.sin(turn * 0.8 + k * 1.9 + t * 0.2))
      );
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const head = easeOut(Math.min(1, age / ARRIVE)) * 1.35;
      // The ribbon arrives behind a soft edge. A mask, not faint strokes: those quantise into vertical bands.
      const mask = head < 1.35 ? `${arriving(head)}, ${SIDES}` : SIDES;
      if (mask !== masked) {
        masked = mask;
        el.style.maskImage = mask;
        el.style.webkitMaskImage = mask;
      }
      ctx.strokeStyle = '#FFFFFF';
      ctx.fillStyle = shadeRef.current;
      const path = (k: number, back = false) => {
        const n = Math.ceil(w / STEP);
        for (let i = 0; i <= n; i++) {
          const u = (back ? n - i : i) / n;
          if (i === 0 && !back) ctx.moveTo(u * w, yAt(u, k));
          else ctx.lineTo(u * w, yAt(u, k));
        }
      };
      // Sheets between the threads: where the ribbon folds they overlap and it brightens, the way silk does.
      ctx.globalAlpha = shadeRef.current === '#FFFFFF' ? 0.04 : 0.055;
      for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        path(-1 + i * 0.12);
        path(1 - i * 0.12, true);
        ctx.fill();
      }
      for (let i = 0; i < THREADS; i++) {
        // Bunched toward both edges, like the hem of a cloth, so it never reads as an even mesh.
        const k = Math.sin((i / (THREADS - 1) - 0.5) * Math.PI);
        ctx.globalAlpha =
          0.14 + 0.3 * Math.abs(k) ** 5 + 0.2 * (0.5 + 0.5 * Math.sin(i * 2.4));
        ctx.lineWidth = i % 9 === 0 ? 1.1 : 0.55;
        ctx.beginPath();
        path(k);
        ctx.stroke();
      }
      ctx.fillStyle = '#FFFFFF';
      // A few motes ride the threads: they are what makes the drift readable as wind.
      for (let i = 0; i < MOTES; i++) {
        const u = (i * 0.618 + t * (0.02 + 0.006 * (i % 4))) % 1;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(
          u * w,
          yAt(u, ((i * 0.382) % 1) * 1.8 - 0.9),
          i % 3 === 0 ? 1.5 : 1,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      age += dt;
      const to = MOOD[moodRef.current];
      const ease = 1 - Math.exp(-dt * 2.6);
      spread += (to.spread - spread) * ease;
      speed += (to.speed - speed) * ease;
      t += dt * speed;
      draw();
      raf = requestAnimationFrame(tick);
    };

    const size = () => {
      const box = el.getBoundingClientRect();
      // Layout size, not the painted one: the desktop phone frame is scaled.
      w = el.offsetWidth;
      h = el.offsetHeight;
      const dpr = Math.min(
        2,
        (window.devicePixelRatio || 1) * (w ? box.width / w : 1),
      );
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduce) draw();
    };
    if (reduce) {
      age = ARRIVE;
      spread = 1;
      t = 2;
    }
    const ro = new ResizeObserver(size);
    ro.observe(el);
    size();
    if (!reduce) raf = requestAnimationFrame(tick);
    return () => {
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
        left: 0,
        top: 0,
        width: '100%',
        height: '66%',
        pointerEvents: 'none',
        maskComposite: 'intersect',
        WebkitMaskComposite: 'source-in',
      }}
    />
  );
}
