/** Press feedback (the 0.96 scale) that lets go the moment the sheet takes over the gesture, so a drag that starts on a row or a field never leaves it shrunk under the finger. Spread the result on a motion element. */
import { useMemo, useState } from 'react';
import { PRESS, PRESS_T } from '../theme';

export function usePress() {
  const [on, setOn] = useState(false);
  return useMemo(() => {
    const off = () => setOn(false);
    return {
      animate: { scale: on ? PRESS : 1 },
      transition: PRESS_T,
      onPointerDown: () => setOn(true),
      onPointerUp: off,
      onPointerCancel: off,
      onPointerLeave: off,
      onLostPointerCapture: off,
    };
  }, [on]);
}
