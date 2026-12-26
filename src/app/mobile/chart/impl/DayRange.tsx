/** The day from its lowest hour to its worst, as one coloured track: where it is now, and where the average falls. Replaces three loose numbers. */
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
import { bandInk, clamp } from './geometry';
import { hourText, weekdayShort } from './format';

const TRACK_H = 14;
const MARK_H = 26;
/** The lowest and the peak sit this far inside the track, so the Now mark never hangs off an end. */
const INSET = 26;
const MOVE = 'transform 420ms cubic-bezier(0.77,0,0.175,1)';
const TOP_H = 28;
const LABEL_H = 20;

function DayRangeImpl({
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
  const { low, peak, average } = view;
  if (!low || !peak) return null;
  const tz = view.timeZone;
  const when = (at: number) =>
    (view.range === '3d' ? weekdayShort(at, tz, lang) + ' ' : '') +
    hourText(at, tz, lang);
  const at = (v: number) =>
    peak.aqi > low.aqi
      ? clamp((v - low.aqi) / (peak.aqi - low.aqi), 0, 1)
      : 0.5;
  const now = view.points[view.nowIndex]?.aqi ?? null;
  const colours = Array.from({ length: 9 }, (_, k) =>
    bandInk(low.aqi + ((peak.aqi - low.aqi) * k) / 8, 0),
  );
  /** A full-width layer moved by its share of the usable track: its content sits on the value. */
  const spot = (f: number) => ({
    position: 'absolute' as const,
    left: INSET,
    right: INSET,
    transform: `translateX(${f * 100}%)`,
    transition: MOVE,
    pointerEvents: 'none' as const,
  });
  const avgAt = average == null ? null : at(average);
  const end = (
    v: number,
    name: string,
    hour: string,
    align: 'left' | 'right',
  ) => (
    <div
      style={{
        display: 'flex',
        flexDirection: align === 'left' ? 'row' : 'row-reverse',
        alignItems: 'baseline',
        gap: 7,
        minWidth: 0,
        height: TOP_H,
      }}
    >
      <RollingNumber
        value={v * scale}
        style={{ ...displayStyle(lang, compact ? 20 : 24), lineHeight: 1.1 }}
      />
      <span
        style={{
          ...bodyStyle(lang, TYPE.micro + 1),
          color: COLORS.ink2,
          whiteSpace: 'nowrap',
        }}
      >
        <SwapText id={name + hour}>{`${name}, ${hour}`}</SwapText>
      </span>
    </div>
  );
  return (
    <div style={{ marginTop: compact ? SP.md : SP.lg }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          gap: SP.sm,
        }}
      >
        {end(low.aqi, t('low'), when(low.t), 'left')}
        {end(peak.aqi, s('peak'), when(peak.t), 'right')}
      </div>
      <div style={{ position: 'relative', height: MARK_H, marginTop: SP.xs }}>
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: (MARK_H - TRACK_H) / 2,
            height: TRACK_H,
            borderRadius: TRACK_H,
            background: `linear-gradient(90deg, ${colours.join(', ')})`,
          }}
        />
        {avgAt != null && (
          <div aria-hidden="true" style={{ ...spot(avgAt), top: 6 }}>
            <div
              style={{
                width: 2,
                height: MARK_H - 4,
                marginLeft: -1,
                borderRadius: 2,
                background: COLORS.ink,
              }}
            />
          </div>
        )}
        {now != null && (
          <div style={{ ...spot(at(now)), top: 0 }}>
            <span
              style={{
                position: 'absolute',
                left: 0,
                transform: 'translateX(-50%)',
                height: MARK_H,
                padding: '0 11px',
                display: 'flex',
                alignItems: 'center',
                borderRadius: MARK_H,
                background: '#fff',
                boxShadow: '0 2px 8px rgba(16,22,43,0.2)',
                ...bodyStyle(lang, TYPE.micro + 1),
                fontWeight: 600,
                color: COLORS.ink,
                whiteSpace: 'nowrap',
              }}
            >
              {s('now')}
            </span>
          </div>
        )}
      </div>
      <div style={{ position: 'relative', height: LABEL_H, marginTop: 4 }}>
        {avgAt != null && average != null && (
          <div style={spot(avgAt)}>
            <span
              style={{
                position: 'absolute',
                left: 0,
                // Leans inwards near an end, so it never leaves the page.
                transform: `translateX(${-(20 + avgAt * 60)}%)`,
                ...bodyStyle(lang, TYPE.micro + 1),
                color: COLORS.ink2,
                whiteSpace: 'nowrap',
              }}
            >
              {t('average')}{' '}
              <span style={{ fontWeight: 600, color: COLORS.ink }}>
                {Math.round(average * scale)}
              </span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export const DayRange = memo(DayRangeImpl);

export function DayRangeSkeleton({ compact }: { compact: boolean }) {
  const bar = (width: number | string, height: number) => (
    <div
      style={{ width, height, borderRadius: height, background: INNER_FILL }}
    />
  );
  return (
    <div aria-hidden="true" style={{ marginTop: compact ? SP.md : SP.lg }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          height: TOP_H,
        }}
      >
        {bar(110, 18)}
        {bar(110, 18)}
      </div>
      <div style={{ paddingTop: SP.xs + (MARK_H - TRACK_H) / 2 }}>
        {bar('100%', TRACK_H)}
      </div>
      <div style={{ height: (MARK_H - TRACK_H) / 2 + 4 + LABEL_H }} />
    </div>
  );
}
