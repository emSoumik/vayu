/** The route chooser: one column per route (radio semantics) with its line from the map, its time and the name it earned. One pane slides
 * between them. What the chosen one is like is the street above (StreetScene) and one line of facts below. */
import { useEffect, useId, useMemo, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Car,
  Footprints,
  Leaf,
  Mountain,
  MoveRight,
  Route,
  Scale,
  Sun,
  TreeDeciduous,
  Trees,
  Waves,
  Wind,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { RouteHighlight, RouteOption } from '../../lib/routes';
import { useI18n } from '../../i18n/useI18n';
import { formatDistance, usePrefs } from '../../hooks/usePrefs';
import { useCopy } from '../copy';
import { srOnly } from '../chrome/srOnly';
import { COLORS, INNER_FILL, SP, SPRING, TYPE, bodyStyle } from '../theme';
import { bandHue } from './colors';
import {
  effectivePm25Of,
  minutesOf,
  nameRoutes,
  type Comparison,
} from './compare';
import { ROUTE_COPY, type RouteKey } from './copy';
import { bandOf } from './stretches';
import { usePress } from './usePress';
import { BAND_LONG, COST_INK } from './words';

const TITLE_KEY: Record<string, RouteKey> = {
  cleanest: 'titleCleanest',
  fastest: 'titleFastest',
  both: 'titleBoth',
  balanced: 'titleBalanced',
};
const HIGHLIGHT_KEY: Record<RouteHighlight, RouteKey> = {
  trees: 'hlTrees',
  parks: 'hlParks',
  waterfront: 'hlWaterfront',
  'avoids-highways': 'hlAvoidsHighways',
  'quiet-paths': 'hlQuietPaths',
  'busy-roads': 'hlBusyRoads',
  'unpaved-dust': 'hlUnpavedDust',
  'steep-climb': 'hlSteepClimb',
  flat: 'hlFlat',
  'high-uv-shade': 'hlHighUvShade',
};
const HIGHLIGHT_ICON: Record<RouteHighlight, LucideIcon> = {
  trees: TreeDeciduous,
  parks: Trees,
  waterfront: Waves,
  'avoids-highways': Leaf,
  'quiet-paths': Footprints,
  'busy-roads': Car,
  'unpaved-dust': Wind,
  'steep-climb': Mountain,
  flat: MoveRight,
  'high-uv-shade': Sun,
};
const TITLE_ICON: Record<string, LucideIcon> = {
  cleanest: Leaf,
  fastest: Zap,
  both: Leaf,
  balanced: Scale,
};
const CAUTION = new Set<RouteHighlight>([
  'busy-roads',
  'unpaved-dust',
  'steep-climb',
]);

function Pick({
  id,
  on,
  minutes,
  name,
  Icon,
  color,
  label,
  pane,
  onSelect,
  onMove,
}: {
  id: string;
  on: boolean;
  minutes: number;
  name: string;
  Icon: LucideIcon;
  color: string;
  label: string;
  pane: string;
  onSelect: () => void;
  onMove: (dir: 1 | -1) => void;
}) {
  const { s, lang } = useI18n();
  const press = usePress();
  const reduce = useReducedMotion();
  return (
    <motion.div
      role="radio"
      aria-checked={on}
      aria-label={label}
      tabIndex={on ? 0 : -1}
      data-route-pick={id}
      className="app-focus"
      onClick={onSelect}
      onKeyDown={(e) => {
        const dir =
          e.key === 'ArrowDown' || e.key === 'ArrowRight'
            ? 1
            : e.key === 'ArrowUp' || e.key === 'ArrowLeft'
              ? -1
              : 0;
        if (dir) {
          e.preventDefault();
          onMove(dir);
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      {...press}
      style={{
        position: 'relative',
        minWidth: 0,
        padding: '12px 12px 11px',
        borderRadius: 18,
        cursor: 'pointer',
        touchAction: 'manipulation',
        WebkitTapHighlightColor: 'transparent',
      }}
    >
      {on && (
        <motion.span
          layoutId={pane}
          aria-hidden="true"
          transition={reduce ? { duration: 0 } : SPRING}
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 18,
            background: INNER_FILL,
          }}
        />
      )}
      <span
        aria-hidden="true"
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 36,
          height: 36,
          borderRadius: 12,
          background: on ? color : INNER_FILL,
          color: on ? COLORS.white : COLORS.ink2,
          transition: 'background-color 220ms, color 220ms',
        }}
      >
        <Icon size={19} strokeWidth={2.1} />
      </span>
      <span
        style={{
          ...bodyStyle(lang, 24),
          position: 'relative',
          display: 'block',
          marginTop: 9,
          lineHeight: 1.15,
          fontWeight: 600,
          color: on ? COLORS.ink : COLORS.ink2,
          whiteSpace: 'nowrap',
        }}
      >
        {minutes}
        <span style={{ fontSize: 13, fontWeight: 500, marginInlineStart: 3 }}>
          {s('rtMin')}
        </span>
      </span>
      <span
        style={{
          ...bodyStyle(lang, TYPE.caption),
          position: 'relative',
          display: 'block',
          marginTop: 2,
          lineHeight: lang === 'en' ? 1.3 : 1.5,
          color: on ? COLORS.ink : COLORS.ink2,
          fontWeight: on ? 600 : 400,
          textWrap: 'balance',
        }}
      >
        {name}
      </span>
    </motion.div>
  );
}

export function RoutePicks({
  routes,
  selectedId,
  onSelect,
  comparison,
}: {
  routes: readonly RouteOption[];
  selectedId: string;
  onSelect: (id: string) => void;
  comparison: Comparison;
}) {
  const { s, lang } = useI18n();
  const t = useCopy(ROUTE_COPY);
  const { prefs } = usePrefs();
  const pane = useId();
  const group = useRef<HTMLDivElement>(null);
  const focusNext = useRef<string | null>(null);
  useEffect(() => {
    if (focusNext.current)
      group.current
        ?.querySelector<HTMLElement>(
          `[data-route-pick="${CSS.escape(focusNext.current)}"]`,
        )
        ?.focus();
    focusNext.current = null;
  }, [selectedId]);

  const names = useMemo(
    () => nameRoutes(routes, comparison),
    [routes, comparison],
  );
  /** "Avoids main roads" says more than "Route 1": a route without a title is called by the good thing only it has. */
  const calledBy = useMemo(() => {
    const out = new Map<string, RouteHighlight>();
    for (const r of routes) {
      if (names.get(r.id)?.kind !== 'ordinal') continue;
      const own = r.environment?.highlights.find(
        (h) =>
          !CAUTION.has(h) &&
          routes.every(
            (o) => o === r || !o.environment?.highlights.includes(h),
          ),
      );
      if (own) out.set(r.id, own);
    }
    // Nothing only it has: still better called by something true of it than by a number.
    for (const r of routes) {
      if (names.get(r.id)?.kind !== 'ordinal' || out.has(r.id)) continue;
      const used = [...out.values()];
      const any = r.environment?.highlights.find(
        (h) => !CAUTION.has(h) && !used.includes(h),
      );
      if (any) out.set(r.id, any);
    }
    return out;
  }, [routes, names]);
  const nameOf = (r: RouteOption): string => {
    const n = names.get(r.id);
    if (n && n.kind !== 'ordinal') return t(TITLE_KEY[n.kind]);
    const by = calledBy.get(r.id);
    if (by) return t(HIGHLIGHT_KEY[by]);
    return routes.length === 1
      ? t('routeOnly')
      : t('routeN', { n: n?.kind === 'ordinal' ? n.n : routes.indexOf(r) + 1 });
  };
  const iconOf = (r: RouteOption): LucideIcon => {
    const by = calledBy.get(r.id);
    if (by) return HIGHLIGHT_ICON[by];
    return TITLE_ICON[names.get(r.id)?.kind ?? ''] ?? Route;
  };
  const distance = (r: RouteOption) => {
    const d = formatDistance(r.distanceKm, prefs.units);
    return d.value + ' ' + d.unit;
  };
  const more = (r: RouteOption) =>
    (r.environment?.highlights ?? [])
      .filter((h) => h !== calledBy.get(r.id))
      .slice(0, 2);
  const move = (from: number, dir: 1 | -1) => {
    const next = routes[(from + dir + routes.length) % routes.length];
    focusNext.current = next.id;
    onSelect(next.id);
  };
  const selected = routes.find((r) => r.id === selectedId) ?? routes[0];
  const pm25 = effectivePm25Of(selected);

  return (
    <div>
      {routes.length > 1 && (
        <>
          <span id={pane + 'l'} style={srOnly}>
            {t('stripTitle')}
          </span>
          <div
            ref={group}
            role="radiogroup"
            aria-labelledby={pane + 'l'}
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${routes.length}, minmax(0, 1fr))`,
              margin: '0 -4px',
            }}
          >
            {routes.map((r, i) => {
              const air = effectivePm25Of(r);
              return (
                <Pick
                  key={r.id}
                  id={r.id}
                  on={r.id === selected.id}
                  minutes={minutesOf(r)}
                  name={nameOf(r)}
                  Icon={iconOf(r)}
                  color={bandHue(bandOf(air))}
                  pane={pane}
                  label={[
                    nameOf(r),
                    `${minutesOf(r)} ${s('rtMin')}`,
                    t(BAND_LONG[bandOf(air)]) +
                      (air !== null ? `, PM2.5 ${Math.round(air)}` : ''),
                    distance(r),
                    ...more(r).map((h) => t(HIGHLIGHT_KEY[h])),
                  ].join(', ')}
                  onSelect={() => onSelect(r.id)}
                  onMove={(dir) => move(i, dir)}
                />
              );
            })}
          </div>
        </>
      )}
      <p
        style={{
          ...bodyStyle(lang, TYPE.caption),
          display: 'flex',
          flexWrap: 'wrap',
          columnGap: SP.lg,
          rowGap: 4,
          color: COLORS.ink2,
          margin: `${SP.md}px 0 0`,
          paddingInline: 8,
        }}
      >
        <span>
          {distance(selected)}
          {pm25 !== null && ` · PM2.5 ${Math.round(pm25)}`}
        </span>
        {more(selected).map((h) => {
          const Mark = HIGHLIGHT_ICON[h];
          return (
            <span
              key={h}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                color: CAUTION.has(h) ? COST_INK : undefined,
              }}
            >
              <Mark size={15} aria-hidden="true" />
              {t(HIGHLIGHT_KEY[h])}
            </span>
          );
        })}
      </p>
    </div>
  );
}
