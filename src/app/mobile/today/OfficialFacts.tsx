/** Two figures side by side while a station leads: CPCB's own 24-hour India AQI, and the model's PM2.5 for this hour. */
import type { Lang } from '../../i18n/strings';
import { indiaBand } from '../../lib/air/cpcb';
import { useCopy } from '../copy';
import { PAGE_X, SP, TYPE, COLORS, bodyStyle } from '../theme';
import { STATION_COPY, bandText } from './stationText';

export function OfficialFacts({
  india,
  pmNow,
  lang,
  hidden,
}: {
  /** Keeps its space while another hour is shown, so nothing below jumps. */
  hidden: boolean;
  india: number;
  pmNow: number | null;
  lang: Lang;
}) {
  const t = useCopy(STATION_COPY);
  const figures = [
    [
      t('india', { n: india }),
      t('dayAverage', { band: bandText(indiaBand(india), t) }),
    ],
    ...(pmNow == null
      ? []
      : [[t('pmNow', { n: Math.round(pmNow) }), t('pmUnit')]]),
  ];
  return (
    <div
      style={{
        display: 'flex',
        gap: SP.lg,
        padding: `0 var(--vw-page-x, ${PAGE_X}px)`,
        marginBottom: SP.lg,
        visibility: hidden ? 'hidden' : 'visible',
      }}
    >
      {figures.map(([value, note]) => (
        <div key={note} style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              ...bodyStyle(lang, TYPE.bodyL),
              fontWeight: 600,
              color: COLORS.ink,
            }}
          >
            {value}
          </div>
          <div style={{ ...bodyStyle(lang, TYPE.caption), color: COLORS.ink2 }}>
            {note}
          </div>
        </div>
      ))}
    </div>
  );
}
