/** One place in the list: a row, or a tile among the saved places of a card. */
import type { CSSProperties, ReactNode } from 'react';
import { usePlaces } from '../../context/PlacesContext';
import { formatDistance, usePrefs } from '../../hooks/usePrefs';
import { localeFor } from '../../i18n/catalog';
import { useI18n } from '../../i18n/useI18n';
import { distanceKm } from '../../lib/geo/distance';
import { gpsSubtitle, isGpsPlace } from '../../lib/geo/gpsPlace';
import { normaliseText } from '../../lib/geo/search';
import { useCopy } from '../copy';
import { bandOf, placeTitle } from '../helpers';
import { COLORS, TYPE, bodyStyle } from '../theme';
import { CATEGORY_KEY, KindTile } from './PlaceKind';
import {
  AqiBadge,
  AqiPending,
  Highlighted,
  PlaceRow,
  PlaceTile,
} from './SearchRows';
import { SEARCH_COPY } from './copy';
import type { PlaceItem } from './types';

/** "Bengaluru, Karnataka" under "Bengaluru" says Bengaluru twice. */
const areaLine = (name: string, area: string) => {
  const rest = area.startsWith(`${name}, `)
    ? area.slice(name.length + 2)
    : area;
  return normaliseText(rest) === normaliseText(name) ? '' : rest;
};
const ELLIPSIS: CSSProperties = {
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
};

export function SearchResult({
  item,
  id,
  first,
  active,
  query,
  enter,
  tile,
  any,
  origin,
  aqi,
  aqiLoading,
  reduce,
  onPick,
}: {
  item: PlaceItem;
  id: string;
  first: boolean;
  active: boolean;
  /** What was typed, or '' before that. */
  query: string;
  /** Fades in at this place in the row order; null when simply there. */
  enter: { index: number } | null;
  tile: boolean;
  /** Any kind of place: says what it is and how far, not how clean. */
  any: boolean;
  origin: { latitude: number; longitude: number };
  aqi: number | null | undefined;
  aqiLoading: boolean;
  reduce: boolean;
  onPick: () => void;
}) {
  const { s, lang } = useI18n();
  const t = useCopy(SEARCH_COPY);
  const { activePlace } = usePlaces();
  const { prefs } = usePrefs();
  const p = item.place;
  const saved = item.type === 'saved';
  const current = saved && p.id === activePlace.id;
  const title = saved ? placeTitle(item.place, s).title : p.name;
  const areaText =
    saved && isGpsPlace(p) ? gpsSubtitle(p) : areaLine(p.name, p.area);
  const category = 'category' in p ? p.category : undefined;

  /** Second line of a row: the area, plus a quiet "Saved" tag when a typed result is one of the visitor's places. */
  const subLine = (line: string, saved: boolean) =>
    line || saved ? (
      <>
        {line && <span style={ELLIPSIS}>{line}</span>}
        {saved && (
          <span style={{ flexShrink: 0, fontWeight: 500 }}>
            {t('savedTag')}
          </span>
        )}
      </>
    ) : undefined;

  const trailing = (): ReactNode => {
    if (any) {
      const km = distanceKm(origin, item.place);
      if (current || km < 0.1) return null;
      const d = formatDistance(km, prefs.units);
      const n = Number(d.value);
      const value =
        n >= 10 ? Math.round(n).toLocaleString(localeFor(lang)) : d.value;
      return (
        <span
          style={{
            ...bodyStyle(lang, TYPE.caption),
            color: COLORS.ink2,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {value} {d.unit}
        </span>
      );
    }
    return typeof aqi === 'number' ? (
      <AqiBadge
        aqi={aqi}
        label={t('aqi', { n: aqi, band: s(bandOf(aqi).label) })}
      />
    ) : aqi === undefined && aqiLoading ? (
      <AqiPending />
    ) : null;
  };

  if (tile)
    return (
      <PlaceTile
        id={id}
        title={title}
        sub={areaText}
        aqi={typeof aqi === 'number' ? aqi : null}
        pending={aqi === undefined && aqiLoading}
        aqiLabel={
          typeof aqi === 'number'
            ? t('aqi', { n: aqi, band: s(bandOf(aqi).label) })
            : ''
        }
        active={active}
        current={current}
        currentLabel={t('current')}
        onPick={onPick}
      />
    );
  return (
    <PlaceRow
      id={id}
      first={first}
      active={active}
      stale={item.stale}
      reduce={reduce}
      enter={enter}
      title={query ? <Highlighted text={title} query={query} /> : title}
      current={current}
      currentLabel={t('current')}
      leading={any ? <KindTile category={category} /> : undefined}
      sub={subLine(
        any && category
          ? [t(CATEGORY_KEY[category]), areaText].filter(Boolean).join(' · ')
          : areaText,
        saved && !!query,
      )}
      trailing={trailing()}
      onPick={onPick}
    />
  );
}
