/** PROTOTYPE (throwaway): shared pieces of the V3 place UI. The search itself lives in search/PlaceSearch; what stays here is used by other V3 screens (the form field style, the icon row, the quiet empty state). */
import { type ReactNode } from 'react';
import { motion } from 'motion/react';
import { useI18n } from '../../../i18n/useI18n';
import { INNER_FILL, PRESS, PRESS_T, RADIUS, SP, TYPE, V3, bodyStyle } from './theme';

export function ResultRow({
  onClick,
  icon,
  title,
  sub,
  trailing,
  selected,
}: {
  onClick?: () => void;
  icon: ReactNode;
  title: string;
  sub?: ReactNode;
  trailing?: ReactNode;
  selected?: boolean;
}) {
  const { lang } = useI18n();
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileTap={{ scale: PRESS }}
      transition={PRESS_T}
      className="v3-focus"
      style={{
        ...bodyStyle(lang, TYPE.body),
        width: '100%',
        minHeight: 56,
        display: 'flex',
        alignItems: 'center',
        gap: SP.md,
        padding: `${SP.sm}px ${SP.xs}px`,
        border: 'none',
        textAlign: 'left',
        cursor: 'pointer',
        color: V3.ink,
        background: 'transparent',
        touchAction: 'manipulation',
        WebkitTapHighlightColor: 'transparent',
      }}
    >
      <span style={{ width: 36, height: 36, borderRadius: 999, display: 'grid', placeItems: 'center', flexShrink: 0, background: selected ? V3.ink : INNER_FILL, color: selected ? V3.white : V3.ink, transition: 'background-color 200ms cubic-bezier(0.23,1,0.32,1), color 200ms cubic-bezier(0.23,1,0.32,1)' }}>{icon}</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block' }}>{title}</span>
        {sub && <span style={{ display: 'block', fontSize: TYPE.caption, color: V3.ink2 }}>{sub}</span>}
      </span>
      {trailing}
    </motion.button>
  );
}

/** Quiet empty state: one line, one optional text action. Same height as three result rows. */
export function Empty({ text, action }: { text: string; action?: { label: string; onClick: () => void } }) {
  const { lang } = useI18n();
  return (
    <div style={{ display: 'grid', justifyItems: 'center', alignContent: 'center', gap: SP.md, minHeight: 208, padding: `${SP.lg}px ${SP.md}px`, textAlign: 'center' }}>
      <p style={{ margin: 0, ...bodyStyle(lang, TYPE.bodyL), color: V3.ink2, maxWidth: 260, textWrap: 'balance' }}>{text}</p>
      {action && (
        <motion.button type="button" onClick={action.onClick} whileTap={{ scale: PRESS }} transition={PRESS_T} className="v3-focus" style={{ ...bodyStyle(lang, TYPE.body), minHeight: 44, padding: '0 16px', border: 0, borderRadius: 999, background: INNER_FILL, color: V3.ink, fontWeight: 500, cursor: 'pointer', touchAction: 'manipulation' }}>
          {action.label}
        </motion.button>
      )}
    </div>
  );
}

export const fieldStyle = {
  width: '100%',
  minHeight: 48,
  borderRadius: RADIUS.inner,
  border: 0,
  outline: 'none',
  padding: '0 16px',
  fontSize: 16,
  fontFamily: "'Geist','Noto Sans Devanagari','Noto Sans Kannada',system-ui,sans-serif",
  background: INNER_FILL,
  color: V3.ink,
  boxSizing: 'border-box',
} as const;
