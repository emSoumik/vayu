/** PROTOTYPE (throwaway): list rows for Today's panels (hairline separated, no nested cards). */
import type { CSSProperties, ReactNode } from 'react';
import { useI18n } from '../../../i18n/useI18n';
import { SYS } from '../../ui';
import { pollutantHue } from '../../lib/summary';
import type { AirPollutant } from '../../../components/now/airReading';
import { SP, TYPE, V3, bodyStyle } from './theme';

export const Rows = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <div style={{ display: 'grid', ...style }}>{children}</div>
);

const rowBase: CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: SP.md, minHeight: 44, borderTop: `1px solid ${V3.hairline}` };

export function StatRow({ label, value, first }: { label: string; value: string; first?: boolean }) {
  const { lang } = useI18n();
  return (
    <div style={{ ...rowBase, borderTop: first ? 'none' : rowBase.borderTop }}>
      <span style={{ ...bodyStyle(lang, TYPE.body), color: V3.ink2 }}>{label}</span>
      <span style={{ ...bodyStyle(lang, TYPE.body), fontWeight: 600, textAlign: 'right' }}>{value}</span>
    </div>
  );
}

export function PollutantRow({ p, first }: { p: AirPollutant; first?: boolean }) {
  const { lang } = useI18n();
  const has = typeof p.value === 'number' && Number.isFinite(p.value);
  const hue = SYS[pollutantHue(has ? (p.value as number) / p.guide : 0)];
  return (
    <div style={{ ...rowBase, borderTop: first ? 'none' : rowBase.borderTop }}>
      <span style={{ ...bodyStyle(lang, TYPE.body), display: 'inline-flex', alignItems: 'center', gap: SP.sm }}>
        <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 8, background: has ? hue : V3.ink3 }} />
        {p.label}
      </span>
      <span style={{ ...bodyStyle(lang, TYPE.body), fontWeight: 600 }}>
        {has ? Math.round(p.value as number) : '–'} <span style={{ fontSize: TYPE.caption, fontWeight: 400, color: V3.ink2 }}>{p.unit}</span>
      </span>
    </div>
  );
}
