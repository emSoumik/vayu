/** The route chooser. One row per route (radio semantics): the name it earned, the time, the air in words and numbers, and a bar whose length is the trip time on a scale shared by every row (the bars show how much longer a route takes, so no extra-minutes figure repeats it). Only the selected route's bar is coloured by the air along the way; the others are neutral grey, so colour is never the only thing that tells routes apart. */
import { useEffect, useId, useLayoutEffect, useMemo, useRef } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from 'motion/react';
import { Check } from 'lucide-react';
import type { RouteHighlight, RouteOption } from '../../lib/routes';
import { useI18n } from '../../i18n/useI18n';
import { formatDistance, usePrefs } from '../../hooks/usePrefs';
import { useCopy } from '../copy';
import { bandHue } from './colors';
import { EASE, COLORS, bodyStyle } from '../theme';
import { ROUTE_COPY, type RouteKey } from './copy';
import {
  effectivePm25Of,
  isRated,
  minutesOf,
  nameRoutes,
  type Comparison,
} from './compare';
import { bandOf, type Stretch } from './stretches';
import { ROW, stripLayout, type StripRow } from './strip';
import { usePress } from './usePress';
import {
  BAND_INK,
  BAND_LONG,
  BAND_SHORT,
  COST_INK,
  GOOD_INK,
  pastel,
} from './words';

const GAP = 2;
/** Bars of routes that are not selected: the map's grey for alternatives, lightened. */
const BAR_OFF = '#CCD0D9';
const EASE_CSS = 'cubic-bezier(0.23,1,0.32,1)';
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
const CAUTION_HIGHLIGHTS = new Set<RouteHighlight>([
  'busy-roads',
  'unpaved-dust',
  'steep-climb',
]);
import { srOnly } from '../chrome/srOnly';

/** The bar's length change plays as a scaleX from the old length (FLIP), so only transform animates. First paint grows from the start. */
function useGrow(length: number, delay: number) {
  const reduce = useReducedMotion();
  const sx = useMotionValue(reduce ? 1 : 0);
  const prev = useRef<number | null>(null);
  useLayoutEffect(() => {
    const from = prev.current;
    prev.current = length;
    if (reduce || length <= 0) {
      sx.set(1);
      return;
    }
    // First paint, or a grow that was cut short (StrictMode runs effects twice): grow from where it is.
    if (from === null || Math.abs(from - length) < 1e-4) {
      if (sx.get() >= 1) return;
      const c = animate(sx, 1, { duration: 0.56, ease: EASE, delay });
      return () => c.stop();
    }
    sx.jump(from / length);
    const c = animate(sx, 1, { duration: 0.42, ease: EASE });
    return () => c.stop();
  }, [length, reduce, sx, delay]);
  return sx;
}

function Bar({
  row,
  on,
  index,
  focusId,
}: {
  row: StripRow;
  on: boolean;
  index: number;
  focusId: string | null;
}) {
  const sx = useGrow(row.length, index * 0.05);
  return (
    <motion.span
      aria-hidden="true"
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        bottom: 0,
        width: row.length * 100 + '%',
        scaleX: sx,
        transformOrigin: '0 50%',
        display: 'flex',
        gap: GAP,
      }}
    >
      {row.segments.map((sg) => {
        const hue = bandHue(sg.band);
        const color = !on
          ? BAR_OFF
          : focusId !== null && focusId !== sg.id
            ? pastel(hue, 0.62)
            : hue;
        return (
          <span
            key={sg.id}
            style={{
              flex: sg.share + ' 1 0',
              minWidth: 3,
              borderRadius: 3,
              background: color,
              transition: 'background-color 220ms ' + EASE_CSS,
            }}
          />
        );
      })}
    </motion.span>
  );
}

/** Choose-one mark: a ring, filled with a check when selected. Never relies on colour alone. */
function Radio({ on }: { on: boolean }) {
  const reduce = useReducedMotion();
  return (
    <span
      aria-hidden="true"
      style={{
        width: ROW.radio,
        height: ROW.radio,
        borderRadius: ROW.radio,
        boxSizing: 'border-box',
        border: '1.5px solid ' + (on ? COLORS.ink : COLORS.ink3),
        background: on ? COLORS.ink : 'transparent',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition:
          'background-color 200ms ' +
          EASE_CSS +
          ', border-color 200ms ' +
          EASE_CSS,
      }}
    >
      <motion.span
        initial={false}
        animate={{ opacity: on ? 1 : 0, scale: on ? 1 : 0.5 }}
        transition={reduce ? { duration: 0 } : { duration: 0.2, ease: EASE }}
        style={{ display: 'flex' }}
      >
        <Check size={14} strokeWidth={3} color={COLORS.white} />
      </motion.span>
    </span>
  );
}

function Row({
  route,
  row,
  name,
  on,
  first,
  index,
  focusId,
  label,
  distance,
  onSelect,
  onMove,
}: {
  route: RouteOption;
  row: StripRow;
  name: string;
  on: boolean;
  first: boolean;
  index: number;
  focusId: string | null;
  label: string;
  distance: string;
  onSelect: () => void;
  onMove: (dir: 1 | -1) => void;
}) {
  const { s, lang } = useI18n();
  const t = useCopy(ROUTE_COPY);
  const press = usePress();
  const rated = isRated(route);
  const pm25 = effectivePm25Of(route);
  const band = bandOf(pm25);
  const ink = on ? COLORS.ink : COLORS.ink2;
  const highlights = route.environment?.highlights.slice(0, 2) ?? [];
  // Indic scripts carry marks above and below the line: a little more leading.
  const lead = lang === 'en' ? 0 : 2;
  return (
    <motion.div
      role="radio"
      aria-checked={on}
      aria-label={label}
      tabIndex={on ? 0 : -1}
      data-strip-row={route.id}
      className="app-focus"
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
          e.preventDefault();
          onMove(1);
        } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
          e.preventDefault();
          onMove(-1);
        }
      }}
      {...press}
      style={{
        position: 'relative',
        display: 'grid',
        gridTemplateColumns: ROW.radio + 'px minmax(0, 1fr)',
        columnGap: ROW.colGap,
        alignItems: 'start',
        padding: ROW.padY + 'px 0',
        cursor: 'pointer',
        touchAction: 'manipulation',
        borderRadius: 12,
        WebkitTapHighlightColor: 'transparent',
      }}
    >
      {!first && (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 0,
            left: ROW.radio + ROW.colGap,
            right: 0,
            height: 1,
            background: COLORS.hairline,
          }}
        />
      )}
      <span style={{ paddingTop: (ROW.line1 + lead - ROW.radio) / 2 }}>
        <Radio on={on} />
      </span>
      <div style={{ minWidth: 0 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            columnGap: ROW.colGap,
            height: ROW.line1 + lead,
          }}
        >
          <span
            style={{
              ...bodyStyle(lang, 15),
              lineHeight: ROW.line1 + lead + 'px',
              fontWeight: 600,
              color: ink,
              minWidth: 0,
              transition: 'color 220ms ' + EASE_CSS,
            }}
          >
            {name}
          </span>
          <span
            style={{
              ...bodyStyle(lang, 15),
              lineHeight: ROW.line1 + lead + 'px',
              whiteSpace: 'nowrap',
              color: ink,
              transition: 'color 220ms ' + EASE_CSS,
            }}
          >
            <span style={{ fontSize: 20, lineHeight: 1, fontWeight: 600 }}>
              {row.minutes}
            </span>
            <span
              style={{
                fontSize: 13,
                lineHeight: 1,
                fontWeight: 500,
                marginInlineStart: 3,
              }}
            >
              {s('rtMin')}
            </span>
          </span>
        </div>
        <div
          style={{
            ...bodyStyle(lang, 13),
            lineHeight: ROW.line2 + lead + 'px',
            color: COLORS.ink2,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            columnGap: ROW.colGap,
          }}
        >
          <span>
            <span
              aria-hidden="true"
              style={{
                display: 'inline-block',
                width: 8,
                height: 8,
                borderRadius: 8,
                background: bandHue(band),
                marginInlineEnd: 6,
                verticalAlign: 'middle',
                position: 'relative',
                top: -1,
              }}
            />
            <span
              style={{
                fontWeight: 600,
                color: on ? BAND_INK[band] : COLORS.ink2,
                transition: 'color 220ms ' + EASE_CSS,
              }}
            >
              {t(BAND_SHORT[band])}
            </span>
            {(rated && pm25 !== null ? ' · PM2.5 ' + Math.round(pm25) : '') +
              ' · ' +
              distance}
          </span>
        </div>
        {highlights.length > 0 && (
          <div
            style={{
              ...bodyStyle(lang, 12.5),
              lineHeight: 17 + lead + 'px',
              color: COLORS.ink2,
              marginTop: 1,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {highlights.map((hl, i) => {
              const warn = CAUTION_HIGHLIGHTS.has(hl);
              const tone = on ? (warn ? COST_INK : GOOD_INK) : COLORS.ink2;
              return (
                <span key={hl}>
                  {i > 0 && <span style={{ color: COLORS.ink3 }}>{' · '}</span>}
                  <span style={{ color: tone, fontWeight: 500 }}>
                    {t(HIGHLIGHT_KEY[hl])}
                  </span>
                </span>
              );
            })}
          </div>
        )}
        <div
          style={{ position: 'relative', height: ROW.bar, marginTop: ROW.gap }}
        >
          <Bar row={row} on={on} index={index} focusId={on ? focusId : null} />
        </div>
      </div>
    </motion.div>
  );
}

export function TimeStrip({
  routes,
  selectedId,
  onSelect,
  stretchesById,
  comparison,
  focusId,
}: {
  routes: readonly RouteOption[];
  selectedId: string;
  onSelect: (id: string) => void;
  stretchesById: ReadonlyMap<string, Stretch[] | null>;
  comparison: Comparison;
  focusId: string | null;
}) {
  const { s } = useI18n();
  const t = useCopy(ROUTE_COPY);
  const { prefs } = usePrefs();
  const titleId = useId();
  const group = useRef<HTMLDivElement>(null);
  const layout = useMemo(
    () =>
      stripLayout(
        routes.map((r) => ({
          id: r.id,
          minutes: minutesOf(r),
          band: bandOf(effectivePm25Of(r)),
          stretches: stretchesById.get(r.id) ?? null,
        })),
      ),
    [routes, stretchesById],
  );
  const names = useMemo(
    () => nameRoutes(routes, comparison),
    [routes, comparison],
  );
  const nameOf = (r: RouteOption): string => {
    const n = names.get(r.id);
    if (n && n.kind !== 'ordinal') return t(TITLE_KEY[n.kind]);
    return routes.length === 1
      ? t('routeOnly')
      : t('routeN', {
          n: n && n.kind === 'ordinal' ? n.n : routes.indexOf(r) + 1,
        });
  };
  const focusRow = useRef<string | null>(null);
  useEffect(() => {
    if (focusRow.current)
      group.current
        ?.querySelector<HTMLElement>(
          '[data-strip-row="' + CSS.escape(focusRow.current) + '"]',
        )
        ?.focus();
    focusRow.current = null;
  }, [selectedId]);
  const move = (from: string, dir: 1 | -1) => {
    const i = routes.findIndex((r) => r.id === from);
    const next = routes[(i + dir + routes.length) % routes.length];
    if (!next) return;
    focusRow.current = next.id;
    onSelect(next.id);
  };
  const distance = (r: RouteOption) => {
    const d = formatDistance(r.distanceKm, prefs.units);
    return d.value + ' ' + d.unit;
  };
  const ariaFor = (r: RouteOption, row: StripRow) => {
    const pm25 = effectivePm25Of(r);
    const band = bandOf(pm25);
    const hlText = r.environment?.highlights
      .slice(0, 2)
      .map((hl) => t(HIGHLIGHT_KEY[hl]))
      .join(', ');
    return [
      nameOf(r),
      row.minutes + ' ' + s('rtMin'),
      t(BAND_LONG[band]) + (pm25 !== null ? ', PM2.5 ' + Math.round(pm25) : ''),
      distance(r),
      hlText || null,
      row.extraMin >= 1 ? t('slowerShort', { n: row.extraMin }) : null,
    ]
      .filter(Boolean)
      .join(', ');
  };
  return (
    <div>
      <span id={titleId} style={srOnly}>
        {t('stripTitle')}
      </span>
      <div ref={group} role="radiogroup" aria-labelledby={titleId}>
        {routes.map((r, i) => (
          <Row
            key={r.id}
            route={r}
            row={layout.rows[i]}
            name={nameOf(r)}
            on={r.id === selectedId}
            first={i === 0}
            index={i}
            focusId={focusId}
            label={ariaFor(r, layout.rows[i])}
            distance={distance(r)}
            onSelect={() => onSelect(r.id)}
            onMove={(dir) => move(r.id, dir)}
          />
        ))}
      </div>
    </div>
  );
}
