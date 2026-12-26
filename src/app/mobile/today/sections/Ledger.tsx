/** "In the air now". A two-up grid of readings, one per pollutant: its code and plain name, the reading, a track from 0 to twice the guide value, and a status word. The main driver is marked by weight, not a dot or chip. */
import type { CSSProperties } from 'react';
import type { AirPollutant } from '../../../components/now/airReading';
import type { Lang } from '../../../i18n/useI18n';
import { useCopy } from '../../copy';
import { SP, TYPE, COLORS, bodyStyle } from '../../theme';
import { MetricCard, MetricCardSkeleton } from '../../chrome/MetricCard';
import { SHARE_SEGMENTS } from '../../chrome/metricSegments';
import { SectionLabel } from '../../chrome/Ui';
import type { BottomProps } from './types';
import { LEDGER_COPY } from './ledgerCopy';
import { bandOfShare, driverId, ratioOf } from './ledgerMath';
import { isMeasured } from './pollutantModel';

const GRID: CSSProperties = {
  listStyle: 'none',
  margin: 0,
  padding: 0,
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  gap: '32px 24px',
};

/** heading: false when the caller titles the section itself (Trends). failed: the reading could not load, so say so instead of a skeleton that never ends. */
export function Ledger({
  pols,
  lang,
  s,
  heading = true,
  failed = false,
}: {
  pols: AirPollutant[] | null;
  lang: Lang;
  s: BottomProps['s'];
  heading?: boolean;
  failed?: boolean;
}) {
  const t = useCopy(LEDGER_COPY);
  const driver = pols ? driverId(pols) : null;
  const empty = pols ? pols.every((p) => !isMeasured(p)) : failed;
  return (
    <div>
      {heading && (
        <SectionLabel style={{ margin: `0 0 ${SP.lg}px` }}>
          {t('ledger')}
        </SectionLabel>
      )}
      {empty ? (
        <p
          style={{
            ...bodyStyle(lang, TYPE.body),
            margin: 0,
            color: COLORS.ink2,
          }}
        >
          {t('noReadings')}
        </p>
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

const LEVEL = [
  'lvLow',
  'lvModerate',
  'lvHigh',
  'lvVeryHigh',
  'lvExtreme',
] as const;

function Reading({ p, isDriver }: { p: AirPollutant; isDriver: boolean }) {
  const t = useCopy(LEDGER_COPY);
  const value = isMeasured(p) ? p.value : null;
  const ratio = ratioOf(p);
  const band = bandOfShare(ratio);
  return (
    <MetricCard
      label={p.label}
      caption={t(p.id)}
      value={
        value != null ? (
          Math.round(value)
        ) : (
          <span aria-label={t('noReading')} role="img">
            –
          </span>
        )
      }
      unit={value != null ? p.unit : undefined}
      pos={value != null ? ratio / 2 : null}
      segments={SHARE_SEGMENTS}
      band={band}
      statusLabel={value != null ? t(LEVEL[band]) : t('noReading')}
      strong={isDriver && value != null}
    />
  );
}

/** Four placeholders at the real readings' height. */
function Skeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-busy="true" aria-label={label} style={GRID}>
      {[0, 1, 2, 3].map((i) => (
        <MetricCardSkeleton key={i} />
      ))}
    </div>
  );
}
