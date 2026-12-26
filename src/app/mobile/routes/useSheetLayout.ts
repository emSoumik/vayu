/** Where the Routes sheet rests (peek, half, full) and what shows on the way: measured from its content, in px from the top of the sheet's area. */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useMotionValue, useTransform } from 'motion/react';
import { DOCK_INSET } from '../theme';

const GRAB = 22;
export const HEADER_H = 56;

export function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [h, setH] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Read now, not only when the observer first reports (a frame or more later): the sheet must not miss the first paint.
    setH(el.offsetHeight);
    const ro = new ResizeObserver(([e]) =>
      setH(Math.round(e.borderBoxSize?.[0]?.blockSize ?? e.contentRect.height)),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, h] as const;
}

export /** Hidden below the current detent: out of the tab order and the accessibility tree. */
function useInert(on: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.inert = on;
  }, [on]);
  return ref;
}

/** `H`: height of the screen. `topH`: height of the status bar's room. */
export function useSheetLayout(H: number, topH: number) {
  const halfEnd = useRef<HTMLDivElement>(null);
  const [halfOffset, setHalfOffset] = useState(320);
  const [contentH, setContentH] = useState(0);
  const [content, setContent] = useState<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const el = content;
    if (!el) return;
    const read = () => {
      setHalfOffset(Math.round(halfEnd.current?.offsetTop ?? 320));
      setContentH(el.offsetHeight);
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [content]);
  const top = topH || 66;
  const height = Math.max(0, H - top);
  const dockClearance = Math.min(
    DOCK_INSET,
    Math.max(84, Math.round(H * 0.14)),
  );
  const peekVis = Math.min(
    Math.round(height * 0.44),
    GRAB + HEADER_H + dockClearance,
  );
  const halfVis = Math.min(
    height,
    GRAB + HEADER_H + halfOffset + dockClearance,
  );
  // Full lifts only as far as there is content: never a tall empty sheet.
  const fullVis = Math.min(
    height,
    Math.max(halfVis, GRAB + HEADER_H + contentH),
  );
  const ys = useMemo(
    () => ({
      full: Math.max(0, height - fullVis),
      half: Math.max(0, height - halfVis),
      peek: Math.max(0, height - peekVis),
    }),
    [height, fullVis, halfVis, peekVis],
  );
  const y = useMotionValue(9999);
  // Peek shows "70 min · Moderate air · 5.8 km"; lifted, the line becomes the big time and the arrival.
  // One text out, then the other in (no frame where both are half visible on top of each other).
  const peekOpacity = useTransform(y, [ys.peek - 40, ys.peek - 12], [0, 1]);
  const heroOpacity = useTransform(y, [ys.peek - 72, ys.peek - 44], [1, 0]);
  // The attribution and recenter strip shows whenever there is map to show it on.
  const aboveOpacity = useTransform(y, [0, 96], [0, 1]);
  // What a detent hides stays hidden around the floating dock, and arrives as the sheet lifts.
  const halfOpacity = useTransform(y, [ys.peek - 24, ys.peek - 96], [0, 1]);
  // Fully visible by the time the sheet reaches full, however short the lift is.
  const fullSpan = Math.max(16, Math.min(64, ys.half - ys.full));
  const fullOpacity = useTransform(y, [ys.half, ys.half - fullSpan], [0, 1]);
  return {
    top,
    height,
    peekVis,
    halfVis,
    ys,
    y,
    /** Goes on the sheet's content, and on the element where its half ends. */
    setContent,
    halfEnd,
    opacity: {
      peek: peekOpacity,
      hero: heroOpacity,
      above: aboveOpacity,
      half: halfOpacity,
      full: fullOpacity,
    },
  };
}
