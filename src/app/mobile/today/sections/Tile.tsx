/** Variant B (Bento): the tile shell, skeleton block, load cross-fade and draw-on-view hook every tile shares. */
import {
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
} from 'motion/react';
import { useI18n } from '../../../i18n/useI18n';
import { Card } from '../../chrome/Ui';
import {
  DUR,
  EASE,
  INNER_FILL,
  PRESS,
  PRESS_T,
  RADIUS,
  SP,
  TYPE,
  COLORS,
  bodyStyle,
} from '../../theme';
import {
  FLAT_SURFACE,
  hasTileRevealed,
  markTileRevealed,
  type TilePress,
} from './tileUtils';

const STAGGER = 0.03;

type TileA11y = Pick<HTMLAttributes<HTMLDivElement>, 'role' | 'aria-label'>;

export function Tile({
  i,
  span,
  pad = SP.lg,
  children,
  style,
  press,
  flat,
  ...a11y
}: {
  i: number;
  span: 2 | 3 | 6;
  pad?: number;
  children: ReactNode;
  style?: CSSProperties;
  press?: TilePress;
  flat?: boolean;
} & TileA11y) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const noIo = typeof IntersectionObserver === 'undefined';
  const [skip] = useState(hasTileRevealed() || noIo);
  const seen = useInView(ref, { once: true, amount: 0.15 });
  const shown = !!reduce || skip || seen;
  const instant = !!reduce || skip;
  return (
    <Card
      radius={flat ? RADIUS.card : RADIUS.tile}
      initial={false}
      animate={{ opacity: shown ? 1 : 0 }}
      whileTap={press ? { scale: PRESS, transition: PRESS_T } : undefined}
      transition={{
        duration: instant ? 0 : DUR.section,
        ease: EASE,
        delay: instant ? 0 : i * STAGGER,
      }}
      onAnimationComplete={() => {
        if (shown) markTileRevealed();
      }}
      style={{
        gridColumn: `span ${span}`,
        padding: press ? 0 : pad,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        transition: 'background-color 240ms cubic-bezier(0.23,1,0.32,1)',
        ...(flat ? FLAT_SURFACE : null),
        ...style,
      }}
      {...(press ? {} : a11y)}
    >
      {/* The observed wrapper stays mounted whether or not the tile is pressable, so the in-view observer never loses its element. */}
      <div
        ref={ref}
        style={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {press ? (
          <button
            type="button"
            className="app-focus"
            aria-pressed={press.pressed}
            aria-label={press.label}
            onClick={(e) => press.onPress(e.currentTarget)}
            style={{
              flex: 1,
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
              padding: pad,
              margin: 0,
              border: 0,
              background: 'transparent',
              font: 'inherit',
              color: 'inherit',
              textAlign: 'left',
              cursor: 'pointer',
              borderRadius: RADIUS.tile,
              touchAction: 'manipulation',
              WebkitTapHighlightColor: 'transparent',
              appearance: 'none',
            }}
          >
            {children}
          </button>
        ) : (
          children
        )}
      </div>
    </Card>
  );
}

/** 13px caption label at the top of every tile. */
export function TileLabel({
  children,
  style,
}: {
  children: ReactNode;
  style?: CSSProperties;
}) {
  const { lang } = useI18n();
  return (
    <div
      style={{
        ...bodyStyle(lang, TYPE.caption),
        fontWeight: 500,
        color: COLORS.ink2,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** Skeleton block: a plain INNER_FILL shape, the same size as the content it stands in for. */
export const Skel = ({
  h,
  w = '100%',
  r = 8,
  style,
}: {
  h: number;
  w?: number | string;
  r?: number;
  style?: CSSProperties;
}) => (
  <div
    aria-hidden="true"
    style={{
      height: h,
      width: w,
      borderRadius: r,
      background: INNER_FILL,
      flexShrink: 0,
      ...style,
    }}
  />
);

/** Skeleton for `lines` lines of text: one short bar centred in each real line box (the last line is shorter). */
export function SkelText({
  lh,
  h,
  w = '100%',
  lines = 1,
  style,
}: {
  lh: number;
  h: number;
  w?: number | string;
  lines?: number;
  style?: CSSProperties;
}) {
  return (
    <div aria-hidden="true" style={style}>
      {Array.from({ length: lines }, (_, n) => (
        <div
          key={n}
          style={{ height: lh, display: 'flex', alignItems: 'center' }}
        >
          <Skel h={h} w={n === lines - 1 && lines > 1 ? '62%' : w} />
        </div>
      ))}
    </div>
  );
}

/** Skeleton to content (and content to content when `k` changes) as a cross-fade, so a tile never pops. Size the skeleton like the content. */
export function LoadFade({
  ready,
  k,
  skeleton,
  children,
}: {
  ready: boolean;
  k?: string;
  skeleton: ReactNode;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  return (
    <div
      style={{
        position: 'relative',
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
      }}
    >
      <AnimatePresence initial={false} mode="popLayout">
        <motion.div
          key={ready ? 'r-' + (k ?? '') : 's'}
          initial={{ opacity: 0 }}
          animate={{
            opacity: 1,
            transition: { duration: reduce ? 0 : DUR.swapIn, ease: EASE },
          }}
          exit={{
            opacity: 0,
            transition: { duration: reduce ? 0 : DUR.swapOut, ease: EASE },
          }}
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            minWidth: 0,
          }}
        >
          {ready ? children : skeleton}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
