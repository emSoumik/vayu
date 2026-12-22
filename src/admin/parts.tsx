/** The panel's few building blocks: section, row, switch, choice, stepper, meter and button. White page, hairlines, no cards. */
import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  COLORS,
  PRESS,
  PRESS_T,
  SP,
  SPRING,
  TYPE,
  bodyStyle,
  displayStyle,
} from '../app/mobile/theme';

export const INK = COLORS.ink;
export const TONE = { good: '#1E8E5A', watch: '#B4690E', off: '#5B6275' };
const TRACK = 'rgba(16,22,43,0.1)';

export const text = (size: number = TYPE.body): CSSProperties =>
  bodyStyle('en', size);
export const quiet: CSSProperties = {
  ...text(TYPE.caption),
  color: COLORS.ink2,
};

export function Section({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      style={{
        padding: `${SP.xl}px 0`,
        borderTop: `1px solid ${COLORS.hairline}`,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: SP.md,
          marginBottom: SP.sm,
        }}
      >
        <h2 style={{ ...displayStyle('en', TYPE.section), margin: 0 }}>
          {title}
        </h2>
        {aside && <span style={{ ...quiet, textAlign: 'right' }}>{aside}</span>}
      </div>
      {children}
    </section>
  );
}

/** A label with its explanation on the left and one control on the right. */
export function Row({
  label,
  note,
  control,
  labelId,
}: {
  label: string;
  note?: ReactNode;
  control: ReactNode;
  labelId?: string;
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: SP.lg,
        minHeight: 56,
        padding: `${SP.sm}px 0`,
      }}
    >
      <div style={{ minWidth: 0 }}>
        <div id={labelId} style={{ ...text(), fontWeight: 500 }}>
          {label}
        </div>
        {note && <div style={quiet}>{note}</div>}
      </div>
      <div style={{ flexShrink: 0 }}>{control}</div>
    </div>
  );
}

export function SwitchRow({
  label,
  note,
  on,
  onChange,
}: {
  label: string;
  note?: ReactNode;
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  const id = useId();
  const reduce = useReducedMotion();
  return (
    <Row
      label={label}
      labelId={id}
      note={note}
      control={
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby={id}
          onClick={() => onChange(!on)}
          className="app-focus"
          style={{
            display: 'grid',
            placeItems: 'center',
            width: 56,
            height: 44,
            padding: 0,
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
            touchAction: 'manipulation',
          }}
        >
          <span
            style={{
              display: 'block',
              width: 50,
              height: 30,
              padding: 3,
              boxSizing: 'border-box',
              borderRadius: 30,
              background: on ? COLORS.accent : 'rgba(16,22,43,0.22)',
              transition: 'background-color 180ms ease',
            }}
          >
            <motion.span
              initial={false}
              animate={{ x: on ? 20 : 0 }}
              transition={reduce ? { duration: 0 } : SPRING}
              style={{
                display: 'block',
                width: 24,
                height: 24,
                borderRadius: 24,
                background: '#fff',
                boxShadow: '0 1px 3px rgba(16,22,43,0.3)',
              }}
            />
          </span>
        </button>
      }
    />
  );
}

/** Pick one of a few. The thumb slides, so the change is seen as well as read. */
export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
}) {
  const id = useId();
  const reduce = useReducedMotion();
  return (
    <div
      role="radiogroup"
      aria-label={label}
      style={{
        display: 'grid',
        gridAutoFlow: 'column',
        gridAutoColumns: '1fr',
        padding: 3,
        borderRadius: 12,
        background: 'rgba(16,22,43,0.06)',
      }}
    >
      {options.map((option) => {
        const on = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(option.value)}
            className="app-focus"
            style={{
              position: 'relative',
              minHeight: 42,
              padding: '0 6px',
              border: 'none',
              borderRadius: 9,
              background: 'transparent',
              cursor: 'pointer',
              touchAction: 'manipulation',
              ...text(14),
              fontWeight: on ? 600 : 500,
              color: on ? INK : COLORS.ink2,
            }}
          >
            {on && (
              <motion.span
                layoutId={`${id}-thumb`}
                transition={reduce ? { duration: 0 } : SPRING}
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: 9,
                  background: '#fff',
                  boxShadow: '0 1px 3px rgba(16,22,43,0.16)',
                }}
              />
            )}
            <span style={{ position: 'relative' }}>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}

const stepButton: CSSProperties = {
  width: 44,
  height: 44,
  border: 'none',
  borderRadius: 12,
  background: 'rgba(16,22,43,0.06)',
  cursor: 'pointer',
  touchAction: 'manipulation',
  ...text(20),
  lineHeight: 1,
};

/** A number you can nudge or type. Saves half a second after the last change, so ten taps are one save. */
export function StepperRow({
  label,
  note,
  value,
  min,
  max,
  step,
  onSave,
}: {
  label: string;
  note?: ReactNode;
  value: number;
  min: number;
  max: number;
  step: number;
  onSave: (value: number) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const save = useRef(onSave);
  save.current = onSave;
  const shown = draft ?? String(value);
  useEffect(() => {
    if (draft === null) return;
    const timer = window.setTimeout(() => {
      const next = Number(draft);
      if (draft.trim() && Number.isFinite(next))
        save.current(Math.min(max, Math.max(min, Math.round(next))));
      setDraft(null);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [draft, min, max]);
  const nudge = (by: number) =>
    setDraft(
      String(Math.min(max, Math.max(min, (Number(shown) || value) + by))),
    );
  return (
    <Row
      label={label}
      labelId={id}
      note={note}
      control={
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <motion.button
            type="button"
            aria-label={`Lower ${label.toLowerCase()}`}
            disabled={Number(shown) <= min}
            whileTap={{ scale: PRESS }}
            transition={PRESS_T}
            className="app-focus"
            style={{ ...stepButton, opacity: Number(shown) <= min ? 0.4 : 1 }}
            onClick={() => nudge(-step)}
          >
            −
          </motion.button>
          <input
            aria-labelledby={id}
            inputMode="numeric"
            value={shown}
            onChange={(e) =>
              setDraft(e.target.value.replace(/\D/g, '').slice(0, 5))
            }
            className="app-focus"
            style={{
              width: 62,
              height: 44,
              border: 'none',
              borderRadius: 12,
              background: 'transparent',
              textAlign: 'center',
              ...text(16),
              fontWeight: 600,
            }}
          />
          <motion.button
            type="button"
            aria-label={`Raise ${label.toLowerCase()}`}
            disabled={Number(shown) >= max}
            whileTap={{ scale: PRESS }}
            transition={PRESS_T}
            className="app-focus"
            style={{ ...stepButton, opacity: Number(shown) >= max ? 0.4 : 1 }}
            onClick={() => nudge(step)}
          >
            +
          </motion.button>
        </div>
      }
    />
  );
}

export function Meter({
  used,
  of,
  label,
}: {
  used: number;
  of: number;
  label: string;
}) {
  const share = of > 0 ? Math.min(1, used / of) : 1;
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={of}
      aria-valuenow={Math.min(used, of)}
      style={{
        height: 8,
        borderRadius: 8,
        background: TRACK,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          height: '100%',
          width: '100%',
          borderRadius: 8,
          background: share >= 0.9 ? TONE.watch : COLORS.accent,
          transform: `translateX(${(share - 1) * 100}%)`,
          transition: 'transform 500ms cubic-bezier(0.23,1,0.32,1)',
        }}
      />
    </div>
  );
}

export function Button({
  children,
  onClick,
  kind = 'soft',
  busy = false,
  type = 'button',
  style,
}: {
  children: ReactNode;
  onClick?: () => void;
  kind?: 'solid' | 'soft' | 'plain';
  busy?: boolean;
  type?: 'button' | 'submit';
  style?: CSSProperties;
}) {
  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={busy}
      aria-busy={busy || undefined}
      whileTap={{ scale: PRESS }}
      transition={PRESS_T}
      className="app-focus"
      style={{
        minHeight: 44,
        padding: kind === 'plain' ? 0 : '0 16px',
        border: 'none',
        borderRadius: 12,
        background:
          kind === 'solid'
            ? INK
            : kind === 'soft'
              ? 'rgba(16,22,43,0.06)'
              : 'transparent',
        cursor: busy ? 'default' : 'pointer',
        touchAction: 'manipulation',
        ...text(),
        fontWeight: 600,
        color:
          kind === 'solid' ? '#fff' : kind === 'plain' ? COLORS.accent : INK,
        opacity: busy ? 0.6 : 1,
        transition: 'opacity 160ms ease',
        ...style,
      }}
    >
      {children}
    </motion.button>
  );
}
