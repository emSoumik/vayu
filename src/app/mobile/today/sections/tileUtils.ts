import { useState, type CSSProperties, type RefObject } from 'react';
import { useInView, useReducedMotion } from 'motion/react';
import type { Lang } from '../../../i18n/useI18n';

let tileRevealed = false;
export const hasTileRevealed = () => tileRevealed;
export const markTileRevealed = () => {
  tileRevealed = true;
};

/** True once an element has scrolled into view (or immediately on repeat visits or under reduced motion). */
export function useDrawn(ref: RefObject<Element>): boolean {
  const reduce = useReducedMotion();
  const noIo = typeof IntersectionObserver === 'undefined';
  const [skip] = useState(tileRevealed || noIo);
  const seen = useInView(ref, { once: true, amount: 0.5 });
  return !!reduce || skip || seen;
}

export interface TilePress {
  label: string;
  pressed: boolean;
  onPress: (el: HTMLElement) => void;
}

/** Plain white raised surface on the ground with no border, blur, or shadow. */
export const FLAT_SURFACE: CSSProperties = {
  background: '#fff',
  border: 'none',
  backdropFilter: 'none',
  WebkitBackdropFilter: 'none',
  boxShadow: 'none',
};

export const textLine = (lang: Lang, size: number) =>
  size * (lang === 'en' ? 1.5 : 1.65);
export const displayLine = (lang: Lang, size: number) =>
  size * (lang === 'en' ? 1.2 : 1.4);
