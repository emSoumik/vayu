/** The opening of Routes: a model city until the first trip is on the map. */
import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

/** The opening stays at least this long once a destination is picked, so its answer is seen and not flashed. */
const FIND_MIN_MS = 1100;

/** How long the city takes to hand over to the map. */
const LEAVE_MS = 700;

/** 'ask' covers the map, 'leave' hands over to it, 'gone' stays gone. */
export function useOpening({
  asking,
  canShow,
  nothing,
}: {
  /** There is no trip to look for yet. */
  asking: boolean;
  /** There are routes to show. */
  canShow: boolean;
  /** The search ended with none. */
  nothing: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const [intro, setIntro] = useState<'ask' | 'leave' | 'gone'>('ask');
  const foundAt = useRef(0);
  useEffect(() => {
    if (!asking) foundAt.current = Date.now();
  }, [asking]);
  useEffect(() => {
    if (intro !== 'ask' || asking) return;
    if (nothing) {
      setIntro('gone');
      return;
    }
    if (!canShow) return;
    // At least a few frames, so the sheet has been measured and the map's frame no longer moves.
    const wait = Math.max(350, FIND_MIN_MS - (Date.now() - foundAt.current));
    const id = window.setTimeout(
      () => setIntro(reduceMotion ? 'gone' : 'leave'),
      wait,
    );
    return () => window.clearTimeout(id);
  }, [intro, asking, nothing, canShow, reduceMotion]);
  useEffect(() => {
    if (intro !== 'leave') return;
    const id = window.setTimeout(() => setIntro('gone'), LEAVE_MS);
    return () => window.clearTimeout(id);
  }, [intro]);
  return intro;
}
