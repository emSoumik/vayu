/** Shared screen primitives. Every tab builds from these so headers, chips, spacing and scroll clearance stay identical. */
import {
  useRef,
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  type UIEventHandler,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useI18n } from '../../i18n/useI18n';
import { reportTabScroll } from './dockScroll';
import { Glass } from './Glass';
import { aqiPos, type ChipTone } from './uiMath';
import {
  AQI_STRIP,
  BODY_FAMILY,
  DOCK_INSET,
  DUR,
  EASE,
  GLASS,
  INNER_FILL,
  PAGE_X,
  PAL,
  PRESS,
  PRESS_T,
  RADIUS,
  SKY_GLASS,
  SP,
  SPRING,
  TYPE,
  COLORS,
  bodyStyle,
  displayStyle,
} from '../theme';

/** Screen title block: same size, offset and entrance on every tab. On the sky the title is white (large text only); on the ground it is ink. */
export function ScreenHeader({
  title,
  subtitle,
  trailing,
  tone = 'sky',
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  tone?: 'sky' | 'ground';
}) {
  const { lang } = useI18n();
  const reduce = useReducedMotion();
  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: SP.md,
        padding: `var(--vw-top) ${PAGE_X}px ${SP.lg}px`,
      }}
    >
      <motion.div
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduce ? 0 : DUR.section, ease: EASE }}
        style={{ minWidth: 0 }}
      >
        <h1
          style={{
            margin: 0,
            ...displayStyle(lang, TYPE.title),
            color: tone === 'sky' ? 'var(--sky-text, #fff)' : COLORS.ink,
            transition: 'color 600ms cubic-bezier(0.23,1,0.32,1)',
            textWrap: 'balance',
          }}
        >
          {title}
        </h1>
        {subtitle != null && <div style={{ marginTop: SP.sm }}>{subtitle}</div>}
      </motion.div>
      {trailing}
    </header>
  );
}

/** Scroll area that always clears the floating dock. */
export function ScreenScroll({
  children,
  style,
  onScroll,
}: {
  children: ReactNode;
  style?: CSSProperties;
  onScroll?: UIEventHandler<HTMLDivElement>;
}) {
  // The page scrolls up and down only. overflow-x hidden (not auto, which overflow-y: auto would imply) means wide content can never be dragged sideways;
  // the scroll guard undoes a focus or scrollIntoView that still manages to shift it. Boxes that scroll sideways on purpose do it inside their own overflow-x.
  const guard: UIEventHandler<HTMLDivElement> = (e) => {
    if (e.currentTarget.scrollLeft !== 0) e.currentTarget.scrollLeft = 0;
    reportTabScroll(e.currentTarget.scrollTop);
    onScroll?.(e);
  };
  return (
    <div
      className="app-scroll"
      onScroll={guard}
      style={{
        position: 'absolute',
        inset: 0,
        overflowX: 'hidden',
        overflowY: 'auto',
        overscrollBehaviorX: 'none',
        overscrollBehaviorY: 'contain',
        touchAction: 'pan-y pinch-zoom',
        WebkitOverflowScrolling: 'touch',
        paddingBottom: `var(--vw-dock-inset, ${DOCK_INSET}px)`,
        paddingLeft: 'var(--vw-safe-left, 0px)',
        paddingRight: 'var(--vw-safe-right, 0px)',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** Section heading on the ground (18/600 ink). */
export function SectionLabel({
  children,
  style,
  trailing,
}: {
  children: ReactNode;
  style?: CSSProperties;
  trailing?: ReactNode;
}) {
  const { lang } = useI18n();
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'baseline',
        justifyContent: 'space-between',
        gap: SP.md,
        margin: `${SP.xxl}px 0 ${SP.md}px`,
        ...style,
      }}
    >
      <h2 style={{ margin: 0, ...displayStyle(lang, TYPE.section) }}>
        {children}
      </h2>
      {trailing}
    </div>
  );
}

const FILL: Record<ChipTone, string> = {
  neutral: INNER_FILL,
  good: PAL.lime,
  moderate: PAL.cream,
  sensitive: PAL.pink,
  accent: 'rgba(47,111,219,0.12)',
};

/** The only chip. Plain fill, safe inside a Glass panel. */
export function Chip({
  children,
  tone = 'neutral',
  dot,
  icon,
  style,
}: {
  children: ReactNode;
  tone?: ChipTone;
  dot?: string;
  icon?: ReactNode;
  style?: CSSProperties;
}) {
  const { lang } = useI18n();
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        minHeight: icon ? 32 : 28,
        padding: icon ? '2px 12px 2px 4px' : '2px 12px',
        borderRadius: 999,
        background: tone === 'neutral' ? 'rgba(255,255,255,0.72)' : FILL[tone],
        border: '1px solid rgba(255,255,255,0.55)',
        ...bodyStyle(lang, TYPE.caption),
        fontWeight: icon ? 600 : 500,
        color: tone === 'accent' ? '#1F55B8' : COLORS.ink,
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {icon && (
        <span
          aria-hidden="true"
          style={{
            width: 20,
            height: 20,
            flexShrink: 0,
            display: 'grid',
            placeItems: 'center',
          }}
        >
          {icon}
        </span>
      )}
      {dot && (
        <span
          aria-hidden="true"
          style={{
            width: 8,
            height: 8,
            borderRadius: 8,
            background: dot,
            flexShrink: 0,
          }}
        />
      )}
      {children}
    </span>
  );
}

/** Crossfade for text that changes (labels, sentences). Old text leaves fast, new text rises in (compositor-only). */
export function SwapText({
  children,
  id,
  style,
  delay = 0,
}: {
  children: ReactNode;
  id: string | number;
  style?: CSSProperties;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <span style={{ display: 'inline-grid', ...style }}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={id}
          style={{ gridArea: '1 / 1', fontFamily: BODY_FAMILY }}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }}
          animate={{
            opacity: 1,
            y: 0,
            transition: {
              duration: reduce ? 0.12 : DUR.swapIn,
              ease: EASE,
              delay: reduce ? 0 : delay,
            },
          }}
          exit={
            reduce
              ? { opacity: 0, transition: { duration: 0.08, ease: EASE } }
              : {
                  opacity: 0,
                  y: -4,
                  transition: { duration: DUR.swapOut, ease: EASE, delay },
                }
          }
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** Plain frosted card on the ground. Padding 16, adaptive radius. */
export function Card({
  children,
  style,
  ...rest
}: ComponentProps<typeof Glass>) {
  return (
    <Glass
      radius={`var(--vw-r-card, ${RADIUS.card}px)`}
      style={{ padding: SP.lg, ...style }}
      {...rest}
    >
      {children}
    </Glass>
  );
}

/** Tile that sits on the sky (ref: macro tiles). Label 13 ink2, value 22/600 ink, unit 13 ink2. */
export function SkyTile({
  label,
  value,
  unit,
  dot,
  style,
}: {
  label: ReactNode;
  value: ReactNode;
  unit?: ReactNode;
  dot?: string;
  style?: CSSProperties;
}) {
  const { lang } = useI18n();
  return (
    <div
      style={{
        ...SKY_GLASS,
        borderRadius: RADIUS.tile,
        padding: `${SP.md}px ${SP.md}px ${SP.md + 2}px`,
        minWidth: 0,
        display: 'grid',
        gap: SP.xs,
        justifyItems: 'center',
        textAlign: 'center',
        ...style,
      }}
    >
      <span
        style={{
          ...bodyStyle(lang, TYPE.caption),
          fontWeight: 500,
          color: COLORS.ink2,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          whiteSpace: 'nowrap',
        }}
      >
        {dot && (
          <span
            aria-hidden="true"
            style={{ width: 6, height: 6, borderRadius: 6, background: dot }}
          />
        )}
        {label}
      </span>
      <span
        style={{
          ...displayStyle(lang, 22),
          lineHeight: 1.1,
          whiteSpace: 'nowrap',
        }}
      >
        {value}
        {unit && (
          <span
            style={{
              ...bodyStyle(lang, TYPE.micro),
              color: COLORS.ink2,
              marginLeft: 3,
              letterSpacing: 0,
            }}
          >
            {unit}
          </span>
        )}
      </span>
    </div>
  );
}

export type SegOption<T extends string> = {
  value: T;
  label: ReactNode;
  aria?: string;
};
/** Segmented control (ref: Meals / Advises / Water). Track 40 tall, white thumb glides on a spring. Arrow keys move. Constant weight; colour signals state. */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  id,
  onSky,
  disabled,
  style,
}: {
  value: T;
  options: SegOption<T>[];
  onChange: (v: T) => void;
  label: string;
  id: string;
  onSky?: boolean;
  disabled?: boolean;
  style?: CSSProperties;
}) {
  const { lang } = useI18n();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const key = (e: KeyboardEvent, i: number) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (i + d + options.length) % options.length;
    onChange(options[n].value);
    refs.current[n]?.focus();
  };
  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-disabled={disabled || undefined}
      style={{
        opacity: disabled ? 0.55 : 1,
        pointerEvents: disabled ? 'none' : undefined,
        transition: 'opacity 200ms cubic-bezier(0.23,1,0.32,1)',
        display: 'grid',
        gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
        padding: 3,
        minHeight: 44,
        borderRadius: `var(--vw-r-control, ${RADIUS.control}px)`,
        background: onSky ? 'rgba(255,255,255,0.3)' : 'rgba(16,22,43,0.05)',
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <motion.button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={o.aria}
            tabIndex={on && !disabled ? 0 : -1}
            disabled={disabled}
            onKeyDown={(e) => key(e, i)}
            onClick={() => onChange(o.value)}
            whileTap={{ scale: PRESS }}
            transition={PRESS_T}
            className="app-focus app-seg-btn"
            style={{
              position: 'relative',
              minHeight: 38,
              minWidth: 0,
              padding: '0 8px',
              border: 'none',
              borderRadius: `calc(var(--vw-r-control, ${RADIUS.control}px) - 3px)`,
              background: 'transparent',
              cursor: 'pointer',
              touchAction: 'manipulation',
              WebkitTapHighlightColor: 'transparent',
              ...bodyStyle(lang, 14),
              lineHeight: 1.2,
              fontWeight: 500,
              color: on ? COLORS.ink : COLORS.ink2,
              transition: 'color 200ms cubic-bezier(0.23,1,0.32,1)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            {on && (
              <motion.span
                layoutId={'seg-' + id}
                transition={SPRING}
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: `calc(var(--vw-r-control, ${RADIUS.control}px) - 3px)`,
                  background: '#fff',
                  boxShadow:
                    '0 1px 2px rgba(16,22,43,0.06), 0 3px 10px -4px rgba(16,22,43,0.16)',
                }}
              />
            )}
            <span
              style={{
                position: 'relative',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {o.label}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

/** Odometer number: each digit column rolls to its new value (600ms strong ease-out). Instant under reduced motion. */
/** `fast`: while the user scrubs, the roll keeps pace with the finger (0.3s); passive updates take 0.6s. */
export function RollingNumber({
  value,
  style,
  ariaLabel,
  fast,
}: {
  value: number | null;
  style?: CSSProperties;
  ariaLabel?: string;
  fast?: boolean;
}) {
  const reduce = useReducedMotion();
  const text = value == null ? '–' : String(Math.round(value));
  const chars = text.split('');
  return (
    <span
      role="img"
      aria-label={ariaLabel ?? text}
      style={{
        display: 'inline-flex',
        fontVariantNumeric: 'tabular-nums',
        lineHeight: 1,
        ...style,
      }}
    >
      {chars.map((c, i) => {
        const k = chars.length - i; // key from the right so units place stays put
        if (!/\d/.test(c))
          return (
            <span key={'s' + k} aria-hidden="true">
              {c}
            </span>
          );
        const d = Number(c);
        return (
          // The window is exactly one digit tall (so the rolling column shows one digit) but wider than the digit: tight letter-spacing makes the box narrower than the glyph's ink, and overflow: hidden cut the right edge of 0, 5, 3 and 8. clip-path clips top and bottom only, with room for the ink and its soft shadow.
          <span
            key={'d' + k}
            aria-hidden="true"
            style={{
              display: 'inline-block',
              height: '1em',
              clipPath: 'inset(-0.06em -0.3em)',
              position: 'relative',
            }}
          >
            <span style={{ visibility: 'hidden' }}>0</span>
            <motion.span
              initial={false}
              animate={{ y: `${-d * 10}%` }}
              transition={
                reduce
                  ? { duration: 0 }
                  : { duration: fast ? 0.3 : DUR.roll, ease: EASE }
              }
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {Array.from({ length: 10 }, (_, n) => (
                <span key={n} style={{ height: '1em', display: 'block' }}>
                  {n}
                </span>
              ))}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}

/** Six-band strip with a frosted thumb. */
export function AqiScale({
  aqi,
  style,
  compact,
  label,
}: {
  aqi: number | null;
  style?: CSSProperties;
  compact?: boolean;
  label?: string;
}) {
  const { lang } = useI18n();
  const reduce = useReducedMotion();
  const p = aqi == null ? null : aqiPos(aqi);
  if (compact) {
    return (
      <div
        role="img"
        aria-label={label}
        style={{ width: 'min(280px, 72%)', margin: '0 auto', ...style }}
      >
        <div
          style={{
            position: 'relative',
            height: 16,
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <div
            aria-hidden="true"
            style={{
              width: '100%',
              height: 6,
              borderRadius: 3,
              background: `linear-gradient(90deg, ${AQI_STRIP.map((c, i) => `${c} ${((i + 0.5) / 6) * 100}%`).join(', ')})`,
            }}
          />
          {p != null && (
            <motion.span
              aria-hidden="true"
              initial={false}
              animate={{ x: `${(p - 1) * 100}%` }}
              transition={reduce ? { duration: 0 } : SPRING}
              style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
            >
              <span
                style={{
                  position: 'absolute',
                  right: -8,
                  top: 0,
                  width: 16,
                  height: 16,
                  borderRadius: 8,
                  boxSizing: 'border-box',
                  background: 'rgba(255,255,255,0.9)',
                  border: '1px solid #fff',
                  boxShadow: '0 1px 4px rgba(16,22,43,0.22)',
                }}
              />
            </motion.span>
          )}
        </div>
      </div>
    );
  }
  return (
    <div style={{ ...style }}>
      <div
        style={{
          position: 'relative',
          height: 22,
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            width: '100%',
            height: 8,
            borderRadius: 4,
            background: `linear-gradient(90deg, ${AQI_STRIP.map((c, i) => `${c} ${((i + 0.5) / 6) * 100}%`).join(', ')})`,
          }}
        />
        {p != null && (
          <motion.span
            aria-hidden="true"
            initial={false}
            animate={{ x: `${(p - 1) * 100}%` }}
            transition={reduce ? { duration: 0 } : SPRING}
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
          >
            <span
              style={{
                position: 'absolute',
                right: -7,
                top: 0,
                width: 14,
                height: 22,
                borderRadius: 7,
                ...GLASS,
                background: 'rgba(255,255,255,0.7)',
                boxShadow: '0 2px 6px rgba(16,22,43,0.22), inset 0 1px 0 #fff',
              }}
            />
          </motion.span>
        )}
      </div>
      <div
        aria-hidden="true"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginTop: SP.xs,
          ...bodyStyle(lang, TYPE.micro),
          color: COLORS.ink2,
        }}
      >
        <span>0</span>
        <span>500</span>
      </div>
    </div>
  );
}
