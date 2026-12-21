/**
 * How far the page reaches under mobile Safari's floating toolbar. Safari draws its toolbar as glass over whatever the page paints
 * there, but only content that flows below the visible viewport reaches it: a position: fixed root stops at the toolbar's top edge
 * and Safari fills the rest with the body colour, a solid box. So on iOS Safari (not an installed app, not Android, not the desktop
 * frame) the scrolling panes and the sheet layer extend this far below the screen, and their bottom padding grows by the same amount,
 * so nothing visible moves. Measured in the iOS 27 Simulator: about 100px separates the viewport's bottom from the screen's; 140
 * leaves room for the larger toolbar and rotation. Overshoot is harmless: the extra is painted off screen.
 */
export const UNDER =
  typeof window !== 'undefined' &&
  typeof CSS !== 'undefined' &&
  typeof CSS.supports === 'function' &&
  CSS.supports('-webkit-touch-callout', 'none') &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(display-mode: browser) and (pointer: coarse)').matches
    ? 140
    : 0;

/** The --vy-under a layer declares (0 where it does not reach under the toolbar). */
export const readUnder = (el: Element | null | undefined): number =>
  el ? parseFloat(getComputedStyle(el).getPropertyValue('--vy-under')) || 0 : 0;
