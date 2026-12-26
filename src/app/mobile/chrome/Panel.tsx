/** The white card the detail sits in on Trends (Today is seamless, with no cards): one surface, one corner, one inset. */
import type { CSSProperties, ReactNode } from 'react';
import { COLORS } from '../theme';

export const PANEL_X = 18;

export function Panel({
  children,
  style,
}: {
  children: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        minWidth: 0,
        padding: `20px ${PANEL_X}px`,
        borderRadius: 28,
        background: COLORS.white,
        boxShadow:
          '0 0 0 1px rgba(16,22,43,0.04), 0 12px 32px -20px rgba(16,22,43,0.22)',
        ...style,
      }}
    >
      {children}
    </div>
  );
}
