import { Activity, Gauge, Leaf, Sparkles, Wind } from 'lucide-react';
import { useAirHistory } from '../../hooks';
import type { AirHistory, AirLocation } from '../../lib/air';
import type { AirReading } from '../../components/now/airReading';
import {
  Card,
  FONT,
  Reveal,
  SYS,
  SectionHeader,
  TEXT,
  UI,
  scoreHue,
  useT,
} from '../ui';
import {
  airScoreFromDays,
  aqiBarHue,
  bestDay,
  bucketHours,
  dailyScores,
  firstFutureBucket,
  formatHour12,
  lowOfDay,
  peakLabel,
  peakOfDay,
  provenanceOf,
  weekdayShort,
} from '../lib/summary';
import { CountUp, MiniBars } from './charts';
import { Skeleton, SkeletonRegion, StateCard } from './Skeleton';
import { CardTitle, StatusChip, type ChipKind } from './StatusChip';
import { PinnedTile } from './SummaryParts';

const SAMPLE_BREATH = [16, 17, 15, 19, 17, 15, 14];
const SAMPLE_LUNG = [30, 34, 28, 40, 31, 26, 22];

const bodyText = {
  margin: '0 0 14px',
  fontFamily: FONT.text,
  fontSize: 15,
  lineHeight: 1.4,
  color: UI.label2,
  textWrap: 'pretty',
} as const;
const headline = {
  fontFamily: FONT.display,
  fontSize: 20,
  fontWeight: 700,
  lineHeight: 1.25,
  color: UI.label,
  margin: '10px 0 4px',
  textWrap: 'balance',
} as const;

/** Pinned grid + highlights. Owns the history request so a retry can remount just this part. */
export function SummaryHistory({
  location,
  reading,
  onTrends,
  onRetry,
}: {
  location: AirLocation;
  reading: AirReading | null;
  onTrends?: () => void;
  onRetry: () => void;
}) {
  const { t } = useT();
  const history = useAirHistory(location);
  const available = history.status === 'available' ? history.history : null;
  const histChip: ChipKind =
    available?.source === 'cached' ? 'cached' : 'modelled';

  // PM2.5 (current model value) is real even while history is still loading.
  const pm = reading?.pollutants.find((p) => p.id === 'pm25');
  const pmValue = pm?.value;
  const pmOk = typeof pmValue === 'number' && Number.isFinite(pmValue);
  const pmSeries = available
    ? available.today.map((p) => p.pm25).filter((v): v is number => v != null)
    : [];
  const pmChip: ChipKind | undefined = reading
    ? provenanceOf(reading)
    : undefined;

  const score = available ? airScoreFromDays(available.days) : null;
  const scores = available ? dailyScores(available.days) : [];

  return (
    <>
      <SectionHeader title="Pinned" action="Show All" onAction={onTrends} />
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0,1fr))',
          gap: 12,
        }}
      >
        <Reveal>
          <PinnedTile
            title="Air Score"
            local={t('वायु स्कोर', 'ವಾಯು ಸ್ಕೋರ್')}
            hue={score ? scoreHue(score.score) : 'green'}
            icon={<Leaf size={15} strokeWidth={2.3} />}
            value={score ? <CountUp value={score.score} /> : '—'}
            unit={score ? 'pts' : undefined}
            note={
              score
                ? `7-day mean AQI ${score.meanAqi}`
                : history.status === 'error'
                  ? 'History unavailable'
                  : 'No data'
            }
            data={scores}
            chip="derived"
            loading={history.status === 'loading'}
            label={
              score
                ? `Air score ${score.score} of 100, derived from the 7-day mean AQI of ${score.meanAqi}. Open trends.`
                : 'Air score unavailable'
            }
            onClick={onTrends}
          />
        </Reveal>
        <Reveal delay={0.04}>
          <PinnedTile
            title="PM2.5"
            local={t('सूक्ष्म कण', 'ಸೂಕ್ಷ್ಮ ಕಣಗಳು')}
            hue="teal"
            icon={<Wind size={15} strokeWidth={2.3} />}
            value={pmOk ? <CountUp value={Math.round(pmValue)} /> : '—'}
            unit={pmOk ? 'µg/m³' : undefined}
            note={pm ? `guide ${pm.guide}` : ''}
            data={pmSeries}
            chip={pmChip}
            loading={!reading}
            label={
              pmOk
                ? `PM2.5 ${Math.round(pmValue)} micrograms per cubic metre, ${pmChip}. Open trends.`
                : 'PM2.5 unavailable'
            }
            onClick={onTrends}
          />
        </Reveal>
        <Reveal delay={0.08}>
          <PinnedTile
            title="Breath Rate"
            local={t('श्वास दर', 'ಉಸಿರಾಟ ದರ')}
            hue="pink"
            icon={<Activity size={15} strokeWidth={2.3} />}
            value="14"
            unit="rpm"
            valueColor={UI.label2}
            note="No sensor yet"
            data={SAMPLE_BREATH}
            chip="sample"
            muted
            label="Breath rate, sample value 14 breaths per minute. Illustrative, no sensor connected."
          />
        </Reveal>
        <Reveal delay={0.12}>
          <PinnedTile
            title="Lung Load"
            local={t('फेफड़े का भार', 'ಶ್ವಾಸಕೋಶ ಭಾರ')}
            hue="orange"
            icon={<Gauge size={15} strokeWidth={2.3} />}
            value="22"
            unit="%"
            valueColor={UI.label2}
            note="No sensor yet"
            data={SAMPLE_LUNG}
            chip="sample"
            muted
            label="Lung load, sample value 22 percent. Illustrative, no sensor connected."
          />
        </Reveal>
      </div>

      <SectionHeader title="Highlights" />
      {history.status === 'loading' && <HighlightSkeletons />}
      {history.status === 'error' && (
        <StateCard
          kind="error"
          title="Air history unavailable"
          body="Daily highlights need the 7-day model history, and it could not be loaded. Check your connection and try again."
          actionLabel="Try again"
          onAction={onRetry}
        />
      )}
      {available && (
        <Highlights history={available} chip={histChip} onTrends={onTrends} />
      )}
    </>
  );
}

function HighlightSkeletons() {
  return (
    <SkeletonRegion label="Loading highlights">
      {[0, 1].map((i) => (
        <div key={i} style={{ marginTop: i ? 12 : 0 }}>
          <Card padding={18}>
            <Skeleton width={110} height={16} />
            <Skeleton width="80%" height={22} style={{ marginTop: 14 }} />
            <Skeleton width="95%" height={14} style={{ marginTop: 10 }} />
            <Skeleton height={64} radius={10} style={{ marginTop: 14 }} />
          </Card>
        </div>
      ))}
    </SkeletonRegion>
  );
}

function Highlights({
  history,
  chip,
  onTrends,
}: {
  history: AirHistory;
  chip: ChipKind;
  onTrends?: () => void;
}) {
  const now = new Date();
  const peak = peakOfDay(history.today, now);
  const low = lowOfDay(history.today);
  const best =
    history.days.filter((d) => d.meanAqi != null).length >= 2
      ? bestDay(history.days)
      : null;
  const futureFrom = firstFutureBucket(history.today, now);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Reveal>
        {peak ? (
          <Card
            onClick={onTrends}
            label={`Highlight: ${peakLabel(peak)} Open trends.`}
            padding={18}
          >
            <CardTitle
              icon={<Sparkles size={16} strokeWidth={2.2} />}
              title="Air Quality"
              hue={aqiBarHue(peak.aqi)}
              meta={<StatusChip kind={chip} />}
              chevron
            />
            <div style={headline}>{peakLabel(peak)}</div>
            <p style={bodyText}>
              {low
                ? `Cleanest hour: AQI ${low.aqi} around ${formatHour12(low.hour)}. `
                : ''}
              {futureFrom != null
                ? 'Outlined bars are hours the model has not reached yet.'
                : 'Bars show the highest AQI in each 3-hour block.'}
            </p>
            <MiniBars
              data={bucketHours(history.today)}
              highlight={Math.floor(peak.hour / 3)}
              futureFrom={futureFrom}
              hueOf={(v) => SYS[aqiBarHue(v)]}
            />
          </Card>
        ) : (
          <StateCard
            kind="empty"
            title="No hourly readings yet"
            body="The model has no AQI values for today at this location."
          />
        )}
      </Reveal>
      <Reveal>
        {best ? (
          <Card
            onClick={onTrends}
            label={`Highlight: ${best.weekday} had the cleanest air this week. Open trends.`}
            padding={18}
          >
            <CardTitle
              icon={<Sparkles size={16} strokeWidth={2.2} />}
              title="Cleanest Day"
              hue="green"
              meta={<StatusChip kind={chip} />}
              chevron
            />
            <div style={headline}>{best.weekday} had the cleanest air.</div>
            <p style={bodyText}>
              <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                Mean AQI{' '}
                <b
                  style={{
                    color: TEXT[aqiBarHue(best.day.meanAqi as number)],
                    fontWeight: 600,
                  }}
                >
                  {best.day.meanAqi}
                </b>
                {best.day.maxAqi != null ? `, peak ${best.day.maxAqi}` : ''}
              </span>
              . Lowest daily mean of the last {history.days.length} days.
            </p>
            <MiniBars
              data={history.days.map((d) => ({
                value: d.meanAqi,
                label: weekdayShort(d.date),
              }))}
              highlight={best.index}
              hueOf={(v) => SYS[aqiBarHue(v)]}
            />
          </Card>
        ) : (
          <StateCard
            kind="empty"
            title="Not enough days yet"
            body="A cleanest-day comparison needs at least two days of model history."
          />
        )}
      </Reveal>
    </div>
  );
}
