import { motion } from 'motion/react';
import { Loader2, LocateFixed } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import { COLORS, PRESS, PRESS_T, SP, TYPE, bodyStyle } from '../theme';
import { ACCENT_TEXT } from '../you/YouParts';

/** The "use my location" action: a tinted row that swaps straight into a spinner and status label on tap with zero layout shift. */
export function GpsRow({
  id,
  active,
  label,
  note,
  locating,
  onPick,
}: {
  id: string;
  active: boolean;
  label: string;
  note: string | null;
  locating: boolean;
  onPick: () => void;
}) {
  const { lang } = useI18n();
  const showNote = !locating && !!note;
  return (
    <motion.div
      id={id}
      role="option"
      aria-selected={active}
      aria-busy={locating || undefined}
      aria-disabled={locating || undefined}
      tabIndex={-1}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onPick}
      whileTap={locating ? undefined : { scale: PRESS }}
      transition={PRESS_T}
      style={{
        display: 'flex',
        alignItems: showNote ? 'flex-start' : 'center',
        gap: SP.md,
        minHeight: 56,
        boxSizing: 'border-box',
        margin: '0 4px',
        padding: `${SP.md - 2}px ${SP.lg}px`,
        borderRadius: 18,
        background: locating
          ? 'rgba(47,111,219,0.12)'
          : active
            ? 'rgba(47,111,219,0.14)'
            : 'rgba(47,111,219,0.08)',
        cursor: locating ? 'progress' : 'pointer',
        touchAction: 'pan-y',
        WebkitTapHighlightColor: 'transparent',
        transition: 'background-color 160ms cubic-bezier(0.23,1,0.32,1)',
        ...bodyStyle(lang, TYPE.bodyL),
      }}
    >
      <span
        aria-hidden="true"
        style={{
          display: 'inline-flex',
          flexShrink: 0,
          marginTop: showNote ? 3 : 0,
          color: COLORS.accent,
        }}
      >
        {locating ? (
          <Loader2 size={20} strokeWidth={2} className="place-search-spin" />
        ) : (
          <LocateFixed size={20} strokeWidth={1.75} />
        )}
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span
          aria-live={locating ? 'polite' : undefined}
          style={{
            display: 'block',
            fontWeight: 500,
            color: locating ? ACCENT_TEXT : COLORS.ink,
            transition: 'color 160ms cubic-bezier(0.23,1,0.32,1)',
          }}
        >
          {label}
        </span>
        {showNote && (
          <span
            aria-live="polite"
            style={{
              display: 'block',
              ...bodyStyle(lang, TYPE.caption),
              color: COLORS.ink2,
              textWrap: 'pretty',
            }}
          >
            {note}
          </span>
        )}
      </span>
    </motion.div>
  );
}
