/** You-tab primitives. iOS inset-grouped lists in the Sky language: Group (label, flat white panel, footer), Cell (52px row, press = full-bleed highlight + content scale), switch, check, chevron, pill action. */
import {
  memo,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
} from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Check as CheckIcon, ChevronRight, Plus } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import { Card } from '../chrome/Ui';
import { FLAT } from './surface';
import {
  DUR,
  EASE,
  INNER_FILL,
  PRESS,
  PRESS_T,
  SP,
  SPRING,
  TYPE,
  COLORS,
  bodyStyle,
} from '../theme';

export const DANGER = '#C2362F';
/** Accent for small text (the plain accent is 4.4:1 on the ground; this clears 4.5 everywhere). */
export const ACCENT_TEXT = '#1F55B8';
const PLAIN_FILL = 'rgba(16,22,43,0.05)';
const DANGER_FILL = 'rgba(194,54,47,0.09)';
/** Row label size (iOS list text). */
export const ROW = TYPE.bodyL;

/** Scoped rules the inline styles cannot express: inset hairlines between rows, retina hairline weight, rounded inset focus ring (so it is never clipped by the card corners), desktop hover. Render once per screen. */
export const YouStyles = memo(function YouStyles() {
  return (
    <style>{`
      .you-card, .you-list { position: relative; }
      .you-card { overflow: hidden; }
      .you-card > *, .you-list > * { position: relative; }
      .you-card > * + *::before, .you-list > * + *::before { content: ''; position: absolute; z-index: 1; top: 0; left: ${SP.lg}px; right: 0; height: 1px; background: ${COLORS.hairline}; pointer-events: none; }
      @media (min-resolution: 2dppx) { .you-card > * + *::before, .you-list > * + *::before { height: 0.5px; background: rgba(16,22,43,0.14); } }
      .you-cell.app-focus:focus-visible { outline: none; }
      .you-cell.app-focus:focus-visible::after { content: ''; position: absolute; z-index: 2; inset: 4px 8px; border-radius: 14px; outline: 2px solid ${COLORS.ink}; box-shadow: 0 0 0 4px rgba(255,255,255,0.75); pointer-events: none; }
      .you-name::placeholder, .you-find::placeholder { color: ${COLORS.ink3}; opacity: 1; }
      .you-name { transition: box-shadow 200ms cubic-bezier(0.23,1,0.32,1); }
      .you-name:focus { outline: none; box-shadow: 0 2px 0 0 ${COLORS.ink}; }
      .you-profile:focus-within .you-profile-caption { color: ${ACCENT_TEXT}; }
      .you-find-wrap:focus-within { outline: 2px solid ${COLORS.ink}; outline-offset: 2px; box-shadow: 0 0 0 4px rgba(255,255,255,0.75); }
      .you-find:focus { outline: none; }
      .you-find::-webkit-search-cancel-button, .you-find::-webkit-search-decoration { -webkit-appearance: none; appearance: none; }
      @media (hover: hover) and (pointer: fine) { .you-cell[data-press]:hover { background: rgba(16,22,43,0.025); } }
    `}</style>
  );
});

let groupsRevealed = false;

/** One iOS-style group: small label (13/600 ink2) with an optional trailing control, a flat white panel of hairline rows, and a 13px footer. */
export function Group({
  i = 0,
  label,
  trailing,
  above,
  footer,
  layoutCard,
  children,
}: {
  i?: number;
  label?: ReactNode;
  trailing?: ReactNode;
  above?: ReactNode;
  footer?: ReactNode;
  layoutCard?: boolean;
  children: ReactNode;
}) {
  const { lang } = useI18n();
  const reduce = useReducedMotion();
  const id = useId();
  const skip = useRef(groupsRevealed).current;
  useEffect(() => {
    groupsRevealed = true;
  }, []);
  return (
    <motion.section
      layout="position"
      aria-labelledby={label ? id : undefined}
      initial={reduce || skip ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        default: {
          duration: skip ? 0 : DUR.section,
          ease: EASE,
          delay: skip ? 0 : i * DUR.stagger,
        },
        layout: SPRING,
      }}
      style={{ flexShrink: 0 }}
    >
      {(label || trailing) && (
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: SP.md,
            minHeight: 24,
            padding: `0 ${SP.lg}px`,
            marginBottom: SP.xs,
          }}
        >
          {label ? (
            <h2
              id={id}
              style={{
                margin: 0,
                ...bodyStyle(lang, TYPE.caption),
                fontWeight: 600,
                color: COLORS.ink2,
              }}
            >
              {label}
            </h2>
          ) : (
            <span />
          )}
          {trailing}
        </div>
      )}
      {above && <div style={{ marginBottom: SP.sm }}>{above}</div>}
      <Card
        className="you-card"
        layout={layoutCard}
        transition={{ layout: SPRING }}
        style={{ padding: 0, ...FLAT }}
      >
        {children}
      </Card>
      {footer && (
        <motion.p
          layout="position"
          transition={{ layout: SPRING }}
          style={{
            margin: 0,
            padding: `${SP.sm}px ${SP.lg}px 0`,
            ...bodyStyle(lang, TYPE.caption),
            lineHeight: lang === 'en' ? 1.4 : 1.6,
            color: COLORS.ink2,
            textWrap: 'pretty',
          }}
        >
          {footer}
        </motion.p>
      )}
    </motion.section>
  );
}

const GLOW = { rest: { opacity: 0 }, press: { opacity: 1 } };
const SCALE = { rest: { scale: 1 }, press: { scale: PRESS } };

export interface CellProps {
  children: ReactNode;
  /** Makes the row a pressable button. */
  onClick?: () => void;
  /** Makes the row a link (wins over onClick). */
  href?: string;
  role?: string;
  checked?: boolean;
  label?: string;
  /** The row opens a dialog. */
  popup?: boolean;
  tabIndex?: number;
  onKeyDown?: (e: KeyboardEvent<HTMLElement>) => void;
  innerRef?: (el: HTMLElement | null) => void;
  direction?: 'row' | 'column';
  gap?: number;
  align?: CSSProperties['alignItems'];
  justify?: CSSProperties['justifyContent'];
  minHeight?: number;
  padding?: string;
}

/** A list row, min 52px. Static (div) unless onClick/href is given. Pressable rows highlight edge to edge (like an iOS cell) while their content scales to PRESS. */
export function Cell({
  children,
  onClick,
  href,
  role,
  checked,
  label,
  popup,
  tabIndex,
  onKeyDown,
  innerRef,
  direction = 'row',
  gap = SP.md,
  align,
  justify,
  minHeight = 52,
  padding = `${SP.sm}px ${SP.lg}px`,
}: CellProps) {
  const { lang } = useI18n();
  const root: CSSProperties = {
    ...bodyStyle(lang, ROW),
    lineHeight: lang === 'en' ? 1.3 : 1.55,
    position: 'relative',
    display: 'block',
    width: '100%',
    margin: 0,
    padding: 0,
    border: 'none',
    background: 'transparent',
    textAlign: 'left',
    textDecoration: 'none',
    boxSizing: 'border-box',
  };
  const body: CSSProperties = {
    position: 'relative',
    display: 'flex',
    flexDirection: direction,
    alignItems: align ?? (direction === 'row' ? 'center' : 'stretch'),
    justifyContent: justify,
    gap,
    minHeight,
    padding,
    boxSizing: 'border-box',
  };
  if (!onClick && !href) {
    return (
      <div className="you-cell" style={root}>
        <div style={body}>{children}</div>
      </div>
    );
  }
  const shared = {
    className: 'you-cell app-focus',
    'data-press': '',
    role,
    'aria-checked': checked,
    'aria-label': label,
    'aria-haspopup': popup ? ('dialog' as const) : undefined,
    tabIndex,
    onKeyDown,
    ref: innerRef,
    initial: 'rest',
    animate: 'rest',
    whileTap: 'press',
    style: {
      ...root,
      cursor: 'pointer',
      touchAction: 'manipulation',
      WebkitTapHighlightColor: 'transparent',
    } as CSSProperties,
  };
  const inner = (
    <>
      <motion.span
        aria-hidden="true"
        variants={GLOW}
        transition={PRESS_T}
        style={{
          position: 'absolute',
          inset: 0,
          background: INNER_FILL,
          pointerEvents: 'none',
        }}
      />
      <motion.span variants={SCALE} transition={PRESS_T} style={body}>
        {children}
      </motion.span>
    </>
  );
  return href ? (
    <motion.a href={href} {...shared}>
      {inner}
    </motion.a>
  ) : (
    <motion.button type="button" onClick={onClick} {...shared}>
      {inner}
    </motion.button>
  );
}

/** Title (17/500) with an optional 13px ink2 caption under it. Takes the free width of the row. */
export function RowText({
  title,
  caption,
  tone = 'ink',
  center,
}: {
  title: ReactNode;
  caption?: ReactNode;
  tone?: 'ink' | 'dim' | 'accent' | 'danger';
  center?: boolean;
}) {
  const { lang } = useI18n();
  const color =
    tone === 'accent'
      ? ACCENT_TEXT
      : tone === 'danger'
        ? DANGER
        : tone === 'dim'
          ? COLORS.ink3
          : COLORS.ink;
  return (
    <span
      style={{
        flex: 1,
        minWidth: 0,
        display: 'block',
        textAlign: center ? 'center' : undefined,
      }}
    >
      <span
        style={{
          display: 'block',
          fontWeight: 500,
          color,
          transition: 'color 200ms cubic-bezier(0.23,1,0.32,1)',
        }}
      >
        {title}
      </span>
      {caption != null && (
        <span
          style={{
            display: 'block',
            ...bodyStyle(lang, TYPE.caption),
            lineHeight: lang === 'en' ? 1.35 : 1.6,
            color: COLORS.ink2,
          }}
        >
          {caption}
        </span>
      )}
    </span>
  );
}

/** The last row of a list: adds one more. */
export function AddRow({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <Cell onClick={onClick} popup>
      <RowText title={children} tone="accent" />
      <Plus size={20} strokeWidth={2} color={ACCENT_TEXT} aria-hidden="true" />
    </Cell>
  );
}

/** Selected mark: accent check that springs in. Always laid out (20px) so rows never shift. */
export function Check({ on }: { on: boolean }) {
  return (
    <motion.span
      aria-hidden="true"
      initial={false}
      animate={{ opacity: on ? 1 : 0, scale: on ? 1 : 0.6 }}
      transition={SPRING}
      style={{
        display: 'flex',
        width: 20,
        height: 20,
        color: COLORS.accent,
        flexShrink: 0,
      }}
    >
      <CheckIcon size={20} strokeWidth={2.25} />
    </motion.span>
  );
}

/** Drill-in marker (rows that open another view). */
export function Chevron() {
  return (
    <ChevronRight
      aria-hidden="true"
      size={18}
      strokeWidth={2}
      color={COLORS.ink3}
      style={{ flexShrink: 0 }}
    />
  );
}

/** The visual switch, 52x32: accent track when on, white thumb on a spring. Decorative; the row or button around it carries role=switch. */
function SwitchTrack({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden="true"
      style={{
        position: 'relative',
        display: 'block',
        width: 52,
        height: 32,
        borderRadius: 16,
        flexShrink: 0,
        background: on ? COLORS.accent : 'rgba(16,22,43,0.16)',
        boxShadow: on ? 'none' : 'inset 0 0 0 1px rgba(16,22,43,0.28)',
        transition: 'background-color 200ms cubic-bezier(0.23,1,0.32,1)',
      }}
    >
      <motion.span
        initial={false}
        animate={{ x: on ? 20 : 0 }}
        transition={SPRING}
        style={{
          position: 'absolute',
          top: 2,
          left: 2,
          width: 28,
          height: 28,
          borderRadius: 14,
          background: COLORS.white,
          boxShadow:
            '0 1px 3px rgba(16,22,43,0.28), 0 0 0 0.5px rgba(16,22,43,0.04)',
        }}
      />
    </span>
  );
}

/** A whole row that is the switch: label left, track right, the full width is the target. */
export function SwitchCell({
  on,
  onChange,
  title,
  caption,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  title: ReactNode;
  caption?: ReactNode;
}) {
  return (
    <Cell role="switch" checked={on} onClick={() => onChange(!on)}>
      <RowText title={title} caption={caption} />
      <SwitchTrack on={on} />
    </Cell>
  );
}

/** Standalone switch (52x32 visual, 60x44 target). */
export function Toggle({
  on,
  onChange,
  label,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <motion.button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      whileTap={{ scale: PRESS }}
      transition={PRESS_T}
      className="app-focus"
      style={{
        width: 60,
        height: 44,
        border: 'none',
        background: 'transparent',
        padding: 0,
        cursor: 'pointer',
        display: 'grid',
        placeItems: 'center',
        touchAction: 'manipulation',
        WebkitTapHighlightColor: 'transparent',
      }}
    >
      <SwitchTrack on={on} />
    </motion.button>
  );
}

/** Pill action: primary = ink, plain = faint fill, danger = red text on a faint red fill. */
export function ActionButton({
  children,
  onClick,
  tone = 'plain',
  href,
  style: extra,
}: {
  children: ReactNode;
  onClick?: () => void;
  tone?: 'plain' | 'primary' | 'danger';
  href?: string;
  style?: CSSProperties;
}) {
  const { lang } = useI18n();
  const style: CSSProperties = {
    ...bodyStyle(lang, TYPE.body),
    minHeight: 48,
    padding: '0 20px',
    borderRadius: 999,
    border: 'none',
    background:
      tone === 'primary'
        ? COLORS.ink
        : tone === 'danger'
          ? DANGER_FILL
          : PLAIN_FILL,
    color:
      tone === 'primary'
        ? COLORS.white
        : tone === 'danger'
          ? DANGER
          : COLORS.ink,
    fontWeight: 500,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SP.sm,
    cursor: 'pointer',
    textDecoration: 'none',
    textAlign: 'center',
    touchAction: 'manipulation',
    WebkitTapHighlightColor: 'transparent',
    flex: 1,
    ...extra,
  };
  return href ? (
    <motion.a
      href={href}
      whileTap={{ scale: PRESS }}
      transition={PRESS_T}
      className="app-focus"
      style={style}
    >
      {children}
    </motion.a>
  ) : (
    <motion.button
      type="button"
      whileTap={{ scale: PRESS }}
      transition={PRESS_T}
      onClick={onClick}
      className="app-focus"
      style={style}
    >
      {children}
    </motion.button>
  );
}

/** A page block without a card: optional small label (13/600 ink2) with a trailing control, then whatever you give it. Fades up on first mount only, like Group. */
export function Block({
  i = 0,
  label,
  trailing,
  children,
}: {
  i?: number;
  label?: ReactNode;
  trailing?: ReactNode;
  children: ReactNode;
}) {
  const { lang } = useI18n();
  const reduce = useReducedMotion();
  const id = useId();
  const skip = useRef(groupsRevealed).current;
  useEffect(() => {
    groupsRevealed = true;
  }, []);
  return (
    <motion.section
      layout="position"
      aria-labelledby={label ? id : undefined}
      initial={reduce || skip ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        default: {
          duration: skip ? 0 : DUR.section,
          ease: EASE,
          delay: skip ? 0 : i * DUR.stagger,
        },
        layout: reduce ? { duration: 0 } : SPRING,
      }}
      style={{ flexShrink: 0 }}
    >
      {(label || trailing) && (
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: SP.md,
            minHeight: 24,
            padding: `0 ${SP.lg}px`,
            marginBottom: SP.sm,
          }}
        >
          {label ? (
            <h2
              id={id}
              style={{
                margin: 0,
                ...bodyStyle(lang, TYPE.caption),
                fontWeight: 600,
                color: COLORS.ink2,
              }}
            >
              {label}
            </h2>
          ) : (
            <span />
          )}
          {trailing}
        </div>
      )}
      {children}
    </motion.section>
  );
}

/** Plain text button, 44px tall, for quiet actions. */
export function TextButton({
  children,
  onClick,
  tone = 'ink',
}: {
  children: ReactNode;
  onClick: () => void;
  tone?: 'ink' | 'danger';
}) {
  const { lang } = useI18n();
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: PRESS }}
      transition={PRESS_T}
      className="app-focus"
      style={{
        ...bodyStyle(lang, TYPE.body),
        fontWeight: 500,
        minHeight: 44,
        padding: '0 12px',
        border: 'none',
        borderRadius: 12,
        background: 'transparent',
        color: tone === 'danger' ? DANGER : COLORS.ink2,
        cursor: 'pointer',
        touchAction: 'manipulation',
        WebkitTapHighlightColor: 'transparent',
      }}
    >
      {children}
    </motion.button>
  );
}
