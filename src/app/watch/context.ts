import { createContext, useContext } from 'react';
import type { Theme, ThemeName } from './tokens';

export type DeviceShape = 'square' | 'round';

export interface WatchCtx {
  theme: ThemeName;
  t: Theme;
  device: DeviceShape;
  round: boolean;
  w: number;
  h: number;
  /** Content width inside the safe zone. */
  inner: number;
  reduced: boolean;
}

export const WatchContext = createContext<WatchCtx | null>(null);

export function useWatch(): WatchCtx {
  const c = useContext(WatchContext);
  if (!c) throw new Error('useWatch must be used inside WatchContext');
  return c;
}
