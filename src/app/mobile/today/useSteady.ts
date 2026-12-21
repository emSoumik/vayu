import { useEffect, useRef, useState } from 'react';

/** Shows `on` only once it has lasted `delay` ms, then holds it for at least `hold` ms so fast refreshes never flash. */
export function useSteady(on: boolean, delay = 200, hold = 700): boolean {
  const [shown, setShown] = useState(false);
  const since = useRef(0);
  useEffect(() => {
    if (on) {
      if (shown) return;
      const id = window.setTimeout(() => {
        since.current = performance.now();
        setShown(true);
      }, delay);
      return () => window.clearTimeout(id);
    }
    if (!shown) return;
    const id = window.setTimeout(
      () => setShown(false),
      Math.max(0, hold - (performance.now() - since.current)),
    );
    return () => window.clearTimeout(id);
  }, [on, shown, delay, hold]);
  return shown;
}
