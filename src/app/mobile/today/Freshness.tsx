/** The quiet line under the day: what the air does next ("Air eases in 2 h"), or how fresh the reading is when there is nothing to say or the data is not live. It opens "About this reading", which says where every number comes from. */
import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ChevronRight, RefreshCw } from 'lucide-react';
import { useI18n, type Lang } from '../../i18n/useI18n';
import { deviceTimeZone, formatInZone, localDateKey } from '../../lib/air/time';
import { indiaBand } from '../../lib/air/cpcb';
import { SYS } from '../pigments';
import { PROV_KEY, hourLabel, relativeTime } from '../helpers';
import { useCopy, type CopyTable } from '../copy';
import { Overlay, Tray } from '../chrome/Tray';
import { SwapText } from '../chrome/Ui';
import { useSteady } from './useSteady';
import {
  STATION_COPY,
  bandText,
  distanceShort,
  distanceText,
  stationName,
} from './stationText';
import {
  DUR,
  EASE_INOUT,
  EASE,
  PRESS,
  PRESS_T,
  SP,
  TYPE,
  COLORS,
  bodyStyle,
  displayStyle,
} from '../theme';

export type FreshKind = 'modelled' | 'cached' | 'offline' | 'demo';
export interface Fresh {
  kind: FreshKind;
  /** ISO time the data was fetched (or cached at). */
  fetchedAt: string | null;
  /** ISO time of the model hour the reading is for. */
  readingAt: string | null;
  /** Provider description, e.g. "Open-Meteo modelled air data". */
  source: string;
  locationLabel: string;
  /** IANA zone of the place; times are shown in it when known. */
  timeZone?: string | null;
  /** True when hours after now are a model forecast. */
  hasForecast?: boolean;
  /** The official station near this place, when there is one. `leading`: its reading is the main number (else it only sits beside the estimate). */
  station?: {
    name: string;
    distanceKm: number;
    /** ISO time the 24-hour window ended. */
    measuredAt: string;
    leading: boolean;
    /** CPCB's own 24-hour index. */
    indiaAqi?: number;
  } | null;
  /** The model's PM2.5 for this hour, µg/m³. */
  pmNow?: number | null;
}

const COPY = {
  title: { en: 'About this reading', hi: 'इस रीडिंग के बारे में' },
  fetched: { en: 'Fetched', hi: 'लिया गया' },
  readingFor: { en: 'Reading for', hi: 'रीडिंग का समय' },
  source: { en: 'Source', hi: 'स्रोत' },
  place: { en: 'Covers', hi: 'क्षेत्र' },
  trustModelled: {
    en: 'An estimate, not a street sensor',
    hi: 'अनुमान है, सड़क का सेंसर नहीं',
  },
  modelled: {
    en: 'Worked out from weather and air models for this spot. A monitor right next to you may read a little differently.',
    hi: 'इस जगह के लिए मौसम और हवा के मॉडल से निकाला गया। आपके ठीक पास का मॉनिटर थोड़ा अलग पढ़ सकता है।',
  },
  headCached: {
    en: 'Saved on this device',
    hi: 'इस डिवाइस पर सहेजा गया',
  },
  headOffline: {
    en: 'You are offline',
    hi: 'आप ऑफ़लाइन हैं',
  },
  headDemo: { en: 'Sample data', hi: 'नमूना डेटा' },
  cached: {
    en: 'The last good reading, kept for when there is no signal. It may be out of date.',
    hi: 'आख़िरी अच्छी रीडिंग, बिना सिग्नल के लिए रखी गई। यह पुरानी हो सकती है।',
  },
  offline: {
    en: 'The last saved reading is shown until you are back online.',
    hi: 'ऑनलाइन होने तक आख़िरी सहेजी गई रीडिंग दिखाई जा रही है।',
  },
  demo: {
    en: 'Illustrative sample data. Not a real reading.',
    hi: 'उदाहरण के लिए नमूना डेटा, असली रीडिंग नहीं।',
  },
  aheadBody: {
    en: 'Hours after now are forecasts and can change.',
    hi: 'अभी के बाद के घंटे पूर्वानुमान हैं और बदल सकते हैं।',
  },
  refresh: { en: 'Refresh now', hi: 'अभी रिफ़्रेश करें' },
  updating: { en: 'Updating…', hi: 'अपडेट हो रहा है…' },
  disclaimer: {
    en: 'General information, not medical advice.',
    hi: 'सामान्य जानकारी, चिकित्सकीय सलाह नहीं।',
  },
  unknown: { en: 'Not available', hi: 'उपलब्ध नहीं' },
  ariaLine: {
    en: 'Data freshness. Opens details.',
    hi: 'डेटा कितना ताज़ा है। विवरण खोलता है।',
  },
  forecastAt: {
    en: 'Forecast for {time}',
    hi: '{time} का पूर्वानुमान',
  },
  earlierAt: {
    en: 'Earlier today at {time}',
    hi: 'आज पहले {time} पर',
  },
} satisfies CopyTable<string>;

const DOT: Record<FreshKind, string> = {
  modelled: SYS.mint,
  cached: SYS.yellow,
  offline: SYS.red,
  demo: SYS.purple,
};

const ABS_OPTS: Intl.DateTimeFormatOptions = {
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
};
const CLOCK_OPTS: Intl.DateTimeFormatOptions = {
  hour: 'numeric',
  minute: '2-digit',
};

/** "4:58 am" for today (in the place's zone), "19 Dec, 4:58 am" for any other day. */
function clock(
  iso: string | null,
  lang: Lang,
  timeZone?: string | null,
): string | null {
  const t = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(t)) return null;
  const zone = timeZone || deviceTimeZone();
  if (localDateKey(t, zone) !== localDateKey(Date.now(), zone))
    return formatInZone(t, zone, ABS_OPTS, lang);
  return formatInZone(t, zone, CLOCK_OPTS, lang);
}

/** The provider's own name ("Open-Meteo"), without the descriptive tail the data layer adds. A real name reads as a source; "Modelled" read as fake. */
const providerName = (source: string): string =>
  source.replace(/\s+modelled air data$/i, '').trim();

/** Re-render every 30 s so "5 min ago" stays true while the screen is visible and active. */
function useTick(ms = 30_000, active = true) {
  const [, set] = useState(0);
  useEffect(() => {
    if (!active) return;
    const bump = () => {
      if (typeof document === 'undefined' || !document.hidden)
        set((n) => n + 1);
    };
    const id = window.setInterval(bump, ms);
    const onVis = () => {
      if (!document.hidden) set((n) => n + 1);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [ms, active]);
}

/**
 * `refreshing`: a refresh is under way, so the line says "Updating…" (the dot breathes) and crossfades back to "Updated …" when it lands: the pull's spinner has an
 * answer on the page, and so does "Refresh now" in the sheet. `hidden`: the user is looking at another hour, so the line steps aside but keeps its room, and
 * nothing below it moves.
 */
export function FreshnessLine({
  fresh,
  onOpen,
  refreshing = false,
  hidden = false,
  scrubHour = null,
  nowHour = null,
  active = true,
  useful = null,
  plain = false,
}: {
  fresh: Fresh;
  onOpen: () => void;
  refreshing?: boolean;
  hidden?: boolean;
  scrubHour?: number | null;
  nowHour?: number | null;
  active?: boolean;
  /** What the air does next. Used only for live data: cached, offline and demo readings always say what they are. */
  useful?: string | null;
  /** Words only, no arrow: it says when the data came, and steps back. */
  plain?: boolean;
}) {
  const { s, lang } = useI18n();
  const reduce = useReducedMotion();
  useTick(30_000, active);
  const when = relativeTime(fresh.fetchedAt, lang);
  const kindLabel = s(PROV_KEY[fresh.kind]);
  const t = useCopy(COPY);
  const st = useCopy(STATION_COPY);
  const updating = useSteady(refreshing);
  const lead = fresh.station?.leading ? fresh.station : null;
  const leadAt = lead ? clock(lead.measuredAt, lang, fresh.timeZone) : null;
  const leadText = lead
    ? `${st('measuredAt', { name: stationName(lead.name).split(',')[0] })}, ${distanceShort(lead.distanceKm, st)}${leadAt ? ` · ${leadAt}` : ''}`
    : null;
  const scrubText =
    scrubHour != null
      ? t(nowHour != null && scrubHour < nowHour ? 'earlierAt' : 'forecastAt', {
          time: hourLabel(scrubHour, lang),
        })
      : null;
  const text = updating
    ? t('updating')
    : (scrubText ??
      (fresh.kind === 'modelled' ? useful : null) ??
      leadText ??
      (fresh.kind === 'demo'
        ? kindLabel
        : when
          ? fresh.kind === 'modelled'
            ? s('updatedWhen', { when })
            : `${s('updatedWhen', { when })} · ${kindLabel}`
          : kindLabel));
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      whileTap={{ scale: PRESS }}
      initial={false}
      animate={{
        opacity: hidden ? 0 : 1,
        transition: { duration: hidden ? DUR.swapOut : DUR.swapIn, ease: EASE },
      }}
      transition={PRESS_T}
      tabIndex={hidden ? -1 : undefined}
      aria-hidden={hidden || undefined}
      aria-haspopup="dialog"
      aria-label={`${text}. ${t('ariaLine')}`}
      data-chip={fresh.kind}
      className="app-focus"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        minHeight: 44,
        margin: '0 -8px',
        padding: '0 8px',
        border: 'none',
        background: 'transparent',
        cursor: 'pointer',
        touchAction: 'manipulation',
        WebkitTapHighlightColor: 'transparent',
        pointerEvents: hidden ? 'none' : undefined,
        ...bodyStyle(
          lang,
          plain && fresh.kind === 'modelled' ? 12 : TYPE.caption,
        ),
        color: COLORS.ink2,
      }}
    >
      {fresh.kind !== 'modelled' && (
        <motion.span
          aria-hidden="true"
          initial={false}
          animate={
            updating && !reduce
              ? {
                  opacity: [1, 0.3, 1],
                  transition: {
                    duration: 1.1,
                    repeat: Infinity,
                    ease: EASE_INOUT,
                  },
                }
              : {
                  opacity: updating ? 0.5 : 1,
                  transition: { duration: DUR.swapIn, ease: EASE },
                }
          }
          style={{
            width: 7,
            height: 7,
            borderRadius: 7,
            background: DOT[fresh.kind],
            flexShrink: 0,
          }}
        />
      )}
      {/* The words and the chevron change together, so the chevron fades with them instead of jumping to the new end of the line. */}
      <span
        style={{
          textAlign: 'left',
          // Data that is not live is never played down.
          opacity: plain && fresh.kind === 'modelled' ? 0.78 : 1,
        }}
      >
        <SwapText id={text}>
          <span
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            {text}
            {!plain && (
              <ChevronRight size={14} color={COLORS.ink3} aria-hidden="true" />
            )}
          </span>
        </SwapText>
      </span>
    </motion.button>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  const { lang } = useI18n();
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{ ...bodyStyle(lang, TYPE.caption), color: COLORS.ink2 }}>
        {label}
      </div>
      <div
        style={{
          ...bodyStyle(lang, TYPE.bodyL),
          fontWeight: 600,
          marginTop: 2,
          overflowWrap: 'anywhere',
        }}
      >
        {value}
      </div>
    </div>
  );
}

/** The sheet answers one question, "can I trust this number?": how fresh it is (large), what it is (one plain sentence), then the four facts behind it. */
export function FreshnessSheet({
  open,
  onClose,
  fresh,
  onRefresh,
}: {
  open: boolean;
  onClose: () => void;
  fresh: Fresh;
  onRefresh: () => void;
}) {
  const { s, lang } = useI18n();
  const t = useCopy(COPY);
  const st = useCopy(STATION_COPY);
  const station = fresh.station ?? null;
  const lead = station?.leading ? station : null;
  const stationVars = station
    ? {
        name: stationName(station.name),
        dist: distanceText(station.distanceKm, st),
      }
    : undefined;
  const fetched = open ? clock(fresh.fetchedAt, lang, fresh.timeZone) : null;
  const rel = open ? relativeTime(fresh.fetchedAt, lang) : null;
  const reading = open
    ? clock(lead ? lead.measuredAt : fresh.readingAt, lang, fresh.timeZone)
    : null;
  const modelled = fresh.kind === 'modelled';
  const head = lead
    ? (relativeTime(lead.measuredAt, lang) ?? t('unknown'))
    : modelled
      ? rel
        ? s('updatedWhen', { when: rel })
        : t('unknown')
      : fresh.kind === 'offline'
        ? t('headOffline')
        : fresh.kind === 'cached'
          ? t('headCached')
          : t('headDemo');
  const what =
    fresh.kind === 'demo'
      ? t('demo')
      : fresh.kind === 'offline'
        ? t('offline')
        : fresh.kind === 'cached'
          ? t('cached')
          : t('modelled');
  const source = lead
    ? 'CPCB'
    : fresh.kind === 'demo'
      ? s(PROV_KEY.demo)
      : providerName(fresh.source) || s(PROV_KEY[fresh.kind]);
  return (
    <Overlay>
      <Tray open={open} onClose={onClose} title={t('title')} height={620}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              aria-hidden="true"
              style={{
                width: 10,
                height: 10,
                borderRadius: 10,
                background: DOT[fresh.kind],
                flexShrink: 0,
              }}
            />
            <div
              style={{
                ...displayStyle(lang, TYPE.title - 4, 600),
                minWidth: 0,
              }}
            >
              {head}
            </div>
          </div>
          <div style={{ marginTop: SP.lg }}>
            {modelled && (
              <div style={{ ...bodyStyle(lang, TYPE.bodyL), fontWeight: 600 }}>
                {lead ? st('trustMeasured') : t('trustModelled')}
              </div>
            )}
            <p
              style={{
                ...bodyStyle(lang, TYPE.body),
                color: COLORS.ink2,
                margin: modelled ? '2px 0 0' : 0,
                lineHeight: 1.45,
              }}
            >
              {lead ? st('measuredBody', stationVars) : what}
            </p>
            {station && !lead && (
              <p
                style={{
                  ...bodyStyle(lang, TYPE.body),
                  color: COLORS.ink2,
                  margin: '10px 0 0',
                  lineHeight: 1.45,
                }}
              >
                {st('measuredBodyBeside', stationVars)}
              </p>
            )}
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: `${SP.xl}px ${SP.xl}px`,
              marginTop: SP.xxl,
              paddingTop: SP.xl,
              borderTop: `1px solid ${COLORS.hairline}`,
            }}
          >
            {station?.indiaAqi != null && (
              <Fact
                label={st('indiaLabel')}
                value={`${station.indiaAqi} · ${bandText(indiaBand(station.indiaAqi), st)}`}
              />
            )}
            {fresh.pmNow != null && modelled && (
              <Fact
                label={st('pmLabel')}
                value={`${Math.round(fresh.pmNow)} µg/m³`}
              />
            )}
            <Fact label={t('source')} value={source} />
            <Fact label={t('place')} value={fresh.locationLabel} />
            {fresh.kind !== 'demo' && (
              <Fact label={t('readingFor')} value={reading ?? t('unknown')} />
            )}
            <Fact label={t('fetched')} value={fetched ?? t('unknown')} />
          </div>
          {fresh.hasForecast && (
            <p
              style={{
                ...bodyStyle(lang, TYPE.caption),
                color: COLORS.ink2,
                margin: `${SP.xl}px 0 0`,
              }}
            >
              {t('aheadBody')}
            </p>
          )}
          <motion.button
            type="button"
            className="app-focus"
            whileTap={{ scale: PRESS }}
            transition={PRESS_T}
            onClick={() => {
              onRefresh();
              onClose();
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              width: '100%',
              minHeight: 52,
              marginTop: SP.xxl,
              border: 'none',
              borderRadius: 999,
              background: COLORS.ink,
              cursor: 'pointer',
              touchAction: 'manipulation',
              ...bodyStyle(lang, TYPE.body),
              color: '#fff',
              fontWeight: 600,
            }}
          >
            <RefreshCw size={16} aria-hidden="true" /> {t('refresh')}
          </motion.button>
          <p
            style={{
              ...bodyStyle(lang, TYPE.caption),
              color: COLORS.ink2,
              margin: `${SP.lg}px 0 0`,
              textAlign: 'center',
            }}
          >
            {t('disclaimer')}
          </p>
        </div>
      </Tray>
    </Overlay>
  );
}
