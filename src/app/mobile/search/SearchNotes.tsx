/** What the list says when it has no rows to show. */
import type { ReactNode } from 'react';
import { useI18n } from '../../i18n/useI18n';
import { COLORS, SP, TYPE, bodyStyle } from '../theme';

export function Notice({
  icon,
  action,
  children,
}: {
  icon?: ReactNode;
  action?: { label: string; onClick: () => void };
  children: ReactNode;
}) {
  const { lang } = useI18n();
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: SP.md,
        padding: `${SP.md}px 0 ${SP.xs}px`,
        ...bodyStyle(lang, TYPE.body),
        color: COLORS.ink2,
      }}
    >
      {icon && (
        <span style={{ display: 'inline-flex', flexShrink: 0 }}>{icon}</span>
      )}
      <span style={{ flex: 1, minWidth: 0, textWrap: 'pretty' }}>
        {children}
      </span>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="app-focus"
          style={{
            flexShrink: 0,
            minHeight: 44,
            padding: '0 8px',
            border: 0,
            background: 'transparent',
            color: COLORS.accent,
            cursor: 'pointer',
            fontFamily: 'inherit',
            fontSize: TYPE.body,
            fontWeight: 500,
            touchAction: 'manipulation',
          }}
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

/** Teaches in two lines, top-aligned (the keyboard covers the middle of the sheet). */
export function EmptyNote({ title, tip }: { title: string; tip?: string }) {
  const { lang } = useI18n();
  return (
    <div
      style={{
        display: 'grid',
        justifyItems: 'center',
        gap: SP.xs,
        padding: `${SP.xxl}px ${SP.md}px`,
        textAlign: 'center',
      }}
    >
      <p
        style={{
          margin: 0,
          ...bodyStyle(lang, TYPE.bodyL),
          fontWeight: 500,
          maxWidth: 300,
          textWrap: 'balance',
        }}
      >
        {title}
      </p>
      {tip && (
        <p
          style={{
            margin: 0,
            ...bodyStyle(lang, TYPE.body),
            color: COLORS.ink2,
            maxWidth: 280,
            textWrap: 'balance',
          }}
        >
          {tip}
        </p>
      )}
    </div>
  );
}
