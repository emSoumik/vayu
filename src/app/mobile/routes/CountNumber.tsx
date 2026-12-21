import { useEffect, type CSSProperties } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react';
import { DUR, EASE } from '../theme';

export function CountNumber({
  value,
  style,
}: {
  value: number;
  style?: CSSProperties;
}) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => String(Math.round(v)));
  useEffect(() => {
    if (reduce) {
      mv.set(value);
      return;
    }
    const c = animate(mv, value, { duration: DUR.roll, ease: EASE });
    return () => c.stop();
  }, [value, reduce, mv]);
  return (
    <motion.span style={{ fontVariantNumeric: 'tabular-nums', ...style }}>
      {text}
    </motion.span>
  );
}
