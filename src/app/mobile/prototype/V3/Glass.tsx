/** PROTOTYPE (throwaway): V3 glass primitives. Only top-level panels carry backdrop-filter. */
import { forwardRef, type CSSProperties } from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';
import { BODY_FAMILY, GLASS, PRESS, PRESS_T, V3 } from './theme';

/** Focus ring + resets shared by every V3 control. Render once in the shell. */
export function GlassStyles() {
  return (
    <style>{`
      .v3-focus:focus-visible { outline: 2px solid ${V3.accent}; outline-offset: 2px; }
      /* Opened by a tap or click: focus coming back from the sheet is not a keyboard moment, so no ring. A key press brings it back. */
      button.v3-focus[data-pointer]:focus-visible { outline: none; }
      .v3-scroll { scrollbar-width: none; }
      /* The pull-to-refresh action: hidden the way screen readers still reach it. While it has the keyboard focus it shows as one white tile at the top right, over whatever is there (a long place name, say), so it always reads. */
      .v3-pull-action { position: absolute; top: var(--vw-top); right: 12px; z-index: 2; min-width: 44px; min-height: 44px; padding: 0 14px; border: 0; border-radius: 12px; background: #fff; color: #10162b; box-shadow: 0 8px 22px -10px rgba(20,50,110,0.38); font: inherit; font-size: 15px; font-weight: 600; cursor: pointer; touch-action: manipulation; }
      .v3-pull-action:not(:focus-visible) { width: 1px; height: 1px; min-width: 0; min-height: 0; padding: 0; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
      .v3-scroll::-webkit-scrollbar { display: none; }
      @keyframes v3WispA { from { transform: translateX(0) } to { transform: translateX(14%) } }
      @keyframes v3WispB { from { transform: translateX(0) } to { transform: translateX(-12%) } }
      @keyframes v3Diya { 0%,100% { transform: scale(1); opacity: 1 } 50% { transform: scale(1.04); opacity: 0.92 } }
      @keyframes v3Bloom {
        0%, 100% { transform: translate3d(-2.5%, 0, 0) scale(1.02); }
        35% { transform: translate3d(2.8%, 1.6%, 0) scale(1.06); }
        70% { transform: translate3d(-1.4%, 2.2%, 0) scale(1.04); }
      }
      @keyframes v3BloomOrb {
        0%, 100% { transform: translate3d(5%, -1%, 0) scale(1.06); opacity: 0.92; }
        45% { transform: translate3d(-5.5%, 2.4%, 0) scale(0.98); opacity: 0.72; }
        78% { transform: translate3d(1.5%, 1.2%, 0) scale(1.04); opacity: 0.88; }
      }
      @media (prefers-reduced-motion: no-preference) {
        .v3-wisp-a { animation: v3WispA 38s ease-in-out infinite alternate; }
        .v3-wisp-b { animation: v3WispB 46s ease-in-out infinite alternate; }
        .v3-diya { animation: v3Diya 5.5s ease-in-out infinite; }
        .v3-bloom { animation: v3Bloom 14s ease-in-out infinite; transform-origin: 50% 22%; will-change: transform; }
        .v3-bloom-orb { animation: v3BloomOrb 19s ease-in-out infinite; transform-origin: 62% 18%; will-change: transform, opacity; }
      }
    `}</style>
  );
}

export const Glass = forwardRef<HTMLDivElement, HTMLMotionProps<'div'> & { radius?: number }>(function Glass(
  { radius = 28, style, children, ...rest },
  ref,
) {
  return (
    <motion.div ref={ref} style={{ ...GLASS, borderRadius: radius, color: V3.ink, ...style }} {...rest}>
      {children}
    </motion.div>
  );
});

const controlBase: CSSProperties = {
  ...GLASS,
  fontFamily: BODY_FAMILY,
  color: V3.ink,
  cursor: 'pointer',
  touchAction: 'manipulation',
  WebkitTapHighlightColor: 'transparent',
};

/** Pressable top-level pill. */
export const GlassPill = forwardRef<HTMLButtonElement, HTMLMotionProps<'button'>>(function GlassPill(
  { style, children, className, ...rest },
  ref,
) {
  return (
    <motion.button
      ref={ref}
      type="button"
      whileTap={{ scale: PRESS }}
      transition={PRESS_T}
      className={'v3-focus ' + (className ?? '')}
      style={{ ...controlBase, display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44, padding: '0 16px', borderRadius: 999, ...style }}
      {...rest}
    >
      {children}
    </motion.button>
  );
});
