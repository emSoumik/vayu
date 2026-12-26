/** What appears while the chart is held: a hairline + dot that snap to the hour, and the floating readout with the why. */
import { useRef } from 'react';
import {
  AnimatePresence,
  motion,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { useI18n, type Lang } from '../../../i18n/useI18n';
import type { SeriesPoint, SeriesView } from '../../../lib/air/airSeries';
import { bandForAqi } from '../../../lib/air/airSeries';
import {
  BODY_FAMILY,
  EASE,
  TYPE,
  COLORS,
  bodyStyle,
  displayStyle,
} from '../../theme';
import { RollingNumber } from '../../chrome/Ui';
import { useCopy } from '../../copy';
import { CHART_COPY } from './copy';
import { TOP, type PlotLayout } from './layout';
import { metricScale, type Metric } from './metric';
import { bandColor, bandInk, clamp, curveYAt } from './geometry';
import {
  BAND_KEYS,
  hourText,
  isTodayInLayout,
  ratioText,
  weekdayShort,
  POLLUTANT_LABEL,
} from './format';

/** Vertical hairline from the readout down through the ribbon, and a dot riding the drawn line: both follow the finger exactly. */
export function ScrubLayer({
  L,
  view,
  idx,
  x,
}: {
  L: PlotLayout;
  view: SeriesView;
  idx: number | null;
  x: MotionValue<number>;
}) {
  const last = useRef(0);
  if (idx != null) last.current = idx;
  const i = Math.min(last.current, L.xs.length - 1);
  const y = L.ys[i];
  const aqi = view.points[i]?.aqi ?? null;
  const open = idx != null;
  const cy = useTransform(x, (px) => curveYAt(L.segs, px) ?? y ?? 0);
  const onCurve = useTransform(x, (px) =>
    curveYAt(L.segs, px) != null || y != null ? 1 : 0,
  );
  return (
    <svg
      width={L.W}
      height={L.svgH}
      aria-hidden="true"
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        pointerEvents: 'none',
        overflow: 'visible',
      }}
    >
      <motion.g
        style={{ x }}
        animate={{ opacity: open ? 1 : 0 }}
        initial={false}
        transition={{ duration: open ? 0.12 : 0.14, ease: EASE }}
      >
        <line
          x1={0}
          x2={0}
          y1={TOP - 8}
          y2={L.baseY + 4}
          stroke={COLORS.ink}
          strokeOpacity={aqi == null ? 0.3 : 0.42}
          strokeDasharray={aqi == null ? '2 4' : undefined}
          strokeLinecap="round"
        />
        {aqi != null && (
          <motion.circle
            cx={0}
            cy={cy}
            r={6.5}
            fill={bandInk(aqi)}
            stroke="#fff"
            strokeWidth={3}
            style={{
              opacity: onCurve,
              filter: 'drop-shadow(0 1px 3px rgba(16,22,43,0.28))',
            }}
          />
        )}
      </motion.g>
    </svg>
  );
}

/** "Today 10 pm" for hours of the current local day, "Wed 10 pm" for the rest (zone of the place). */
function whenLabel(
  p: SeriesPoint,
  L: PlotLayout,
  view: SeriesView,
  lang: Lang,
  today: string,
) {
  const day = isTodayInLayout(p.t, L, view)
    ? today
    : weekdayShort(p.t, view.timeZone, lang);
  return day + ' ' + hourText(p.t, view.timeZone, lang);
}

const READOUT_W = 296;

export function Readout({
  metric = 'aqi',
  L,
  view,
  idx,
  reduce,
  lang,
  x,
}: {
  metric?: Metric;
  L: PlotLayout;
  view: SeriesView;
  idx: number | null;
  reduce: boolean;
  lang: Lang;
  x: MotionValue<number>;
}) {
  const { s } = useI18n();
  const t = useCopy(CHART_COPY);
  const last = useRef(0);
  if (idx != null) last.current = idx;
  const i = Math.min(last.current, view.points.length - 1);
  const p = view.points[i];
  const rw = Math.min(READOUT_W, L.W);
  const left = useTransform(x, (px) => clamp(px - rw / 2, 0, L.W - rw));
  if (!p) return null;

  const aqi = p.aqi;
  const band = aqi == null ? null : bandForAqi(aqi);
  const driver = p.driver;
  const value = driver ? p[driver.id] : null;
  const guide =
    driver == null
      ? null
      : driver.ratio >= 1
        ? t('overGuide', { x: ratioText(driver.ratio) })
        : t('underGuide', { x: Math.max(1, Math.round(driver.ratio * 100)) });
  const tag =
    p.kind === 'forecast' ? t('forecast') : p.kind === 'now' ? s('now') : null;

  return (
    <AnimatePresence>
      {idx != null && (
        <motion.div
          key="readout"
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            top: TOP - 2,
            width: rw,
            x: left,
            y: '-100%',
            pointerEvents: 'none',
            zIndex: 4,
            willChange: 'transform',
          }}
        >
          <motion.div
            initial={
              reduce ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.97 }
            }
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              transition: { duration: 0.18, ease: EASE },
            }}
            exit={{ opacity: 0, transition: { duration: 0.12, ease: EASE } }}
            style={{
              background: '#fff',
              borderRadius: 16,
              padding: '9px 14px 10px',
              boxShadow: '0 10px 26px -10px rgba(20,50,110,0.34)',
              transformOrigin: '50% 100%',
              color: COLORS.ink,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                ...bodyStyle(lang, TYPE.caption),
                lineHeight: 1.3,
                color: COLORS.ink2,
                fontWeight: 500,
              }}
            >
              <span>{whenLabel(p, L, view, lang, s('tabToday'))}</span>
              {tag && (
                <span
                  style={{
                    ...bodyStyle(lang, TYPE.micro),
                    lineHeight: 1.3,
                    fontWeight: 600,
                    color: COLORS.ink2,
                    background: 'rgba(16,22,43,0.06)',
                    borderRadius: 999,
                    padding: '1px 8px',
                  }}
                >
                  {tag}
                </span>
              )}
            </div>
            {aqi == null || band == null ? (
              <div
                style={{
                  ...bodyStyle(lang, TYPE.body),
                  color: COLORS.ink2,
                  marginTop: 6,
                }}
              >
                {t('noData')}
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  marginTop: 4,
                }}
              >
                <RollingNumber
                  value={aqi * metricScale(metric)}
                  fast
                  style={{ ...displayStyle(lang, 28), lineHeight: 1 }}
                  ariaLabel={String(Math.round(aqi * metricScale(metric)))}
                />
                <span
                  aria-hidden="true"
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 8,
                    background: bandColor(aqi),
                    flexShrink: 0,
                  }}
                />
                <span
                  style={{
                    ...bodyStyle(lang, TYPE.caption),
                    fontWeight: 500,
                    lineHeight: 1.25,
                    minWidth: 0,
                  }}
                >
                  {metric === 'aqi' ? s(BAND_KEYS[band]) : t('guideUnit')}
                </span>
              </div>
            )}
            {aqi != null && (
              <div
                style={{
                  ...bodyStyle(lang, 12.5),
                  lineHeight: lang === 'en' ? 1.35 : 1.55,
                  marginTop: 6,
                  fontFamily: BODY_FAMILY,
                  textWrap: 'pretty' as never,
                }}
              >
                {metric !== 'aqi' ? (
                  <span style={{ color: COLORS.ink2 }}>
                    {aqi >= 100
                      ? t('overGuide', { x: ratioText(aqi / 100) })
                      : t('underGuide', { x: Math.max(1, Math.round(aqi)) })}
                  </span>
                ) : driver ? (
                  <>
                    <span style={{ fontWeight: 600 }}>
                      {t('mainly', { pol: POLLUTANT_LABEL[driver.id] })}
                    </span>
                    <span style={{ color: COLORS.ink2 }}>
                      {' · '}
                      {value != null
                        ? `${Math.round(value)} ${t('guideUnit')} · `
                        : ''}
                      {guide}
                    </span>
                  </>
                ) : (
                  <span style={{ color: COLORS.ink2 }}>
                    {t('noPollutants')}
                  </span>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
