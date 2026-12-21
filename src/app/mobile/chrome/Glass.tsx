/** Glass primitives. Only top-level panels carry backdrop-filter. */
import { forwardRef, memo, type CSSProperties } from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';
import { BODY_FAMILY, GLASS, PRESS, PRESS_T, COLORS } from '../theme';

/** Focus ring + resets shared across controls. Render once in the shell. */
export const GlassStyles = memo(function GlassStyles() {
  return (
    <style>{`
      .app-focus:focus-visible { outline: 2px solid ${COLORS.ink}; outline-offset: 2px; box-shadow: 0 0 0 4px rgba(255,255,255,0.75); }
      .app-focus-inset:focus-visible { outline: 2px solid ${COLORS.ink}; outline-offset: -2px; }
      /* Opened by a tap or click: focus coming back from the sheet is not a keyboard moment, so no ring. A key press brings it back. */
      button.app-focus[data-pointer]:focus-visible { outline: none; box-shadow: none; }
      .app-scroll { scrollbar-width: none; }
      /* The pull-to-refresh action: hidden the way screen readers still reach it. While it has the keyboard focus it shows as one white tile at the top right, over whatever is there (a long place name, say), so it always reads. */
      .app-pull-action { position: absolute; top: var(--vw-top); right: 12px; z-index: 2; min-width: 44px; min-height: 44px; padding: 0 14px; border: 0; border-radius: 12px; background: #fff; color: #10162b; box-shadow: 0 8px 22px -10px rgba(20,50,110,0.38); font: inherit; font-size: 15px; font-weight: 600; cursor: pointer; touch-action: manipulation; }
      .app-pull-action:not(:focus-visible) { width: 1px; height: 1px; min-width: 0; min-height: 0; padding: 0; margin: -1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
      .app-scroll::-webkit-scrollbar { display: none; }
      /* Bloom's glow belongs behind Today's number. On a lifted tab it would sit under the status bar and be cut by the edge strip, so it settles into the field (as Horizon's glow does). */
      [data-bloom-glow] { transition: opacity 400ms cubic-bezier(0.23,1,0.32,1); }
      [data-sky-lifted] [data-bloom-glow] { opacity: 0; }
      .app-seg-btn { position: relative; }
      .app-seg-btn::before { content: ''; position: absolute; inset: -3px 0; }
      @keyframes skyWispA { from { transform: translateX(0) } to { transform: translateX(14%) } }
      @keyframes skyWispB { from { transform: translateX(0) } to { transform: translateX(-12%) } }
      @keyframes skyDiya { 0%,100% { transform: scale(1); opacity: 1 } 50% { transform: scale(1.04); opacity: 0.92 } }
      @keyframes skyBloom {
        0%, 100% { transform: translate3d(-2.5%, 0, 0) scale(1.02); }
        35% { transform: translate3d(2.8%, 1.6%, 0) scale(1.06); }
        70% { transform: translate3d(-1.4%, 2.2%, 0) scale(1.04); }
      }
      @media (prefers-reduced-motion: no-preference) {
        .sky-wisp-a { animation: skyWispA 38s ease-in-out infinite alternate; }
        .sky-wisp-b { animation: skyWispB 46s ease-in-out infinite alternate; }
        .sky-diya { animation: skyDiya 5.5s ease-in-out infinite; }
        .sky-bloom { animation: skyBloom 14s ease-in-out infinite; transform-origin: 50% 42%; }
      }
    `}</style>
  );
});

export const Glass = forwardRef<
  HTMLDivElement,
  HTMLMotionProps<'div'> & { radius?: number | string }
>(function Glass({ radius = 28, className, style, children, ...rest }, ref) {
  return (
    <motion.div
      ref={ref}
      className={
        className ? `app-glass-surface ${className}` : 'app-glass-surface'
      }
      style={{ ...GLASS, borderRadius: radius, color: COLORS.ink, ...style }}
      {...rest}
    >
      {children}
    </motion.div>
  );
});

const controlBase: CSSProperties = {
  ...GLASS,
  fontFamily: BODY_FAMILY,
  color: COLORS.ink,
  cursor: 'pointer',
  touchAction: 'manipulation',
  WebkitTapHighlightColor: 'transparent',
};

/** Pressable top-level pill. */
export const GlassPill = forwardRef<
  HTMLButtonElement,
  HTMLMotionProps<'button'>
>(function GlassPill({ style, children, className, ...rest }, ref) {
  return (
    <motion.button
      ref={ref}
      type="button"
      whileTap={{ scale: PRESS }}
      transition={PRESS_T}
      className={'app-focus app-glass-surface ' + (className ?? '')}
      style={{
        ...controlBase,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        minHeight: 44,
        padding: '0 16px',
        borderRadius: 999,
        ...style,
      }}
      {...rest}
    >
      {children}
    </motion.button>
  );
});
