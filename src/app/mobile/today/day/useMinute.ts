import { useEffect, useState } from 'react';

const minute = () => Math.floor(Date.now() / 60_000);

/** The current minute (epoch minutes). Ticks while `active` and visible, and catches up at once on return, so "in 1 h 30 min" stays true. */
export function useMinute(active: boolean): number {
  const [at, setAt] = useState(minute);
  useEffect(() => {
    if (!active) return;
    const tick = () => {
      if (!document.hidden) setAt(minute());
    };
    tick();
    const id = window.setInterval(tick, 10_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [active]);
  return at;
}
