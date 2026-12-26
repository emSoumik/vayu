/** The sheet's own line: the chosen route in one line at peek, its time big once lifted, and walk or cycle beside it. */
import { motion, type MotionValue } from 'motion/react';
import { Bike, Footprints } from 'lucide-react';
import { formatDistance, usePrefs } from '../../hooks/usePrefs';
import { useI18n } from '../../i18n/useI18n';
import type { RouteOption, RouteTravelMode } from '../../lib/routes';
import { Segmented } from '../chrome/Ui';
import { COLORS, SP, TYPE, bodyStyle, displayStyle } from '../theme';
import type { T } from './Along';
import { CountNumber } from './CountNumber';
import { Shim } from './Skeleton';
import { bandHue } from './colors';
import { effectivePm25Of, minutesOf } from './compare';
import { bandOf } from './stretches';
import { HEADER_H } from './useSheetLayout';
import { BAND_INK, BAND_LONG, clockTime } from './words';

function ModeToggle({
  value,
  onChange,
}: {
  value: RouteTravelMode;
  onChange: (m: RouteTravelMode) => void;
}) {
  const { s } = useI18n();
  return (
    <Segmented
      id="rt-mode"
      label={s('rtModeLabel')}
      value={value}
      onChange={onChange}
      style={{ width: 104, minHeight: 44, padding: 2, flexShrink: 0 }}
      options={[
        {
          value: 'walk' as const,
          aria: s('modeWalk'),
          label: <Footprints size={17} aria-hidden="true" />,
        },
        {
          value: 'cycle' as const,
          aria: s('modeCycle'),
          label: <Bike size={18} aria-hidden="true" />,
        },
      ]}
    />
  );
}

function useDist() {
  const { prefs } = usePrefs();
  return (km: number) => {
    const d = formatDistance(km, prefs.units);
    return d.value + ' ' + d.unit;
  };
}

/** The peek line: "70 min · Moderate air · 5.8 km". */
function PeekLine({ route, t }: { route: RouteOption; t: T }) {
  const { s, lang } = useI18n();
  const dist = useDist();
  const band = bandOf(effectivePm25Of(route));
  return (
    <span
      style={{
        ...bodyStyle(lang, 16),
        display: 'flex',
        alignItems: 'center',
        gap: SP.sm,
        minWidth: 0,
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: 8,
          height: 8,
          borderRadius: 8,
          background: bandHue(band),
          flexShrink: 0,
        }}
      />
      {/* Long copy wraps between the three facts; it is never cut off. */}
      <span style={{ minWidth: 0 }}>
        <span style={{ whiteSpace: 'nowrap', fontWeight: 600 }}>
          {minutesOf(route) + ' ' + s('rtMin')}
          <span style={{ fontWeight: 400, color: COLORS.ink2 }}>{' ·'}</span>
        </span>{' '}
        <span
          style={{
            whiteSpace: 'nowrap',
            fontWeight: 600,
            color: BAND_INK[band],
          }}
        >
          {t(BAND_LONG[band])}
          <span style={{ fontWeight: 400, color: COLORS.ink2 }}>{' ·'}</span>
        </span>{' '}
        <span style={{ whiteSpace: 'nowrap', color: COLORS.ink2 }}>
          {dist(route.distanceKm)}
        </span>
      </span>
    </span>
  );
}

/** The sheet's headline once it is lifted: the selected route's time, big; under it the air in its colour, then when you would arrive. */
function Hero({ route, now, t }: { route: RouteOption; now: number; t: T }) {
  const { s, lang } = useI18n();
  const band = bandOf(effectivePm25Of(route));
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
        <CountNumber
          value={minutesOf(route)}
          style={{ ...displayStyle(lang, 40, 600), lineHeight: '40px' }}
        />
        <span
          style={{
            ...bodyStyle(lang, TYPE.bodyL),
            lineHeight: '24px',
            fontWeight: 500,
            color: COLORS.ink2,
          }}
        >
          {s('rtMin')}
        </span>
      </div>
      {/* Indic scripts carry marks above and below the line: more leading, and never clipped. */}
      <div
        style={{
          ...bodyStyle(lang, TYPE.caption),
          lineHeight: lang === 'en' ? '16px' : '20px',
          color: COLORS.ink2,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        <span style={{ fontWeight: 600, color: BAND_INK[band] }}>
          {t(BAND_LONG[band])}
        </span>
        {' · ' +
          t('arrive', {
            time: clockTime(lang, now + route.durationMinutes * 60_000),
          })}
      </div>
    </div>
  );
}

export function RouteHead({
  route,
  loading,
  emptyTitle,
  peeking,
  onLift,
  mode,
  onMode,
  now,
  opacity,
  t,
}: {
  /** The chosen route, once there is one to show. */
  route: RouteOption | null;
  loading: boolean;
  /** Said at peek when there is no route. */
  emptyTitle: string;
  peeking: boolean;
  onLift: () => void;
  mode: RouteTravelMode;
  onMode: (m: RouteTravelMode) => void;
  now: number;
  opacity: { peek: MotionValue<number>; hero: MotionValue<number> };
  t: T;
}) {
  const { lang } = useI18n();
  const line = route ? (
    <PeekLine route={route} t={t} />
  ) : loading ? (
    <Shim w={180} h={14} />
  ) : (
    <span style={{ ...bodyStyle(lang, TYPE.bodyL), fontWeight: 600 }}>
      {emptyTitle}
    </span>
  );
  return (
    <div
      style={{
        position: 'relative',
        flex: 'none',
        height: HEADER_H,
        display: 'flex',
        alignItems: 'center',
        gap: SP.md,
        padding: '0 ' + SP.page + 'px',
      }}
    >
      <div
        style={{ position: 'relative', flex: 1, minWidth: 0, height: '100%' }}
      >
        <motion.div
          aria-hidden={!peeking}
          role={peeking ? 'button' : undefined}
          tabIndex={peeking ? 0 : -1}
          aria-label={peeking ? t('sheetLabel') : undefined}
          className="app-focus"
          onClick={() => peeking && onLift()}
          onKeyDown={(e) => {
            if (peeking && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              onLift();
            }
          }}
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            opacity: opacity.peek,
            cursor: peeking ? 'pointer' : undefined,
            borderRadius: 12,
          }}
        >
          {line}
        </motion.div>
        {route && (
          <motion.div
            aria-hidden={peeking}
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              opacity: opacity.hero,
              pointerEvents: 'none',
            }}
          >
            <Hero route={route} now={now} t={t} />
          </motion.div>
        )}
      </div>
      <ModeToggle value={mode} onChange={onMode} />
    </div>
  );
}
