/** PROTOTYPE (throwaway): V3 route widgets. Mode switch, map colours, loading and status panels (the list itself is in routes/). All pollution tones come from PM2.5 bands (µg/m³), never AQI. */
import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { AlertTriangle, ArrowUp, Bike, Footprints, MapPinOff, RefreshCw, WifiOff } from 'lucide-react';
import type { RouteOption, RouteTravelMode } from '../../../lib/routes';
import { useI18n, type StringKey } from '../../../i18n/useI18n';
import { SYS } from '../../ui';
import { isUnrated, pm25Tone } from '../../lib/routes-view';
import { Chip, Segmented, SwapText, type ChipTone } from './Ui';
import { DUR, EASE_INOUT, EASE_V3, INNER_FILL, PRESS, PRESS_T, SP, TYPE, V3, bodyStyle } from './theme';

const MODE_KEY: Record<RouteTravelMode, StringKey> = { walk: 'modeWalk', cycle: 'modeCycle' };
const PRESS_TAP = { scale: PRESS };
const PRESS_TRANSITION = PRESS_T;

/* ---------- PM2.5 (µg/m³) -> band -> tone. One helper (pm25Tone), no thresholds here. ---------- */

/** Chip tone for a route's PM2.5 band. Unrated is neutral, never good. */
export function routeTone(route: RouteOption): ChipTone {
  if (isUnrated(route)) return 'neutral';
  const band = pm25Tone(route.pollution.pm25);
  return band === 'green' ? 'good' : band === 'yellow' ? 'moderate' : band === 'slate' ? 'neutral' : 'sensitive';
}

/** Map line hues by ABSOLUTE PM2.5 band (deeper than chip fills so they read on the light basemap). */
export const LINE_HUE = { green: '#2FA36B', yellow: '#D4A514', orange: '#E8832E', red: '#D9443F' } as const;
export const ALT_GREY = '#9AA3B5';
export const SLATE = '#6E7191';

export const hueOf = (pm25: number | null): string => {
  const band = pm25Tone(pm25);
  return band === 'green' || band === 'yellow' || band === 'orange' || band === 'red' ? LINE_HUE[band] : SLATE;
};

/** Only the selected route is coloured; alternates are neutral grey, unrated stays slate. */
export const lineColorFor = (route: RouteOption, selected: boolean): string => (!selected ? ALT_GREY : isUnrated(route) ? SLATE : hueOf(route.pollution.pm25));
/** Hue for a stretch band (same hues as the map line). */
export const bandHue = (band: 'green' | 'yellow' | 'orange' | 'red' | 'slate'): string => (band === 'slate' ? SLATE : LINE_HUE[band]);
export const segmentColorFor = (_rating: unknown, pm25: number | null): string => hueOf(pm25);

type Segment = NonNullable<RouteOption['mapData']>['segments'][number];
const ratingFor = (pm25: number | null): Segment['rating'] => {
  const band = pm25Tone(pm25);
  return band === 'green' ? 'lowest' : band === 'yellow' ? 'moderate' : band === 'slate' ? 'unrated' : 'higher';
};

/** Re-colours a route for the map without touching shared code: green only when the PM2.5 band is good; unrated stays slate and dashed. */
export function restyleRoute(route: RouteOption): RouteOption {
  let role = route.visualRole;
  if (isUnrated(route)) role = 'unrated';
  else if (role === 'cleanest' && pm25Tone(route.pollution.pm25) !== 'green') role = route.flags.fastest ? 'fastest' : 'standard';
  const mapData = route.mapData && { ...route.mapData, segments: route.mapData.segments.map((sg) => ({ ...sg, rating: ratingFor(sg.summary.estimatedPm25) })) };
  return { ...route, visualRole: role, ...(mapData ? { mapData } : {}) };
}

/* ---------- small motion primitives ---------- */

/** Number that counts to its new value; tabular so the width barely moves. */
export function CountNumber({ value, style }: { value: number; style?: CSSProperties }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => String(Math.round(v)));
  useEffect(() => {
    if (reduce) {
      mv.set(value);
      return;
    }
    const c = animate(mv, value, { duration: DUR.roll, ease: EASE_V3 });
    return () => c.stop();
  }, [value, reduce, mv]);
  return <motion.span style={{ fontVariantNumeric: 'tabular-nums', ...style }}>{text}</motion.span>;
}

/** Walk / cycle: the shared Segmented (icon + label). */
export function ModeSwitch({ value, onChange }: { value: RouteTravelMode; onChange: (m: RouteTravelMode) => void }) {
  const { s } = useI18n();
  const options: { value: RouteTravelMode; icon: ReactNode }[] = [
    { value: 'walk', icon: <Footprints size={16} aria-hidden="true" /> },
    { value: 'cycle', icon: <Bike size={17} aria-hidden="true" /> },
  ];
  return (
    <Segmented
      id="mode"
      label={s('rtModeLabel')}
      value={value}
      onChange={onChange}
      options={options.map((o) => ({
        value: o.value,
        label: (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {o.icon}
            <SwapText id={o.value}>{s(MODE_KEY[o.value])}</SwapText>
          </span>
        ),
      }))}
    />
  );
}

export function OfflineChip() {
  const { s } = useI18n();
  return (
    <motion.span initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.4, ease: EASE_V3 }} style={{ display: 'inline-flex', pointerEvents: 'auto' }}>
      <Chip>
        <WifiOff size={13} aria-hidden="true" /> {s('rtOffline')}
      </Chip>
    </motion.span>
  );
}

const SHIMMER_CSS = `
  @keyframes v3RtShimmer { from { transform: translateX(-100%) } to { transform: translateX(100%) } }
  .v3-rt-shimmer { animation: v3RtShimmer 1.6s linear infinite; }
  @media (prefers-reduced-motion: reduce) { .v3-rt-shimmer { animation: none; } }
`;

function Bar({ w, h, r = 8 }: { w: number | string; h: number; r?: number }) {
  return (
    <span style={{ position: 'relative', overflow: 'hidden', width: w, height: h, borderRadius: r, background: 'rgba(27,27,58,0.07)', display: 'block', flexShrink: 0 }}>
      <span aria-hidden="true" className="v3-rt-shimmer" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.7), transparent)' }} />
    </span>
  );
}

/** Loading shimmer with the final panel layout (summary + three list rows), so nothing shifts when the routes land. */
export function RouteSkeleton({ label, compact }: { label: string; compact: boolean }) {
  return (
    <div role="status" aria-busy="true" aria-label={label} style={{ display: 'flex', flexDirection: 'column', gap: compact ? SP.sm : SP.md }}>
      <style>{SHIMMER_CSS}</style>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', padding: '0 ' + SP.xs + 'px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: SP.sm }}>
          <Bar w={96} h={14} r={7} />
          <Bar w={84} h={compact ? 40 : 48} r={10} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: SP.sm, alignItems: 'flex-end' }}>
          <Bar w={56} h={14} r={7} />
          <Bar w={64} h={14} r={7} />
          <Bar w={84} h={14} r={7} />
        </div>
      </div>
      <div style={{ background: V3.white, borderRadius: 20, boxShadow: '0 0 0 1px ' + V3.hairline, overflow: 'hidden' }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ position: 'relative', display: 'grid', gridTemplateColumns: '22px minmax(0, 1fr) auto', columnGap: SP.md, rowGap: SP.sm, alignItems: 'center', padding: (compact ? SP.md : 14) + 'px ' + SP.lg + 'px' }}>
            {i > 0 && <span aria-hidden="true" style={{ position: 'absolute', top: 0, left: SP.lg, right: SP.lg, height: 1, background: V3.hairline }} />}
            <Bar w={22} h={22} r={22} />
            <Bar w={110} h={18} r={9} />
            <Bar w={64} h={26} r={9} />
            <span />
            <Bar w="78%" h={12} r={6} />
            <span />
            {i === 0 && (
              <>
                <span />
                <Bar w="100%" h={8} r={8} />
                <span />
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Error, offline and no-route states: one glyph that moves, one line, one action. */
export function RouteStatus({ kind, title, body, onRetry, actionLabel, onAction }: { kind: 'error' | 'empty' | 'offline'; title: string; body: string; onRetry?: () => void; actionLabel?: string; onAction?: () => void }) {
  const { s, lang } = useI18n();
  const reduce = useReducedMotion();
  const Icon = kind === 'error' ? AlertTriangle : kind === 'offline' ? WifiOff : MapPinOff;
  const act = onRetry ?? onAction;
  const label = onRetry ? s('retry') : actionLabel;
  return (
    <motion.div role={kind === 'empty' ? 'status' : 'alert'} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE_V3 }} style={{ display: 'flex', gap: SP.lg, alignItems: 'flex-start', minHeight: 130, paddingTop: SP.xs }}>
      <span style={{ position: 'relative', width: 48, height: 48, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 48, background: INNER_FILL }}>
        {kind === 'empty' && !reduce && <motion.span aria-hidden="true" animate={{ scale: [1, 1.4], opacity: [0.5, 0] }} transition={{ duration: 2.4, repeat: Infinity, ease: EASE_V3 }} style={{ position: 'absolute', inset: 0, borderRadius: 48, border: '1.5px solid ' + V3.periwinkle }} />}
        <motion.span aria-hidden="true" style={{ display: 'flex' }} animate={reduce ? undefined : kind === 'error' ? { x: [0, -3, 3, -2, 0] } : kind === 'offline' ? { opacity: [1, 0.45, 1] } : { y: [0, -3, 0] }} transition={kind === 'error' ? { duration: 0.5, delay: 0.3, ease: EASE_V3 } : { duration: 2.2, repeat: Infinity, ease: EASE_INOUT }}>
          <Icon size={20} color={kind === 'error' ? SYS.red : V3.accent} />
        </motion.span>
      </span>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ ...bodyStyle(lang, 17), fontWeight: 600, textWrap: 'balance' }}>{title}</div>
        <div style={{ ...bodyStyle(lang, TYPE.caption), color: V3.ink2, marginTop: SP.xs, textWrap: 'pretty' }}>{body}</div>
        {act && label && (
          <motion.button type="button" onClick={act} whileTap={PRESS_TAP} transition={PRESS_TRANSITION} className="v3-focus" style={{ ...bodyStyle(lang, 14), fontWeight: 600, marginTop: SP.md, minHeight: 44, padding: '0 16px', borderRadius: 999, border: 'none', background: INNER_FILL, display: 'inline-flex', alignItems: 'center', gap: SP.sm, cursor: 'pointer', touchAction: 'manipulation' }}>
            {onRetry ? <RefreshCw size={15} aria-hidden="true" /> : <ArrowUp size={15} aria-hidden="true" />}
            {label}
          </motion.button>
        )}
      </div>
    </motion.div>
  );
}
