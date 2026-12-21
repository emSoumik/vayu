/** Surface helpers the You tab, Trends and first-run steps share. FLAT: a raised surface with ONE depth cue. EDGE_*: nothing scrolls under the status bar or the island. */
import type { CSSProperties } from 'react';
import { COLORS } from '../theme';

/** Pure white on the paper is the only cue: no hairline border, no shadow, no blur. Spread after a Card's style to flatten it. */
export const FLAT: CSSProperties = {
  background: COLORS.white,
  border: 'none',
  backdropFilter: 'none',
  WebkitBackdropFilter: 'none',
  boxShadow: 'none',
};

/**
 * The status bar and the island belong to the system: tab content must never scroll beneath them. The scroller starts EDGE px above where the title rests
 * (var(--vw-top)) and fades in over the first FADE px (FADE <= EDGE, so the title itself is never inside the ramp); the inner wrapper hands the screen the
 * remaining EDGE px as its own --vw-top, so every title lands where it always did. Sheets are portaled to the shell's overlay root, so neither the offset nor the mask reaches them.
 * Use: <ScreenScroll style={EDGE_SCROLL}><div style={EDGE_INNER}>...</div></ScreenScroll>.
 */
const EDGE = 8;
const FADE = 8;
const EDGE_MASK = `linear-gradient(to bottom, transparent 0, #000 ${FADE}px)`;
export const EDGE_SCROLL: CSSProperties = {
  top: `calc(var(--vw-top) - ${EDGE}px)`,
  WebkitMaskImage: EDGE_MASK,
  maskImage: EDGE_MASK,
};
export const EDGE_INNER = {
  ['--vw-top' as string]: `${EDGE}px`,
} as CSSProperties;
