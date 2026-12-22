/** One quiet row under the freshness line: the nearest official station's own India AQI, on its own scale. Mounts only with a station, and opens its room as it fades in so nothing below jumps. */
import { motion, useReducedMotion } from 'motion/react';
import type { StationReading } from '../../../shared/control';
import { indiaBand } from '../../lib/air/cpcb';
import { useI18n } from '../../i18n/useI18n';
import { useCopy } from '../copy';
import { DUR, EASE, TYPE, COLORS, bodyStyle } from '../theme';
import {
  STATION_COPY,
  bandText,
  distanceText,
  stationName,
} from './stationText';

export function StationCard({ station }: { station: StationReading }) {
  const { lang } = useI18n();
  const t = useCopy(STATION_COPY);
  const reduce = useReducedMotion();
  const band = bandText(indiaBand(station.indiaAqi), t);
  const line = `${t('india', { n: station.indiaAqi })} · ${band}`;
  const where = `${stationName(station.name)} · ${distanceText(station.distanceKm, t)}`;
  return (
    <motion.div
      role="group"
      aria-label={`${line}. ${where}`}
      initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
      animate={
        reduce
          ? { opacity: 1 }
          : {
              opacity: 1,
              height: 'auto',
              transition: { duration: DUR.section, ease: EASE },
            }
      }
      style={{ overflow: 'hidden', minWidth: 0 }}
    >
      <div style={{ paddingTop: 2, paddingBottom: 4 }}>
        <div
          style={{
            ...bodyStyle(lang, TYPE.bodyL),
            fontWeight: 600,
            color: COLORS.ink,
          }}
        >
          {line}
        </div>
        <div
          style={{
            ...bodyStyle(lang, TYPE.caption),
            color: COLORS.ink2,
            marginTop: 2,
            overflowWrap: 'anywhere',
          }}
        >
          {where}
        </div>
      </div>
    </motion.div>
  );
}
