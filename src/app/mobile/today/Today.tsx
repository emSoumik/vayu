/** Today. One vertical scroll on the sky: place row, hour arc, the number and its level, a paragraph that follows the day, the day in a few large lines that turn the sky, then Cleanest, the chart and what is in the air. */
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { usePlaces } from '../../context/PlacesContext';
import { useI18n } from '../../i18n/useI18n';
import { ScreenScroll } from '../chrome/Ui';
import { releaseTodayScroll, trackTodayScroll } from '../chrome/skyScroll';
import { srOnly } from '../chrome/srOnly';
import { DUR, EASE, PAGE_X, SP } from '../theme';
import { FreshnessLine, FreshnessSheet } from './Freshness';
import { HourDial } from './HourDial';
import { NowPill } from './NowPill';
import { PlacePill } from './PlacePill';
import { PlaceSwitch } from './PlaceSwitch';
import { PullRefresh } from './PullRefresh';
import { StationCard } from './StationCard';
import { TodayHero } from './TodayHero';
import { DayStory } from './day/DayStory';
import { TodayBottom } from './sections/TodaySections';
import { useDayTelling } from './useDayTelling';
import { useNameHere } from './useNameHere';
import { useTodayAir } from './useTodayAir';
import { useTodaySky } from './useTodaySky';
import { useWarmPlaces } from './warmPlaces';

/** Set after the first Today mount of the app session: later visits rely on the tab wrapper's transition alone. */
let landed = false;

/** First-landing entrance: fade up, staggered by block. */
function Block({
  i,
  children,
  style,
}: {
  i: number;
  children: ReactNode;
  style?: CSSProperties;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce || landed ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DUR.section, ease: EASE, delay: i * DUR.stagger }}
      style={{ padding: `0 var(--vw-page-x, ${PAGE_X}px)`, ...style }}
    >
      {children}
    </motion.div>
  );
}

export function Today({
  onAqi,
  onOpenTrends,
  active = true,
}: {
  onAqi: (aqi: number | null) => void;
  onOpenTrends?: () => void;
  active?: boolean;
}) {
  const { s, lang } = useI18n();
  const { places, activePlace } = usePlaces();
  const air = useTodayAir({ active, onAqi });
  const telling = useDayTelling(air);
  const sky = useTodaySky(air, telling.plan);
  const [choosing, setChoosing] = useState(false);
  useNameHere();
  useWarmPlaces(places, air.id);
  useEffect(() => releaseTodayScroll, []);
  const [freshOpen, setFreshOpen] = useState(false);
  useEffect(() => {
    landed = true;
  }, []);
  return (
    <ScreenScroll onScroll={trackTodayScroll}>
      <h1 style={srOnly}>{s('tabToday')}</h1>
      <PullRefresh
        onRefresh={air.refresh}
        loading={air.loading}
        color={sky.text}
        label={s('refresh')}
        style={{
          ...sky.colours,
          maxWidth: 'var(--vw-content-max, 520px)',
          marginInline: 'auto',
        }}
      >
        {/* Compact, balanced sky hero: header with optional Now reset, resting hours-AQI row that morphs into the analog wheel only while swiping, and optically centred AQI figure. */}
        <div
          data-app-hero=""
          style={{
            minHeight: 'clamp(280px, 44cqh, 430px)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <Block
            i={0}
            style={{
              paddingTop: 'var(--vw-top)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: SP.md,
            }}
          >
            <PlacePill place={activePlace} onClick={() => setChoosing(true)} />
            <NowPill
              show={air.scrub != null}
              onClick={() => air.setScrub(null)}
            />
          </Block>

          <Block i={1} style={{ marginTop: SP.sm, padding: 0 }}>
            <HourDial
              slots={air.slots}
              nowHour={air.nowHour}
              selected={air.scrub ?? air.nowHour}
              onSelect={air.select}
              label={s('dayDialLabel')}
              measuredHour={
                telling.quiet && air.devAqi == null ? air.nowHour : null
              }
            />
          </Block>

          <Block
            i={2}
            style={{
              margin: 'auto 0',
              paddingTop: SP.lg,
              paddingBottom: SP.xs,
              paddingLeft: 0,
              paddingRight: 0,
            }}
          >
            <TodayHero air={air} />
          </Block>
        </div>

        <Block i={3} style={{ marginTop: SP.xl }}>
          <DayStory
            {...telling}
            aqi={air.nowAqi}
            nowHour={air.nowHour}
            scrub={air.scrub}
            place={air.place}
            playKey={`${air.id}:${telling.plan?.hours[0].t ?? 0}`}
            active={active && air.live}
            onLook={sky.setLook}
          />
          {/* When the data came, said quietly; it opens where every number comes from. */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              // Held while loading, so nothing below moves when it comes.
              minHeight: 44,
              // Both rows carry room for a finger, so what shows is about 20 px: close to the step from the paragraph to its line.
              marginTop: -SP.xs,
            }}
          >
            {air.reading && (
              <FreshnessLine
                fresh={air.fresh}
                onOpen={() => setFreshOpen(true)}
                refreshing={air.loading}
                active={active}
                plain
              />
            )}
          </div>
          {air.station && air.stationNow.aqi == null && (
            <StationCard station={air.station} />
          )}
        </Block>

        <Block i={4} style={{ marginTop: SP.xxxl, padding: 0 }}>
          <TodayBottom
            lang={lang}
            s={s}
            loading={!air.reading}
            pols={air.pols}
            series={air.seriesState}
            range={air.range}
            setRange={air.setRange}
            view={air.view}
            onScrubPoint={air.onScrubPoint}
            onMore={onOpenTrends}
          />
        </Block>
      </PullRefresh>

      <FreshnessSheet
        open={freshOpen}
        onClose={() => setFreshOpen(false)}
        fresh={air.fresh}
        onRefresh={air.refresh}
      />

      <PlaceSwitch open={choosing} onClose={() => setChoosing(false)} />
    </ScreenScroll>
  );
}
