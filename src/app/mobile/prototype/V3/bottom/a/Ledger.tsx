/** Variant A, part 3: "In the air now". A two-up grid of metric cards, one per pollutant: its code and plain name, the reading, a track from 0 to twice the guide value, and a status word. The main driver is marked by weight, not a dot or chip. */
import type { CSSProperties } from 'react';
import type { AirPollutant } from '../../../../../components/now/airReading';
import type { Lang } from '../../../../../i18n/useI18n';
import { useCopy } from '../../copy';
import { SP, TYPE, V3, bodyStyle } from '../../theme';
import { MetricCard, MetricCardSkeleton, SHARE_SEGMENTS } from '../../MetricCard';
import { SectionLabel } from '../../Ui';
import type { BottomProps } from '../types';
import { LEDGER_COPY } from './copy';

const GRID: CSSProperties = { listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 };

const hasValue = (p: AirPollutant) => typeof p.value === 'number' && Number.isFinite(p.value);
const ratioOf = (p: AirPollutant) => (hasValue(p) && p.guide > 0 ? (p.value as number) / p.guide : 0);

/** The pollutant furthest above its guide value (the first one on a tie); none when nothing has a reading. */
export function driverId(pols: AirPollutant[]): AirPollutant['id'] | null {
  let best: AirPollutant | null = null;
  for (const p of pols) if (ratioOf(p) > 0 && (!best || ratioOf(p) > ratioOf(best))) best = p;
  return best?.id ?? null;
}

/** heading: false when the caller titles the section itself (Trends). failed: the reading could not load, so say so instead of a skeleton that never ends. */
export function Ledger({ pols, lang, s, heading = true, failed = false }: { pols: AirPollutant[] | null; lang: Lang; s: BottomProps['s']; heading?: boolean; failed?: boolean }) {
  const t = useCopy(LEDGER_COPY);
  const driver = pols ? driverId(pols) : null;
  const empty = pols ? pols.every((p) => !hasValue(p)) : failed;
  return (
    <div>
      {heading && <SectionLabel style={{ margin: `0 0 ${SP.lg}px` }}>{t('ledger')}</SectionLabel>}
      {empty ? (
        <p style={{ ...bodyStyle(lang, TYPE.body), margin: 0, color: V3.ink2 }}>{t('noReadings')}</p>
      ) : pols ? (
        <ul style={GRID}>
          {pols.map((p) => (
            <li key={p.id} style={{ display: 'grid', minWidth: 0 }}>
              <Reading p={p} isDriver={p.id === driver} />
            </li>
          ))}
        </ul>
      ) : (
        <Skeleton label={s('loading')} />
      )}
    </div>
  );
}

/** Share of the guide value -> band 0 to 4. */
export const bandOfShare = (ratio: number) => (ratio < 0.5 ? 0 : ratio < 1 ? 1 : ratio < 1.5 ? 2 : ratio < 2.5 ? 3 : 4);
const LEVEL = ['lvLow', 'lvModerate', 'lvHigh', 'lvVeryHigh', 'lvExtreme'] as const;

function Reading({ p, isDriver }: { p: AirPollutant; isDriver: boolean }) {
  const t = useCopy(LEDGER_COPY);
  const value = hasValue(p) ? (p.value as number) : null;
  const ratio = ratioOf(p);
  const band = bandOfShare(ratio);
  return (
    <MetricCard
      label={p.label}
      caption={t(p.id)}
      value={value != null ? Math.round(value) : <span aria-label={t('noReading')} role="img">–</span>}
      unit={value != null ? p.unit : undefined}
      pos={value != null ? ratio / 2 : null}
      segments={SHARE_SEGMENTS}
      band={band}
      statusLabel={value != null ? t(LEVEL[band]) : t('noReading')}
      strong={isDriver && value != null}
    />
  );
}

/** Four placeholder cards at the real cards' height. */
function Skeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-busy="true" aria-label={label} style={GRID}>
      {[0, 1, 2, 3].map((i) => (
        <MetricCardSkeleton key={i} />
      ))}
    </div>
  );
}
