/** How the shared sky reacts to Today's scroll: it scrolls up with the page, 1:1, and a paper fade guards the status bar once the hero is gone.
 * todayScrollY is Today's scrollTop (a motion value: no React re-render per frame). */
import { useEffect, type UIEvent } from 'react';
import {
  animate,
  motionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { DUR, EASE } from '../theme';

export const todayScrollY = motionValue(0);
/** Height of Today's hero block (px): where the sky has fully scrolled away to the status bar. Set by Today's scroll handler. */
export const todayHeroH = motionValue(440);
/** How far the sky is lifted for the current tab (% of its height), live while it animates. The edge chrome samples it every frame. */
export const skyLift = motionValue(0);
/** 0..1: how much Today's scroll moves the sky. Eases with the tab change (see useSkyFollow); the edge chrome reads it too. */
export const skyGate = motionValue(1);

/** 0..1 smoothstep of x between a and b (clamped): zero slope at both ends, so a fade built on it has no visible start or stop. */
export function smooth(x: number, a: number, b: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Vertical offset (px) of the sky after Today scrolled `scroll` px: it rides up with the page. `gate` is 1 while Today is the active tab, 0 otherwise. */
export const skyOffset = (scroll: number, gate = 1): number =>
  -Math.max(0, scroll) * gate;

/** Opacity of the status-bar paper fade: 0 until the hero has left, then up to 1 over EDGE_SPAN px. */
export const EDGE_SPAN = 100;
export const edgeOpacity = (scroll: number, heroH: number, gate = 1): number =>
  gate * smooth(scroll, heroH, heroH + EDGE_SPAN);

let todayScroller: HTMLElement | null = null;
let cachedHeroEl: HTMLElement | null = null;
let cachedHeroH = 440;

/** Back to the top of Today (the home theme preview must show the hero, not wherever Today was left). If Today never scrolled there is nothing to undo. */
export function resetTodayScroll() {
  if (todayScroller?.isConnected) todayScroller.scrollTop = 0;
  todayScrollY.set(0);
}

/** Releases detached Today DOM references on unmount. */
export function releaseTodayScroll() {
  todayScroller = null;
  cachedHeroEl = null;
}

/** Today's onScroll: publish scrollTop (clamped: iOS rubber-banding must not push the sky down) without forcing a layout read per frame. */
export function trackTodayScroll(e: UIEvent<HTMLDivElement>) {
  const el = e.currentTarget;
  todayScroller = el;
  const scroll = Math.max(0, el.scrollTop);
  todayScrollY.set(scroll);
  if (!cachedHeroEl?.isConnected) {
    const hero = el.querySelector<HTMLElement>('[data-app-hero]');
    if (hero) {
      cachedHeroEl = hero;
      const h = hero.offsetHeight;
      if (h > 0 && h !== cachedHeroH) {
        cachedHeroH = h;
        todayHeroH.set(h);
      }
    }
  }
}

/** Motion values for the scroll-driven sky. `gate` is 1 while Today is the active tab and eases with the tab transition (DUR.tabIn), so switching to or from a scrolled Today never jumps. */
export function useSkyFollow(follow: boolean): {
  y: MotionValue<number>;
  edge: MotionValue<number>;
} {
  const reduce = useReducedMotion();
  useEffect(() => {
    const c = animate(skyGate, follow ? 1 : 0, {
      duration: reduce ? 0 : DUR.tabIn,
      ease: EASE,
    });
    return () => c.stop();
  }, [follow, reduce]);
  const y = useTransform([todayScrollY, skyGate], ([s, g]: number[]) =>
    skyOffset(s, g),
  );
  const edge = useTransform(
    [todayScrollY, todayHeroH, skyGate],
    ([s, h, g]: number[]) => edgeOpacity(s, h, g),
  );
  return { y, edge };
}
