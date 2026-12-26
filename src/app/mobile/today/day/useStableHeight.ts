import { useLayoutEffect, useRef, useState } from 'react';

/** Keeps at least `floor` and grows to the tallest content shown for this `scope`, so nothing below jumps when the words get shorter. */
export function useStableHeight(scope: string, floor: number) {
  const inner = useRef<HTMLDivElement>(null);
  const [max, setMax] = useState({ scope, h: floor });

  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    const measure = () =>
      setMax((prev) => {
        const h = Math.max(floor, Math.ceil(el.offsetHeight));
        return prev.scope !== scope || h > prev.h ? { scope, h } : prev;
      });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [scope, floor]);

  return {
    inner,
    minHeight: max.scope === scope ? Math.max(floor, max.h) : floor,
  };
}
