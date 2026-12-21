/** A box whose height follows its content with a short ease-out, so a sentence that goes from one line to two moves what is below it smoothly instead of jumping. */
import {
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  type AnimationPlaybackControls,
} from 'motion/react';
import { DUR, EASE } from '../theme';

export function FitHeight({
  children,
  style,
}: {
  children: ReactNode;
  style?: CSSProperties;
}) {
  const reduce = useReducedMotion();
  const inner = useRef<HTMLDivElement>(null);
  const height = useMotionValue<number | string>('auto');
  const play = useRef<AnimationPlaybackControls | null>(null);
  const measured = useRef(false);

  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    const fit = (h: number) => {
      if (!el.offsetWidth) return; // not laid out (tests, hidden): stay auto. An empty box that is laid out is a real 0: it closes.
      const now = height.get();
      if (typeof now === 'number' && Math.abs(now - h) < 0.5) return;
      play.current?.stop();
      if (!measured.current || reduce) {
        height.set(h);
        measured.current = true;
        return;
      }
      play.current = animate(height, h, { duration: DUR.swapIn, ease: EASE });
    };
    fit(el.offsetHeight);
    const ro = new ResizeObserver(([e]) =>
      fit(
        Math.round(
          (e.borderBoxSize?.[0]?.blockSize ?? e.contentRect.height) * 100,
        ) / 100,
      ),
    );
    ro.observe(el);
    return () => {
      ro.disconnect();
      play.current?.stop();
    };
  }, [height, reduce]);

  return (
    <motion.div style={{ position: 'relative', height, ...style }}>
      <div ref={inner} style={{ position: 'relative', display: 'flow-root' }}>
        {children}
      </div>
    </motion.div>
  );
}
