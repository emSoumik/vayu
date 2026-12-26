/** Average, peak and lowest as three calm columns under the plot: a value with its band dot, and a one-line caption with the time in the place's zone. */
import { memo } from 'react';
import { useI18n, type Lang } from '../../../i18n/useI18n';
import type { SeriesView } from '../../../lib/air/airSeries';
import {
  INNER_FILL,
  SP,
  TYPE,
  COLORS,
  bodyStyle,
  displayStyle,
} from '../../theme';
import { RollingNumber, SwapText } from '../../chrome/Ui';
import { useCopy } from '../../copy';
import { CHART_COPY } from './copy';
import { bandColor } from './geometry';
import { hourText, weekdayShort } from './format';

function StatsImpl({
  view,
  lang,
  compact,
  scale = 1,
}: {
  view: SeriesView;
  lang: Lang;
  compact: boolean;
  scale?: number;
}) {
  const { s } = useI18n();
  const t = useCopy(CHART_COPY);
  const tz = view.timeZone;
  const when = (at: number) =>
    (view.range === '3d' ? weekdayShort(at, tz, lang) + ' ' : '') +
    hourText(at, tz, lang);
  const items = [
    { key: 'avg', value: view.average, caption: t('average') },
    {
      key: 'peak',
      value: view.peak?.aqi ?? null,
      caption: view.peak ? s('peak') + ' · ' + when(view.peak.t) : s('peak'),
    },
    {
      key: 'low',
      value: view.low?.aqi ?? null,
      caption: view.low ? t('low') + ' · ' + when(view.low.t) : t('low'),
    },
  ];
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
        columnGap: SP.md,
        marginTop: compact ? SP.md : SP.lg,
      }}
    >
      {items.map((it) => (
        <div key={it.key} style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <span
              aria-hidden="true"
              style={{
                width: 8,
                height: 8,
                borderRadius: 8,
                background: it.value == null ? INNER_FILL : bandColor(it.value),
                flexShrink: 0,
              }}
            />
            <RollingNumber
              value={it.value == null ? null : it.value * scale}
              style={{
                ...displayStyle(lang, compact ? 20 : 22),
                lineHeight: 1.1,
              }}
            />
          </div>
          <div
            style={{
              ...bodyStyle(lang, TYPE.micro + 1),
              color: COLORS.ink2,
              marginTop: 3,
              lineHeight: lang === 'en' ? 1.35 : 1.5,
            }}
          >
            <SwapText id={it.caption}>{it.caption}</SwapText>
          </div>
        </div>
      ))}
    </div>
  );
}

export const Stats = memo(StatsImpl);

export function StatsSkeleton({ compact }: { compact: boolean }) {
  const valH = Math.round((compact ? 20 : 22) * 1.1);
  const capH = Math.round((TYPE.micro + 1) * 1.35);
  return (
    <div
      aria-hidden="true"
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
        columnGap: SP.md,
        marginTop: compact ? SP.md : SP.lg,
      }}
    >
      {[0, 1, 2].map((k) => (
        <div key={k}>
          <div style={{ height: valH, display: 'flex', alignItems: 'center' }}>
            <div
              style={{
                height: compact ? 20 : 22,
                width: 54,
                borderRadius: 8,
                background: INNER_FILL,
              }}
            />
          </div>
          <div
            style={{
              height: capH,
              display: 'flex',
              alignItems: 'center',
              marginTop: 3,
            }}
          >
            <div
              style={{
                height: 12,
                width: 76,
                borderRadius: 6,
                background: INNER_FILL,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
