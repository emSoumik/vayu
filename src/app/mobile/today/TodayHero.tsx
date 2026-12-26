/** The number for now or the hour being looked at, where it stands on the scale, and its level in words. */
import { useI18n } from '../../i18n/useI18n';
import { BandPill } from '../chrome/BandPill';
import { AqiScale, RollingNumber } from '../chrome/Ui';
import { useCopy } from '../copy';
import { PAGE_X, SP, TYPE, bandIndex, bodyStyle, displayStyle } from '../theme';
import { STATION_COPY } from './stationText';
import type { TodayAir } from './useTodayAir';

export function TodayHero({
  air: { shown, scrub, live, band, station, stationNow, devAqi },
}: {
  air: TodayAir;
}) {
  const { s, lang } = useI18n();
  const st = useCopy(STATION_COPY);
  // A leading station makes the number a 24-hour average: say so. India's own figure and the model's PM2.5 for this hour are in the sheet behind the line.
  const official =
    station && stationNow.aqi != null && devAqi == null ? station : null;
  return (
    <div
      style={{
        padding: `0 var(--vw-page-x, ${PAGE_X}px)`,
        textAlign: 'center',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'center', minHeight: 96 }}>
        <RollingNumber
          fast={scrub != null}
          value={live || scrub != null ? shown : null}
          ariaLabel={
            shown != null ? `AQI ${Math.round(shown)}` : s('airNoValue')
          }
          style={{
            ...displayStyle(lang, 100, 500),
            fontSize: 'clamp(72px, min(25cqi, 12.5cqh), 106px)',
            color: 'var(--sky-text)',
            textShadow: 'var(--sky-glow)',
            transition: 'color 400ms cubic-bezier(0.23,1,0.32,1)',
          }}
        />
      </div>
      <div
        style={{
          ...bodyStyle(lang, TYPE.caption),
          fontWeight: 600,
          letterSpacing: '0.14em',
          color: 'var(--sky-text)',
          textShadow: 'var(--sky-shadow)',
          opacity: 0.92,
          transition: 'color 400ms cubic-bezier(0.23,1,0.32,1)',
          marginTop: 6,
        }}
      >
        {official && scrub == null ? st('usDayAverage') : 'AQI'}
      </div>
      <AqiScale
        compact
        aqi={live || scrub != null ? shown : null}
        label={
          shown != null && band
            ? `AQI ${Math.round(shown)} of 500, ${s(band.label)}`
            : s('airNoValue')
        }
        style={{ marginTop: SP.md }}
      />
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          marginTop: SP.sm,
          minHeight: 36,
        }}
      >
        {(live || scrub != null) && band && (
          <BandPill band={bandIndex(shown)} label={s(band.label)} />
        )}
      </div>
    </div>
  );
}
