import { useState, type RefObject } from 'react';
import { useInView, useReducedMotion } from 'motion/react';

/** True once an element has scrolled into view (or at once under reduced motion). */
export function useDrawn(ref: RefObject<Element>): boolean {
  const reduce = useReducedMotion();
  const [noObserver] = useState(typeof IntersectionObserver === 'undefined');
  const seen = useInView(ref, { once: true, amount: 0.5 });
  return !!reduce || noObserver || seen;
}
