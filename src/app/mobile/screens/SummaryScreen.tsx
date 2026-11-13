import { useMemo, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { Wind, User } from 'lucide-react';
import { useAirQuality } from '../../hooks';
import { usePlaces } from '../../context/PlacesContext';
import type { AirReading } from '../../components/now/airReading';
import {
  AqiScale,
  Caption,
  Card,
  FONT,
  LargeTitle,
  Page,
  Reveal,
  Ring,
  SYS,
  TEXT,
  UI,
  Value,
  rgba,
  useT,
} from '../ui';
import {
  areaName,
  aqiBand,
  comfortBand,
  comfortFromAqi,
  provenanceOf,
} from '../lib/summary';
import { CountUp } from '../components/charts';
import { Skeleton, SkeletonRegion } from '../components/Skeleton';
import { CardTitle, StatusChip } from '../components/StatusChip';
import {
  PollutantsRow,
  RefreshButton,
  ScaleTicks,
} from '../components/SummaryParts';
import { SummaryHistory } from '../components/SummaryHistory';

export function SummaryScreen({
  onProfile,
  onTrends,
}: {
  onProfile?: () => void;
  onTrends?: () => void;
}) {
  const { activePlace } = usePlaces();
  const { latitude, longitude, name, id, area } = activePlace;
  const location = useMemo(
    () => ({ id, name, latitude, longitude }),
    [id, name, latitude, longitude],
  );
  const { reading, loading, refresh } = useAirQuality(location);
  const [attempt, setAttempt] = useState(0);
  const { t, k } = useT();

  const place = areaName(area);
  const today = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });
  const aqi = reading?.aqi ?? null;
  const band = aqi != null ? aqiBand(aqi) : null;

  return (
    <MotionConfig reducedMotion="user">
      <Page wash={band ? SYS[band.hue] : SYS.mint}>
        <LargeTitle
          title="Summary"
          caption={today}
          trailing={
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 0,
                marginBottom: -2,
              }}
            >
              <RefreshButton
                loading={loading}
                onClick={refresh}
                label={loading ? 'Refreshing air data' : 'Refresh air data'}
              />
              <button
                type="button"
                onClick={onProfile}
                aria-label="Open profile"
                className="transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.96]"
                style={{
                  width: 44,
                  height: 44,
                  padding: 0,
                  border: 'none',
                  background: 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  touchAction: 'manipulation',
                }}
              >
                <span
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 999,
                    background: `linear-gradient(145deg, ${SYS.mint}, ${SYS.pink})`,
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: `0 0 0 1.5px ${rgba(SYS.gold, 0.7)}, 0 4px 12px rgba(227,25,126,0.25)`,
                  }}
                >
                  <User size={19} strokeWidth={2.2} />
                </span>
              </button>
            </div>
          }
        />

        {!reading ? (
          <SummarySkeleton />
        ) : (
          <>
            <Reveal>
              <ComfortCard reading={reading} place={place} />
            </Reveal>

            <div style={{ height: 12 }} />
            <Reveal delay={0.04}>
              <Card
                onClick={onTrends}
                label={
                  aqi != null
                    ? `Air quality in ${place}: AQI ${aqi}, ${reading.category}, ${reading.updatedLabel}. Open trends.`
                    : `Air quality in ${place}: no current value. ${reading.updatedLabel}. Open trends.`
                }
                padding={18}
              >
                <CardTitle
                  icon={<Wind size={17} strokeWidth={2.2} />}
                  title="Air Quality"
                  hue={band?.hue ?? 'mint'}
                  chevron
                  meta={
                    <>
                      <span
                        style={{
                          maxWidth: 96,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {place}
                      </span>
                      <StatusChip kind={provenanceOf(reading)} />
                    </>
                  }
                />
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    gap: 12,
                    marginTop: 12,
                  }}
                >
                  <Value
                    value={aqi != null ? <CountUp value={aqi} /> : '—'}
                    unit="AQI"
                    size={40}
                  />
                  {band && (
                    <span
                      style={{
                        textAlign: 'right',
                        minWidth: 0,
                        textWrap: 'balance',
                      }}
                    >
                      <span
                        style={{
                          display: 'block',
                          fontFamily: FONT.text,
                          fontSize: 17,
                          fontWeight: 600,
                          color: TEXT[band.hue],
                          lineHeight: 1.2,
                        }}
                      >
                        {band.en}
                      </span>
                      <span
                        style={{
                          display: 'block',
                          fontFamily: FONT.text,
                          fontSize: 15,
                          color: UI.label2,
                          lineHeight: 1.25,
                        }}
                      >
                        {k ? band.kn : band.hi}
                      </span>
                    </span>
                  )}
                </div>
                {aqi != null && (
                  <div style={{ marginTop: 14 }}>
                    <AqiScale aqi={aqi} />
                    <ScaleTicks />
                  </div>
                )}
                <div
                  style={{
                    fontFamily: FONT.text,
                    fontSize: 13,
                    marginTop: 10,
                    color: reading.state === 'fresh' ? UI.label2 : TEXT.orange,
                    fontWeight: reading.state === 'fresh' ? 400 : 600,
                  }}
                  title={reading.source}
                >
                  {reading.updatedLabel}
                </div>
                <div
                  style={{ height: 1, background: UI.sep, margin: '14px 0' }}
                />
                <PollutantsRow pollutants={reading.pollutants} />
              </Card>
            </Reveal>
          </>
        )}

        <SummaryHistory
          key={attempt}
          location={location}
          reading={reading}
          onTrends={onTrends}
          onRetry={() => setAttempt((a) => a + 1)}
        />

        <p
          style={{
            margin: '22px 4px 0',
            fontFamily: FONT.text,
            fontSize: 12.5,
            lineHeight: 1.4,
            color: UI.label3,
            textWrap: 'pretty',
          }}
        >
          {t('वायु डेटा', 'ವಾಯು ಡೇಟಾ')} · {footnote(reading, place)} Sample tiles
          are illustrative.
        </p>
      </Page>
    </MotionConfig>
  );
}

function footnote(reading: AirReading | null, place: string): string {
  const kind = reading ? provenanceOf(reading) : 'modelled';
  if (kind === 'demo') return 'Demo fixture, not a live reading.';
  if (kind === 'offline')
    return `Offline: last saved model result for a point near ${place}.`;
  if (kind === 'cached')
    return `Cached model result from Open-Meteo for a point near ${place}.`;
  return `Modelled by Open-Meteo for a point near ${place}; not a monitor reading.`;
}

function ComfortCard({
  reading,
  place,
}: {
  reading: AirReading;
  place: string;
}) {
  const { t, k } = useT();
  const comfort = comfortFromAqi(reading.aqi);
  const band = comfort != null ? comfortBand(comfort) : null;
  const kind = provenanceOf(reading);
  return (
    <Card
      label={
        comfort != null
          ? `Air comfort ${comfort} of 100, derived from AQI ${reading.aqi}`
          : 'Air comfort unavailable'
      }
      padding={18}
    >
      <CardTitle
        icon={<Wind size={17} strokeWidth={2.2} />}
        title="Air Comfort"
        hue="mint"
        meta={
          <>
            <StatusChip kind="derived" />
            {kind !== 'modelled' && <StatusChip kind={kind} />}
          </>
        }
      />
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 20,
          marginTop: 14,
        }}
      >
        <Ring
          value={comfort ?? 0}
          size={124}
          stroke={15}
          from={SYS.mint}
          to={SYS.green}
        >
          <Value
            value={comfort != null ? <CountUp value={comfort} /> : '—'}
            size={36}
          />
          <Caption size={12}>of 100</Caption>
        </Ring>
        <div style={{ minWidth: 0 }}>
          {band ? (
            <>
              <div
                style={{
                  fontFamily: FONT.display,
                  fontSize: 26,
                  fontWeight: 700,
                  color: UI.label,
                  lineHeight: 1.1,
                }}
              >
                {band.en}
              </div>
              <div
                style={{
                  fontFamily: FONT.text,
                  fontSize: 15,
                  color: TEXT[band.hue],
                  fontWeight: 600,
                  marginTop: 2,
                }}
              >
                {k ? band.kn : band.hi}
              </div>
            </>
          ) : (
            <div
              style={{
                fontFamily: FONT.display,
                fontSize: 22,
                fontWeight: 700,
                color: UI.label2,
                lineHeight: 1.1,
              }}
            >
              {t('कोई मान नहीं', 'ಮೌಲ್ಯವಿಲ್ಲ')}
            </div>
          )}
          <p
            style={{
              margin: '8px 0 0',
              fontFamily: FONT.text,
              fontSize: 15,
              lineHeight: 1.38,
              color: UI.label2,
              textWrap: 'pretty',
            }}
          >
            {comfort != null
              ? `Worked out from US AQI ${reading.aqi} near ${place}. It describes the air, not your body.`
              : `No AQI value for ${place} right now, so there is nothing to work out.`}
          </p>
        </div>
      </div>
    </Card>
  );
}

function SummarySkeleton() {
  return (
    <SkeletonRegion label="Loading air quality">
      <Card padding={18}>
        <Skeleton width={130} height={16} />
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 20,
            marginTop: 14,
          }}
        >
          <Skeleton width={124} height={124} radius={999} />
          <div style={{ flex: 1 }}>
            <Skeleton width="60%" height={26} />
            <Skeleton width="40%" height={16} style={{ marginTop: 8 }} />
            <Skeleton height={14} style={{ marginTop: 14 }} />
            <Skeleton width="85%" height={14} style={{ marginTop: 6 }} />
          </div>
        </div>
      </Card>
      <div style={{ height: 12 }} />
      <Card padding={18}>
        <Skeleton width={120} height={16} />
        <Skeleton width={110} height={40} style={{ marginTop: 12 }} />
        <Skeleton height={8} radius={999} style={{ marginTop: 14 }} />
        <Skeleton height={11} style={{ marginTop: 8 }} />
        <Skeleton height={60} radius={10} style={{ marginTop: 28 }} />
      </Card>
    </SkeletonRegion>
  );
}
