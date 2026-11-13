import { useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { BarChart3, Wind } from 'lucide-react';
import { useAirHistory, useAirQuality } from '../../hooks';
import { usePlaces } from '../../context/PlacesContext';
import type { AirHistory } from '../../lib/air';
import {
  Caption,
  Card,
  EASE,
  FONT,
  LargeTitle,
  Page,
  Reveal,
  SYS,
  Segmented,
  TEXT,
  UI,
  Value,
  useT,
} from '../ui';
import {
  aqiBarHue,
  formatHour12,
  lowOfDay,
  localDateStr,
  mean,
  peakOfDay,
  weekdayLong,
  weekdayShort,
  worstDay,
  bestDay,
} from '../lib/summary';
import {
  CountUp,
  ChartLegend,
  DayBars,
  HourlyChart,
} from '../components/charts';
import { StateCard } from '../components/Skeleton';
import { CardTitle, StatusChip } from '../components/StatusChip';
import {
  SourceNote,
  TrendsPollutants,
  TrendsSkeleton,
} from '../components/TrendsParts';

type Range = 'day' | 'week';

export function TrendsScreen() {
  const { t } = useT();
  const [range, setRange] = useState<Range>('day');
  const [attempt, setAttempt] = useState(0);

  return (
    <MotionConfig reducedMotion="user">
      <Page>
        <LargeTitle title="Trends" caption={t('रुझान', 'ಪ್ರವೃತ್ತಿಗಳು')} />
        <div style={{ padding: '0 0 16px' }}>
          <Segmented
            full
            label="Range"
            value={range}
            onChange={setRange}
            options={[
              { id: 'day', label: 'Day' },
              { id: 'week', label: 'Week' },
            ]}
          />
        </div>
        <TrendsBody
          key={attempt}
          range={range}
          onRetry={() => setAttempt((a) => a + 1)}
        />
      </Page>
    </MotionConfig>
  );
}

/** Owns the data requests so a retry can remount it and run them again. */
function TrendsBody({ range, onRetry }: { range: Range; onRetry: () => void }) {
  const { activePlace } = usePlaces();
  const { latitude, longitude, name, id } = activePlace;
  const location = useMemo(
    () => ({ id, name, latitude, longitude }),
    [id, name, latitude, longitude],
  );
  const history = useAirHistory(location);
  const { reading } = useAirQuality(location);
  const data = history.status === 'available' ? history.history : null;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={range}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.3, ease: EASE }}
        style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
      >
        {history.status === 'loading' && (
          <TrendsSkeleton
            label={
              range === 'day'
                ? 'Loading today’s air quality'
                : 'Loading the weekly air quality'
            }
          />
        )}
        {history.status === 'error' && (
          <StateCard
            kind="error"
            title="Trends unavailable"
            body={`${history.message} Charts need the 7-day model history. Check your connection and try again.`}
            actionLabel="Try again"
            onAction={onRetry}
          />
        )}
        {data &&
          (range === 'day' ? (
            <DayCard history={data} />
          ) : (
            <WeekCards history={data} />
          ))}
        {range === 'day' && <TrendsPollutants reading={reading} />}
        {history.status !== 'loading' && <SourceNote history={data} />}
      </motion.div>
    </AnimatePresence>
  );
}

const statLabel = {
  fontFamily: FONT.text,
  fontSize: 12,
  color: UI.label2,
  textTransform: 'uppercase',
  letterSpacing: '0.02em',
} as const;

function DayCard({ history }: { history: AirHistory }) {
  const { t } = useT();
  const now = new Date();
  const peak = peakOfDay(history.today, now);
  const low = lowOfDay(history.today);
  const isToday = history.today[0]?.time.slice(0, 10) === localDateStr(now);
  const nowHour = isToday ? now.getHours() : null;
  const hasAhead =
    isToday &&
    history.today.some(
      (p) =>
        p.usAqi != null && Number(p.time.slice(11, 13)) > (nowHour as number),
    );

  if (!peak)
    return (
      <StateCard
        kind="empty"
        title="No hourly readings"
        body="The model returned no AQI values for today at this location."
      />
    );

  return (
    <Card padding={18}>
      <CardTitle
        icon={<Wind size={17} strokeWidth={2.2} />}
        title="AQI Today"
        hue={aqiBarHue(peak.aqi)}
        meta={<span style={{ fontSize: 13 }}>{t('आज', 'ಇಂದು')}</span>}
      />
      <div style={{ display: 'flex', gap: 28, margin: '12px 0 8px' }}>
        <div>
          <div style={statLabel}>
            {peak.tense === 'past' ? 'Peak AQI' : 'Modelled peak'}
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              gap: 6,
              flexWrap: 'wrap',
            }}
          >
            <Value
              value={<CountUp value={peak.aqi} />}
              size={28}
              color={TEXT[aqiBarHue(peak.aqi)]}
            />
            <Caption size={13}>around {formatHour12(peak.hour)}</Caption>
          </div>
        </div>
        {low && (
          <div>
            <div style={statLabel}>Lowest</div>
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                gap: 6,
                flexWrap: 'wrap',
              }}
            >
              <Value
                value={<CountUp value={low.aqi} />}
                size={28}
                color={TEXT[aqiBarHue(low.aqi)]}
              />
              <Caption size={13}>around {formatHour12(low.hour)}</Caption>
            </div>
          </div>
        )}
      </div>
      <HourlyChart
        points={history.today}
        nowHour={nowHour}
        peakHour={peak.hour}
        label={`Hourly US AQI for today. Peak ${peak.aqi} around ${formatHour12(peak.hour)}`}
      />
      <div style={{ marginTop: 10 }}>
        <ChartLegend
          items={[
            {
              color: SYS.orange,
              label: hasAhead ? 'Earlier today' : 'Hourly AQI',
              kind: 'line',
            },
            ...(hasAhead
              ? [
                  {
                    color: SYS.orange,
                    label: 'Modelled ahead',
                    kind: 'dash' as const,
                  },
                ]
              : []),
          ]}
        />
      </div>
    </Card>
  );
}

function WeekCards({ history }: { history: AirHistory }) {
  const { days } = history;
  const [picked, setPicked] = useState<number | null>(null);
  const rated = days.filter((d) => d.meanAqi != null);

  if (rated.length < 1)
    return (
      <StateCard
        kind="empty"
        title="No daily data"
        body="The model history has no rated days for this location yet."
      />
    );

  const selected = Math.min(picked ?? days.length - 1, days.length - 1);
  const d = days[selected];
  const avg = Math.round(mean(rated.map((x) => x.meanAqi as number)) as number);
  const best = bestDay(days);
  const worst = worstDay(days);
  const over100 = rated.filter((x) => (x.meanAqi as number) > 100).length;

  return (
    <>
      <Card padding={18}>
        <CardTitle
          icon={<BarChart3 size={17} strokeWidth={2.2} />}
          title="Daily AQI"
          hue={aqiBarHue(avg)}
          meta={
            <StatusChip
              kind={history.source === 'cached' ? 'cached' : 'modelled'}
            />
          }
        />
        <div style={{ margin: '12px 0 2px' }}>
          <span style={statLabel}>Average of {rated.length} days</span>
        </div>
        <Value value={<CountUp value={avg} />} unit="AQI" size={34} />
        <div
          aria-live="polite"
          style={{
            margin: '12px 0 14px',
            minHeight: 40,
            fontFamily: FONT.text,
            fontSize: 14,
            color: UI.label2,
            fontVariantNumeric: 'tabular-nums',
            lineHeight: 1.4,
          }}
        >
          <b style={{ color: UI.label, fontWeight: 600 }}>
            {weekdayLong(d.date)}
          </b>
          {d.meanAqi != null ? (
            <>
              {' · '}mean {d.meanAqi}
              {d.maxAqi != null && d.peakHour != null
                ? `, max ${d.maxAqi} around ${formatHour12(d.peakHour)}`
                : ''}
            </>
          ) : (
            ' · no data'
          )}
        </div>
        <DayBars days={days} selected={selected} onSelect={setPicked} />
        <div style={{ marginTop: 12 }}>
          <ChartLegend
            items={[
              { color: SYS.orange, label: 'Daily mean', kind: 'bar' },
              { color: UI.label, label: 'Daily max', kind: 'tick' },
            ]}
          />
        </div>
      </Card>

      <Reveal>
        <Card padding={0}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0,1fr))',
            }}
          >
            {[
              best && {
                v: `${best.day.meanAqi}`,
                u: 'AQI',
                l: `Cleanest · ${weekdayShort(best.day.date)}`,
                c: TEXT[aqiBarHue(best.day.meanAqi as number)],
              },
              worst && {
                v: `${worst.day.maxAqi}`,
                u: 'AQI',
                l: `Highest max · ${weekdayShort(worst.day.date)}`,
                c: TEXT[aqiBarHue(worst.day.maxAqi as number)],
              },
              {
                v: `${over100}`,
                u: `/${rated.length}`,
                l: 'Days mean over 100',
                c: over100 ? TEXT.orange : TEXT.green,
              },
            ]
              .filter(
                (s): s is { v: string; u: string; l: string; c: string } => !!s,
              )
              .map((s, i) => (
                <div
                  key={s.l}
                  style={{
                    padding: '16px 14px',
                    borderLeft: i ? `1px solid ${UI.sep}` : 'none',
                    minWidth: 0,
                  }}
                >
                  <Value value={s.v} unit={s.u} size={24} color={s.c} />
                  <div style={{ marginTop: 4 }}>
                    <Caption size={12.5}>{s.l}</Caption>
                  </div>
                </div>
              ))}
          </div>
        </Card>
      </Reveal>
    </>
  );
}
