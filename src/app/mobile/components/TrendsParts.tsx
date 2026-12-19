import { Wind } from 'lucide-react';
import { motion } from 'motion/react';
import type { AirHistory } from '../../lib/air';
import type { AirReading } from '../../components/now/airReading';
import { Card, EASE, FONT, SYS, TEXT, UI, Value, useT } from '../ui';
import { pollutantHue, provenanceOf } from '../lib/summary';
import { Skeleton, SkeletonRegion } from './Skeleton';
import { CardTitle, StatusChip } from './StatusChip';

/** Pollutant list for the current modelled reading, each against its guide value. */
export function TrendsPollutants({ reading }: { reading: AirReading | null }) {
  const { t } = useT();
  if (!reading) {
    return (
      <SkeletonRegion label="Loading pollutants">
        <Card padding={18}>
          <Skeleton width={110} height={16} />
          {[0, 1, 2, 3].map((i) => (
            <div key={i} style={{ marginTop: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <Skeleton width={70} height={18} />
                <Skeleton width={60} height={18} />
              </div>
              <Skeleton height={6} radius={999} style={{ marginTop: 10 }} />
            </div>
          ))}
        </Card>
      </SkeletonRegion>
    );
  }
  return (
    <Card padding={0}>
      <div style={{ padding: '16px 18px 6px' }}>
        <CardTitle
          icon={<Wind size={17} strokeWidth={2.2} />}
          title="Pollutants"
          hue="teal"
          meta={<StatusChip kind={provenanceOf(reading)} />}
        />
      </div>
      {reading.pollutants.map((q, i) => {
        const val = q.value;
        const hasValue = typeof val === 'number' && Number.isFinite(val);
        const r = hasValue ? val / q.guide : 0;
        const hue = pollutantHue(r);
        const status = !hasValue
          ? t('उपलब्ध नहीं', 'ಲಭ್ಯವಿಲ್ಲ')
          : r >= 1
            ? t('मानक से ऊपर', 'ಮಾನದಂಡ ಮೀರಿದೆ')
            : r >= 0.75
              ? t('मानक के करीब', 'ಮಾನದಂಡಕ್ಕೆ ಹತ್ತಿರ')
              : t('मानक के भीतर', 'ಮಾನದಂಡದೊಳಗೆ');
        const statusEn = !hasValue
          ? 'Unavailable'
          : r >= 1
            ? 'Above guide'
            : r >= 0.75
              ? 'Near guide'
              : 'Within guide';
        return (
          <div
            key={q.id}
            style={{ position: 'relative', padding: '12px 18px' }}
          >
            {i > 0 && (
              <span
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 18,
                  right: 0,
                  height: 1,
                  background: UI.sep,
                }}
              />
            )}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <span
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  minWidth: 0,
                }}
              >
                <span
                  style={{
                    fontFamily: FONT.text,
                    fontSize: 17,
                    fontWeight: 600,
                    color: UI.label,
                  }}
                >
                  {q.label}
                </span>
                <span
                  style={{
                    fontFamily: FONT.text,
                    fontSize: 13,
                    color: hasValue ? TEXT[hue] : UI.label2,
                  }}
                >
                  {statusEn} · {status}
                </span>
              </span>
              <span style={{ textAlign: 'right' }}>
                <Value
                  value={hasValue ? Math.round(val) : '—'}
                  unit={hasValue ? q.unit : undefined}
                  size={20}
                />
                <div
                  style={{
                    fontFamily: FONT.text,
                    fontSize: 11.5,
                    color: UI.label3,
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  guide {q.guide}
                </div>
              </span>
            </div>
            <div
              aria-hidden="true"
              style={{
                marginTop: 8,
                height: 6,
                borderRadius: 999,
                background: UI.fill,
                overflow: 'hidden',
              }}
            >
              {hasValue && (
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: Math.min(1, r) }}
                  transition={{ duration: 0.9, delay: i * 0.05, ease: EASE }}
                  style={{
                    height: '100%',
                    background: SYS[hue],
                    borderRadius: 999,
                    transformOrigin: 'left',
                  }}
                />
              )}
            </div>
          </div>
        );
      })}
      <div style={{ height: 8 }} />
    </Card>
  );
}

/** Source and freshness note for the charts. */
export function SourceNote({ history }: { history: AirHistory | null }) {
  const cached = history?.source === 'cached';
  const saved = history ? new Date(history.fetchedAt) : null;
  const savedLabel =
    saved && !Number.isNaN(saved.getTime())
      ? saved.toLocaleString('en-IN', {
          day: 'numeric',
          month: 'short',
          hour: 'numeric',
          minute: '2-digit',
        })
      : null;
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 8,
        margin: '4px 4px 0',
      }}
    >
      <StatusChip kind={cached ? 'cached' : 'modelled'} />
      <p
        style={{
          margin: 0,
          fontFamily: FONT.text,
          fontSize: 12.5,
          lineHeight: 1.4,
          color: UI.label3,
          textWrap: 'pretty',
        }}
      >
        {cached && savedLabel ? `Saved copy from ${savedLabel}. ` : ''}
        Modelled · Open-Meteo. Estimates for a grid point, not a monitor
        reading.
      </p>
    </div>
  );
}

export function TrendsSkeleton({ label }: { label: string }) {
  return (
    <SkeletonRegion label={label}>
      <Card padding={18}>
        <Skeleton width={120} height={16} />
        <div style={{ display: 'flex', gap: 24, margin: '14px 0 12px' }}>
          <div>
            <Skeleton width={64} height={12} />
            <Skeleton width={80} height={28} style={{ marginTop: 8 }} />
          </div>
          <div>
            <Skeleton width={64} height={12} />
            <Skeleton width={80} height={28} style={{ marginTop: 8 }} />
          </div>
        </div>
        <Skeleton height={24} width={90} />
        <Skeleton
          height="auto"
          radius={12}
          style={{ aspectRatio: '340 / 188', marginTop: 8 }}
        />
        <Skeleton width={160} height={14} style={{ marginTop: 12 }} />
      </Card>
    </SkeletonRegion>
  );
}
