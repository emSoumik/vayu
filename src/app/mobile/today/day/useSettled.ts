import { useEffect, useState } from 'react';

/** Follows `value`, but only once it has held still for `ms`. Zero follows at once. */
export function useSettled<T>(value: T, ms: number): T {
  const [held, setHeld] = useState(value);
  useEffect(() => {
    if (!ms) return;
    const id = window.setTimeout(() => setHeld(value), ms);
    return () => window.clearTimeout(id);
  }, [value, ms]);
  if (!ms && held !== value) setHeld(value);
  return ms ? held : value;
}
