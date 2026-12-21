/** Variant B (Bento): "Main driver". The pollutant furthest above its guide, as a flat semicircle gauge (thin stroke, round cap, no knob) of value against the guide value. This is the only place that pollutant appears. */
import { useMemo, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { useI18n } from '../../../i18n/useI18n';
import type { AirPollutant } from '../../../components/now/airReading';
import { RollingNumber } from '../../chrome/Ui';
import {
  DUR,
  EASE,
  SP,
  TYPE,
  COLORS,
  bodyStyle,
  displayStyle,
} from '../../theme';
import { useCopy } from '../../copy';
import { COPY } from './driverCopy';
import {
  ratioColor,
  ratioOf,
  shareOfGuide,
  splitPollutants,
} from './pollutantModel';
import { LoadFade, Skel, SkelText, Tile, TileLabel } from './Tile';
import { textLine, useDrawn } from './tileUtils';

/** A true circle, open at the bottom (270°): the number sits at its centre, so the curve reads as a dial, not a low arch. */
const VB = 100;
const C = VB / 2;
const R = 44;
const SW = 6;
const ARC_START = (135 * Math.PI) / 180;
const ARC_END = (45 * Math.PI) / 180;
const pt = (a: number) =>
  `${(C + R * Math.cos(a)).toFixed(2)} ${(C + R * Math.sin(a)).toFixed(2)}`;
const ARC = `M ${pt(ARC_START)} A ${R} ${R} 0 1 1 ${pt(ARC_END)}`;
const TRACK = 'rgba(16,22,43,0.08)';

/** `unit`: the line under the number (its room is kept while loading); null for a gauge with no unit line, whose number then sits exactly at the centre of the ring. */
function Gauge({
  share,
  color,
  value,
  unit,
  ready,
  maxWidth = 104,
}: {
  share: number;
  color: string;
  value: number | null;
  unit: string | null;
  ready: boolean;
  maxWidth?: number;
}) {
  const { lang } = useI18n();
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const drawn = useDrawn(ref);
  const target = ready && drawn ? share : 0;
  return (
    <div
      ref={ref}
      aria-hidden="true"
      style={{
        position: 'relative',
        width: '100%',
        maxWidth,
        aspectRatio: '1 / 1',
        margin: '0 auto',
      }}
    >
      <svg
        viewBox={`0 0 ${VB} ${VB}`}
        width="100%"
        height="100%"
        style={{ display: 'block', overflow: 'visible' }}
      >
        <path
          d={ARC}
          fill="none"
          stroke={TRACK}
          strokeWidth={SW}
          strokeLinecap="round"
        />
        <motion.path
          d={ARC}
          fill="none"
          strokeWidth={SW}
          strokeLinecap="round"
          initial={false}
          animate={{
            pathLength: target,
            opacity: target > 0 ? 1 : 0,
            stroke: color,
          }}
          transition={
            reduce ? { duration: 0 } : { duration: DUR.roll, ease: EASE }
          }
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {ready && value != null ? (
          <RollingNumber
            value={value}
            style={{ ...displayStyle(lang, TYPE.numL), lineHeight: 1 }}
          />
        ) : ready ? (
          <span style={{ ...displayStyle(lang, TYPE.numL), lineHeight: 1 }}>
            –
          </span>
        ) : (
          <Skel h={24} w={44} r={8} />
        )}
        {unit !== null && (
          <span
            style={{
              ...bodyStyle(lang, TYPE.caption),
              color: COLORS.ink2,
              marginTop: ready ? 2 : 4,
            }}
          >
            {ready ? unit : '\u00a0'}
          </span>
        )}
      </div>
    </div>
  );
}

export function DriverTile({
  i,
  pols,
  loading,
  flat,
  wide,
}: {
  i: number;
  pols: readonly AirPollutant[] | null;
  loading: boolean;
  flat?: boolean;
  wide?: boolean;
}) {
  const { lang, s } = useI18n();
  const t = useCopy(COPY);
  const ready = !loading && !!pols;
  const { driver } = useMemo(() => splitPollutants(pols ?? []), [pols]);
  const ratio = driver ? ratioOf(driver) : null;
  const color = ratio == null ? TRACK : ratioColor(ratio);

  let aria = s('loading');
  if (ready && driver && ratio != null) {
    const rel =
      ratio >= 1
        ? t('timesAria', { x: (Math.round(ratio * 10) / 10).toFixed(1) })
        : t('shareAria', { share: Math.round(ratio * 100) });
    aria = `${t('mainDriver')}: ${t(`name_${driver.id}`)} (${driver.label}), ${Math.round(driver.value)} ${driver.unit}, ${rel}`;
  } else if (ready) aria = `${t('mainDriver')}: ${t('noReadings')}`;

  if (wide)
    return (
      <Tile i={i} span={6} flat={flat} role="img" aria-label={aria}>
        <div style={{ display: 'flex', alignItems: 'center', gap: SP.lg }}>
          <div style={{ width: 80, flexShrink: 0 }}>
            <Gauge
              share={shareOfGuide(ratio)}
              color={color}
              value={driver ? Math.round(driver.value) : null}
              unit={null}
              ready={ready}
              maxWidth={80}
            />
          </div>
          <div
            style={{
              flex: 1,
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <TileLabel>{t('mainDriver')}</TileLabel>
            <LoadFade
              ready={ready}
              k={driver?.id ?? 'none'}
              skeleton={
                <>
                  <SkelText lh={textLine(lang, 15)} h={15} w={120} />
                  <SkelText
                    lh={textLine(lang, TYPE.caption)}
                    h={12}
                    lines={2}
                    style={{ marginTop: 2 }}
                  />
                </>
              }
            >
              {driver ? (
                <>
                  <div style={{ ...bodyStyle(lang, 15), fontWeight: 600 }}>
                    {driver.label} {Math.round(driver.value)} {driver.unit}
                  </div>
                  <div
                    style={{
                      ...bodyStyle(lang, TYPE.caption),
                      color: COLORS.ink2,
                      marginTop: 2,
                      textWrap: 'pretty',
                    }}
                  >
                    {t(`about_${driver.id}`)}
                  </div>
                </>
              ) : (
                <div
                  style={{
                    ...bodyStyle(lang, TYPE.caption),
                    color: COLORS.ink2,
                    textWrap: 'pretty',
                  }}
                >
                  {t('noReadings')}
                </div>
              )}
            </LoadFade>
          </div>
        </div>
      </Tile>
    );

  return (
    <Tile i={i} span={3} flat={flat} role="img" aria-label={aria}>
      <TileLabel>{t('mainDriver')}</TileLabel>
      <div style={{ marginTop: SP.md }}>
        <Gauge
          share={shareOfGuide(ratio)}
          color={color}
          value={driver ? Math.round(driver.value) : null}
          unit={driver?.unit ?? ''}
          ready={ready}
        />
      </div>
      <div
        style={{
          marginTop: SP.md,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <LoadFade
          ready={ready}
          k={driver?.id ?? 'none'}
          skeleton={
            <>
              <SkelText lh={textLine(lang, 15)} h={15} w={56} />
              <SkelText
                lh={textLine(lang, TYPE.caption)}
                h={12}
                lines={lang === 'kn' ? 3 : 2}
                style={{ marginTop: 2 }}
              />
            </>
          }
        >
          {driver ? (
            <>
              <div style={{ ...bodyStyle(lang, 15), fontWeight: 600 }}>
                {driver.label}
              </div>
              <div
                style={{
                  ...bodyStyle(lang, TYPE.caption),
                  color: COLORS.ink2,
                  marginTop: 2,
                  textWrap: 'pretty',
                }}
              >
                {t(`about_${driver.id}`)}
              </div>
            </>
          ) : (
            <div
              style={{
                ...bodyStyle(lang, TYPE.caption),
                color: COLORS.ink2,
                textWrap: 'pretty',
              }}
            >
              {t('noReadings')}
            </div>
          )}
        </LoadFade>
      </div>
    </Tile>
  );
}
