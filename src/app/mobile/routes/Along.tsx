/** Words under the strip. The verdict for the selected route, the focused-stretch line, the "along the way" list (tap a stretch to see it on the map) and the one quiet note on where the air numbers come from. */
import { Fragment, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import type { RouteOption } from '../../lib/routes';
import { useI18n } from '../../i18n/useI18n';
import { formatDistance, usePrefs } from '../../hooks/usePrefs';
import { useCopy } from '../copy';
import { bandHue } from './colors';
import { EASE, SP, TYPE, COLORS, bodyStyle } from '../theme';
import { ROUTE_COPY, type RouteKey } from './copy';
import { isRated, type Verdict } from './compare';
import { cueOf, extremes, type Stretch } from './stretches';
import { BAND_INK, BAND_SHORT, COST_INK, GOOD_INK } from './words';

export type T = (
  key: RouteKey,
  vars?: Record<string, string | number>,
) => string;
const ALONG_ID = 'v3-along-route';
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

function fill(template: string, parts: Record<string, ReactNode>): ReactNode[] {
  return template.split(/(\{\w+\})/).map((chunk, i) => {
    const m = /^\{(\w+)\}$/.exec(chunk);
    return m && m[1] in parts ? (
      <Fragment key={i}>{parts[m[1]]}</Fragment>
    ) : (
      chunk
    );
  });
}

/** One sentence on what the selected route costs and what it buys: the time in ink, the benefit in the good tone, a cost in the warm tone. */
export function VerdictText({ verdict, t }: { verdict: Verdict; t: T }) {
  if (verdict.kind !== 'tradeoff')
    return (
      <>
        {t(
          verdict.kind === 'best'
            ? 'sBest'
            : verdict.kind === 'allSame'
              ? 'sAllSame'
              : 'sSameAir',
        )}
      </>
    );
  const { time, air } = verdict;
  // Alone, "similar PM2.5 exposure" has no subject: say what it is similar to.
  if (!time && air?.kind === 'similar') return <>{t('sSimilar')}</>;
  const strong = (color: string, text: string) => (
    <span style={{ fontWeight: 600, color }}>{text}</span>
  );
  const a = time ? strong(COLORS.ink, t(time.kind, { n: time.min })) : null;
  const b = air ? (
    air.kind === 'less' ? (
      strong(GOOD_INK, t('less', { p: air.pct }))
    ) : air.kind === 'more' || air.kind === 'moreVsClean' ? (
      strong(COST_INK, t(air.kind, { p: air.pct }))
    ) : (
      <span style={{ fontWeight: 500, color: COLORS.ink }}>{t('similar')}</span>
    )
  ) : null;
  if (a && b)
    return (
      <>
        {fill(
          t(
            air?.kind === 'less' ||
              (time?.kind === 'saves' && air?.kind === 'moreVsClean')
              ? 'sBut'
              : 'sWith',
          ),
          { a, b },
        )}
      </>
    );
  return <>{fill(t('sOnly'), { a: a ?? b })}</>;
}

function useDistance() {
  const { prefs } = usePrefs();
  return (km: number) => formatDistance(km, prefs.units);
}

/** "Start to km 0.8", "From km 0.8 to 1.4", "From km 1.4 to the end" (units follow the prefs). */
function useCue(stretches: readonly Stretch[] | null, t: T) {
  const dist = useDistance();
  return (i: number): string => {
    if (!stretches) return '';
    const c = cueOf(stretches, i);
    const from = dist(c.from);
    const to = dist(c.to);
    if (c.kind === 'first')
      return t('cueFirst', { unit: to.unit, b: to.value });
    if (c.kind === 'last')
      return t('cueLast', { unit: from.unit, a: from.value });
    return t('cueMid', { unit: from.unit, a: from.value, b: to.value });
  };
}

/** The focused stretch in one line, with a way back to the whole route. */
export function FocusLine({
  stretches,
  focusId,
  onClear,
  t,
}: {
  stretches: readonly Stretch[];
  focusId: string;
  onClear: () => void;
  t: T;
}) {
  const { lang } = useI18n();
  const cue = useCue(stretches, t);
  const i = stretches.findIndex((x) => x.id === focusId);
  const st = stretches[i];
  if (!st) return null;
  return (
    <p
      style={{
        ...bodyStyle(lang, TYPE.body),
        color: COLORS.ink2,
        margin: 0,
        textWrap: 'pretty',
      }}
    >
      <span style={{ fontWeight: 600, color: COLORS.ink }}>{cue(i)}</span>
      {': '}
      <span style={{ fontWeight: 600, color: BAND_INK[st.band] }}>
        {t(BAND_SHORT[st.band])}
      </span>
      {st.pm25 !== null ? ', PM2.5 ' + Math.round(st.pm25) : ''}
      {'. '}
      <button
        type="button"
        onClick={onClear}
        className="app-focus app-tap"
        style={{
          ...bodyStyle(lang, TYPE.body),
          fontWeight: 600,
          color: COLORS.accent,
          border: 'none',
          background: 'transparent',
          minHeight: 44,
          minWidth: 44,
          padding: '0 4px',
          margin: '-10px -4px',
          display: 'inline-flex',
          alignItems: 'center',
          cursor: 'pointer',
          touchAction: 'manipulation',
        }}
      >
        {t('wholeRoute')}
      </button>
    </p>
  );
}

/** "Along the way": a disclosure with the stretches of the selected route. Tapping one shows it on the map. */
export function Along({
  stretches,
  open,
  onToggle,
  focusId,
  onFocus,
  onOpened,
  t,
}: {
  stretches: readonly Stretch[];
  open: boolean;
  onToggle: () => void;
  focusId: string | null;
  onFocus: (id: string | null) => void;
  onOpened: (el: HTMLElement) => void;
  t: T;
}) {
  const head = useRef<HTMLButtonElement>(null);
  // Opening brings the stretches into view (they would otherwise sit under the dock).
  useEffect(() => {
    if (!open || !head.current) return;
    const el = head.current;
    const id = window.setTimeout(() => onOpened(el), 60);
    return () => window.clearTimeout(id);
  }, [open, onOpened]);
  const { lang } = useI18n();
  const reduce = useReducedMotion();
  const dist = useDistance();
  const cue = useCue(stretches, t);
  const ext = useMemo(() => extremes(stretches), [stretches]);
  return (
    <div>
      <button
        ref={head}
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={ALONG_ID}
        className="app-focus app-tap"
        style={{
          ...bodyStyle(lang, TYPE.bodyL),
          fontWeight: 600,
          color: COLORS.ink,
          width: '100%',
          minHeight: 48,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 0,
          border: 'none',
          background: 'transparent',
          cursor: 'pointer',
          touchAction: 'manipulation',
        }}
      >
        {t('along')}
        <motion.span
          aria-hidden="true"
          initial={false}
          animate={{ rotate: open ? 180 : 0 }}
          transition={reduce ? { duration: 0 } : { duration: 0.24, ease: EASE }}
          style={{ display: 'flex', color: COLORS.ink3 }}
        >
          <ChevronDown size={20} />
        </motion.span>
      </button>
      <div
        id={ALONG_ID}
        aria-hidden={!open || undefined}
        {...(open ? {} : { inert: '' as unknown as boolean })}
        style={{
          display: 'grid',
          gridTemplateRows: open ? '1fr' : '0fr',
          opacity: open ? 1 : 0,
          transition: reduce
            ? 'none'
            : 'grid-template-rows 240ms cubic-bezier(0.23,1,0.32,1), opacity 180ms cubic-bezier(0.23,1,0.32,1)',
        }}
      >
        <div style={{ overflow: 'hidden', minHeight: 0 }}>
          {ext && (
            <p
              style={{
                ...bodyStyle(lang, TYPE.caption),
                color: COLORS.ink2,
                margin: '0 0 ' + SP.xs + 'px',
                textWrap: 'pretty',
              }}
            >
              <span style={{ fontWeight: 600, color: COLORS.ink }}>
                {t('worst')}
              </span>
              {': ' +
                (lang === 'en'
                  ? lowerFirst(cue(stretches.indexOf(ext.worst)))
                  : cue(stretches.indexOf(ext.worst))) +
                '. '}
              <span style={{ fontWeight: 600, color: COLORS.ink }}>
                {t('cleanest')}
              </span>
              {': ' +
                (lang === 'en'
                  ? lowerFirst(cue(stretches.indexOf(ext.cleanest)))
                  : cue(stretches.indexOf(ext.cleanest))) +
                '.'}
            </p>
          )}
          <div role="group" aria-label={t('along')}>
            {stretches.map((st, i) => {
              const on = focusId === st.id;
              const d = dist(st.km);
              return (
                <button
                  key={st.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onFocus(on ? null : st.id)}
                  className="app-focus-inset app-tap"
                  style={{
                    ...bodyStyle(lang, TYPE.body),
                    position: 'relative',
                    display: 'grid',
                    gridTemplateColumns: '10px minmax(0, 1fr) auto',
                    columnGap: SP.md,
                    alignItems: 'center',
                    width: '100%',
                    minHeight: 48,
                    padding: 0,
                    border: 'none',
                    background: 'transparent',
                    textAlign: 'start',
                    cursor: 'pointer',
                    touchAction: 'manipulation',
                    color: COLORS.ink,
                  }}
                >
                  {i > 0 && (
                    <span
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 10 + SP.md,
                        right: 0,
                        height: 1,
                        background: COLORS.hairline,
                      }}
                    />
                  )}
                  <span
                    aria-hidden="true"
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 10,
                      background: bandHue(st.band),
                      boxShadow: on
                        ? '0 0 0 3px ' +
                          COLORS.white +
                          ', 0 0 0 4.5px ' +
                          bandHue(st.band)
                        : 'none',
                    }}
                  />
                  <span
                    style={{
                      minWidth: 0,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      fontWeight: 500,
                    }}
                  >
                    {cue(i)}
                  </span>
                  <span style={{ whiteSpace: 'nowrap', color: COLORS.ink2 }}>
                    <span style={{ fontWeight: 600, color: BAND_INK[st.band] }}>
                      {t(BAND_SHORT[st.band])}
                    </span>
                    {(st.pm25 !== null ? ' · ' + Math.round(st.pm25) : '') +
                      ' · ' +
                      d.value +
                      ' ' +
                      d.unit}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Flat, hairlined breakdown of the route's physical corridor (parks/trees, highways, quiet paths, climb, dust, NO2/UV). */
export function CorridorSummary({ route, t }: { route: RouteOption; t: T }) {
  const { lang } = useI18n();
  const env = route.environment;
  if (!env) return null;

  const pct = (ratio: number) => Math.round(ratio * 100) + '%';
  const rows: Array<{ label: string; value: string; tone?: string }> = [];
  if (env.sources.includes('osm-tiles')) {
    rows.push({
      label: t('metricGreen'),
      value: pct(env.greenCoverRatio),
      tone: env.greenCoverRatio >= 0.22 ? GOOD_INK : undefined,
    });
  }
  if (
    env.sources.includes('osm-tiles') ||
    env.sources.includes('ors-waytype')
  ) {
    rows.push({
      label: t('metricHighways'),
      value: pct(env.highwayRatio),
      tone:
        env.highwayRatio >= 0.42
          ? COST_INK
          : env.highwayRatio <= 0.15
            ? GOOD_INK
            : undefined,
    });
    rows.push({
      label: t('metricQuiet'),
      value: pct(env.quietWayRatio),
      tone: env.quietWayRatio >= 0.55 ? GOOD_INK : undefined,
    });
  }
  if (env.ascentMeters !== null && env.ascentMeters >= 15) {
    rows.push({
      label: t('metricClimb'),
      value: '+' + env.ascentMeters + ' m',
      tone: env.ascentMeters >= 80 ? COST_INK : undefined,
    });
  }
  if (env.unpavedRatio >= 0.05) {
    rows.push({
      label: t('metricDust'),
      value: pct(env.unpavedRatio),
      tone: env.unpavedRatio >= 0.18 ? COST_INK : undefined,
    });
  }
  const ctxParts: string[] = [];
  if (env.context.no2 !== null)
    ctxParts.push('NO₂ ' + Math.round(env.context.no2));
  if (env.context.pm10 !== null)
    ctxParts.push('PM10 ' + Math.round(env.context.pm10));
  if (env.context.uvIndex !== null && env.context.uvIndex >= 3)
    ctxParts.push('UV ' + Math.round(env.context.uvIndex));
  if (ctxParts.length > 0) {
    rows.push({ label: t('metricContext'), value: ctxParts.join(' · ') });
  }
  if (rows.length === 0) return null;

  return (
    <div>
      <div
        style={{
          ...bodyStyle(lang, TYPE.bodyL),
          fontWeight: 600,
          color: COLORS.ink,
          marginBottom: SP.xs,
        }}
      >
        {t('corridorTitle')}
      </div>
      <div>
        {rows.map((row, i) => (
          <div
            key={row.label}
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: SP.md,
              minHeight: 40,
            }}
          >
            {i > 0 && (
              <span
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  height: 1,
                  background: COLORS.hairline,
                }}
              />
            )}
            <span style={{ ...bodyStyle(lang, TYPE.body), color: COLORS.ink2 }}>
              {row.label}
            </span>
            <span
              style={{
                ...bodyStyle(lang, TYPE.body),
                fontWeight: 600,
                color: row.tone ?? COLORS.ink,
                fontVariantNumeric: 'tabular-nums',
                whiteSpace: 'nowrap',
              }}
            >
              {row.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** One quiet line on where the air numbers come from, shown once. */
export function SourceNote({ route }: { route: RouteOption }) {
  const { lang } = useI18n();
  const t = useCopy(ROUTE_COPY);
  if (!isRated(route)) return null;
  if (
    route.environment &&
    (route.environment.sources.includes('osm-tiles') ||
      route.environment.sources.includes('ors-waytype'))
  ) {
    return (
      <p
        style={{
          ...bodyStyle(lang, TYPE.caption),
          color: COLORS.ink2,
          margin: 0,
          textWrap: 'pretty',
        }}
      >
        {t('noteWithCorridor')}
      </p>
    );
  }
  const mix = route.pollution.sourceMix;
  return (
    <p
      style={{
        ...bodyStyle(lang, TYPE.caption),
        color: COLORS.ink2,
        margin: 0,
        textWrap: 'pretty',
      }}
    >
      {t(
        mix === 'observed'
          ? 'noteObserved'
          : mix === 'modelled'
            ? 'noteModelled'
            : 'noteMixed',
      )}
    </p>
  );
}
