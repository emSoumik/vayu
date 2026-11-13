import React from 'react';
import { ChevronRight } from 'lucide-react';
import { FONT, SYS, TEXT, UI, rgba, type Hue } from '../ui';
import type { ProvenanceKind } from '../lib/summary';

export type ChipKind = ProvenanceKind | 'sample' | 'derived';

const CHIPS: Record<
  ChipKind,
  { label: string; hue: Hue | null; hint: string }
> = {
  modelled: {
    label: 'Modelled',
    hue: 'teal',
    hint: 'Open-Meteo model estimate for this point, not a monitor reading.',
  },
  cached: {
    label: 'Cached',
    hue: 'yellow',
    hint: 'Last saved model result; the provider could not be reached.',
  },
  offline: {
    label: 'Offline',
    hue: 'red',
    hint: 'No connection. Showing the last result this device saved.',
  },
  demo: {
    label: 'Demo',
    hue: 'purple',
    hint: 'Illustrative fixture. Not a live reading.',
  },
  sample: {
    label: 'Sample',
    hue: null,
    hint: 'Illustrative value. Vayu has no sensor for this yet.',
  },
  derived: {
    label: 'Derived',
    hue: 'indigo',
    hint: 'Calculated from modelled air data using the formula in the app.',
  },
};

/** Small provenance pill. Always visible text, never colour alone. */
export function StatusChip({
  kind,
  label,
}: {
  kind: ChipKind;
  label?: string;
}) {
  const c = CHIPS[kind];
  const dashed = c.hue == null;
  return (
    <span
      title={c.hint}
      data-chip={kind}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        height: 20,
        padding: '0 7px',
        borderRadius: 999,
        flexShrink: 0,
        whiteSpace: 'nowrap',
        fontFamily: FONT.text,
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: '0.01em',
        lineHeight: 1,
        color: c.hue ? TEXT[c.hue] : UI.label2,
        background: c.hue ? rgba(SYS[c.hue], 0.14) : UI.fill2,
        boxShadow: dashed ? `inset 0 0 0 1px ${UI.sep}` : 'none',
      }}
    >
      {label ?? c.label}
    </span>
  );
}

/** Same look as the shared CardHeader, but the trailing slot accepts nodes (chips, buttons). */
export function CardTitle({
  icon,
  title,
  hue,
  meta,
  chevron = false,
}: {
  icon: React.ReactNode;
  title: string;
  hue: Hue;
  meta?: React.ReactNode;
  chevron?: boolean;
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        minHeight: 22,
      }}
    >
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          color: TEXT[hue],
          fontFamily: FONT.text,
          fontSize: 15,
          fontWeight: 600,
          minWidth: 0,
        }}
      >
        <span style={{ display: 'flex', color: SYS[hue] }}>{icon}</span>
        <span
          style={{
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {title}
        </span>
      </span>
      {(meta || chevron) && (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            color: UI.label3,
            fontFamily: FONT.text,
            fontSize: 14,
            flexShrink: 0,
            minWidth: 0,
          }}
        >
          {meta}
          {chevron && <ChevronRight size={16} strokeWidth={2.2} />}
        </span>
      )}
    </div>
  );
}
