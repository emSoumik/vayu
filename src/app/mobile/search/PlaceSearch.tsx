/**
 * Place search: a field and one list that answers it. Used full-height in a sheet (PlaceChooser) and inline on a page (onboarding).
 *
 * Empty field: Use my location, Saved places (live AQI), Recent searches. Typing: places worldwide, saved ones marked "Saved".
 * One tap picks. The field is a combobox over the rows: Up/Down move, Enter picks the highlighted row (the top result by
 * default, never a row left over from an earlier query), Esc closes. Hindi IMEs commit with Enter, so Enter is
 * ignored while composing.
 */
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  BedDouble,
  Bus,
  GraduationCap,
  HeartPulse,
  Landmark,
  Loader2,
  LocateFixed,
  MapPin,
  Milestone,
  Plane,
  Search,
  ShoppingBag,
  TrainFront,
  TreePine,
  UtensilsCrossed,
  WifiOff,
  X,
} from 'lucide-react';
import type { LocationPoint } from '../../data/navigation';
import type { SavedPlace } from '../../data/profile';
import { gpsSubtitle, isGpsPlace } from '../../lib/geo/gpsPlace';
import { findDuplicatePlace, usePlaces } from '../../context/PlacesContext';
import { useCitySearch } from '../../hooks/useCitySearch';
import { useHere } from '../../hooks/useHere';
import { useI18n } from '../../i18n/useI18n';
import { localeFor } from '../../i18n/catalog';
import { useOnlineStatus } from '../../lib/air/connectivity';
import { distanceKm, nearestWithin } from '../../lib/geo/distance';
import { formatDistance, usePrefs } from '../../hooks/usePrefs';
import { rememberFix } from '../../lib/geo/lastFix';
import {
  pickToPlace,
  readPicks,
  recordPick,
  type PlacePick,
} from '../../lib/geo/pickHistory';
import { applyAffinity } from '../../lib/geo/placeRank';
import { reverseLocality, type PlaceCategory } from '../../lib/geo/places';
import {
  addRecent,
  clearRecents,
  readRecents,
  type RecentPlace,
} from '../../lib/geo/recent';
import {
  meetsMinQuery,
  normaliseText,
  type GeoPlace,
} from '../../lib/geo/search';
import { isApproximate, nameForFix } from '../../lib/geo/position';
import { useGeolocation } from '../../lib/geo/useGeolocation';
import { useHomeCountry } from '../../lib/geo/useHomeCountry';
import { usePlaceAqi } from '../../lib/geo/usePlaceAqi';
import { bandOf, placeLabel, placeTitle } from '../helpers';
import { useCopy } from '../copy';
import {
  INNER_FILL,
  PRESS,
  PRESS_T,
  SHEET,
  SP,
  TYPE,
  COLORS,
  bodyStyle,
} from '../theme';
import { ACCENT_TEXT } from '../you/YouParts';
import { SEARCH_COPY } from './copy';
import {
  AqiBadge,
  AqiPending,
  Highlighted,
  PlaceRow,
  PlaceTile,
  SectionHead,
  SkeletonRows,
} from './SearchRows';
import { srOnly } from '../chrome/srOnly';

export interface PlacePickMeta {
  fromSaved: boolean;
  isNew: boolean;
  name: string;
  area?: string;
  timeZone?: string;
  country?: string;
  countryCode?: string;
  /** The point is the visitor's own position (named after the nearest locality). */
  fromGps?: boolean;
  /** The device only gave an approximate position (see lib/geo/position). */
  approximate?: boolean;
  category?: PlaceCategory;
}

export interface PlaceSearchProps {
  /** 'city' (default): cities worldwide with live AQI. 'any': stations, restaurants, streets, areas and cities, ranked near the active place. */
  scope?: 'city' | 'any';
  /** Called once with the chosen place (saved, search result, or GPS). A saved pick carries the saved place's own coordinates. */
  onPick: (point: LocationPoint, meta: PlacePickMeta) => void;
  /** 'sheet': full-height modal body (field + Cancel at the top). 'inline': embeds in a page/card (onboarding), same behaviour without Cancel. 'card': a small card over a map, with the field under the list so it stays put while the list grows. */
  mode: 'sheet' | 'inline' | 'card';
  /** Offer "Use my location". Off for a destination: nobody travels to where they already are. */
  gps?: boolean;
  /** Sheet only. */
  onCancel?: () => void;
  /** Default: on in a sheet, off inline. */
  autoFocus?: boolean;
  /** Inline only: maximum height of the results area (px). */
  maxHeight?: number;
}

type Item =
  | { type: 'gps'; key: string; stale: false }
  | { type: 'saved'; key: string; stale: boolean; place: SavedPlace }
  | { type: 'result'; key: string; stale: boolean; place: GeoPlace }
  | { type: 'recent'; key: string; stale: false; place: RecentPlace };

interface Section {
  key: string;
  label?: string;
  action?: ReactNode;
  items: Item[];
}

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

/** A result this close to a saved place IS that place. */
const SAME_PLACE_KM = 1;
/** In place search, a station or café this close to a saved place (about the same building) is that place. */
const POI_SAME_PLACE_KM = 0.03;
const NO_POINTS: never[] = [];
const deviceZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
};

const STYLE = `
  .place-search-field:focus-within{outline:2px solid ${COLORS.ink};outline-offset:2px;box-shadow:0 0 0 4px rgba(255,255,255,0.75)}
  .place-search-field input::placeholder{color:${COLORS.ink3};opacity:1}
  .place-search-field input::-webkit-search-cancel-button,.place-search-field input::-webkit-search-decoration{-webkit-appearance:none;appearance:none}
  .place-search-press{opacity:0;transition:opacity 120ms cubic-bezier(0.23,1,0.32,1)}
  .place-search-row:active .place-search-press{opacity:1 !important}
  .place-search-body{transition:transform 140ms cubic-bezier(0.23,1,0.32,1);transform-origin:center}
  .place-search-row:active .place-search-body{transform:scale(0.985)}
  @keyframes placeSearchPulse{0%,100%{opacity:1}50%{opacity:.55}}
  @keyframes placeSearchSpin{to{transform:rotate(360deg)}}
  @media (prefers-reduced-motion:no-preference){.place-search-pulse{animation:placeSearchPulse 1.6s ease-in-out infinite}.place-search-spin{animation:placeSearchSpin .85s linear infinite}}
  @media (prefers-reduced-motion:reduce){.place-search-row:active .place-search-body{transform:none}}
  @media (hover:hover) and (pointer:fine){.place-search-row:hover .place-search-hover{opacity:1 !important}}
`;
const CATEGORY_ICON: Record<PlaceCategory, typeof MapPin> = {
  station: TrainFront,
  busStop: Bus,
  busStation: Bus,
  airport: Plane,
  food: UtensilsCrossed,
  shop: ShoppingBag,
  health: HeartPulse,
  school: GraduationCap,
  park: TreePine,
  hotel: BedDouble,
  worship: Landmark,
  street: Milestone,
  area: MapPin,
  place: MapPin,
};
const CATEGORY_KEY: Record<
  PlaceCategory,
  | 'catStation'
  | 'catBusStop'
  | 'catBusStation'
  | 'catAirport'
  | 'catFood'
  | 'catShop'
  | 'catHealth'
  | 'catSchool'
  | 'catPark'
  | 'catHotel'
  | 'catWorship'
  | 'catStreet'
  | 'catArea'
  | 'catPlace'
> = {
  station: 'catStation',
  busStop: 'catBusStop',
  busStation: 'catBusStation',
  airport: 'catAirport',
  food: 'catFood',
  shop: 'catShop',
  health: 'catHealth',
  school: 'catSchool',
  park: 'catPark',
  hotel: 'catHotel',
  worship: 'catWorship',
  street: 'catStreet',
  area: 'catArea',
  place: 'catPlace',
};

export function PlaceSearch({
  onPick,
  mode,
  scope = 'city',
  gps = true,
  onCancel,
  autoFocus,
  maxHeight,
}: PlaceSearchProps) {
  const { s, lang } = useI18n();
  const t = useCopy(SEARCH_COPY);
  const reduce = !!useReducedMotion();
  const online = useOnlineStatus();
  const { places, activePlace } = usePlaces();
  const home = useHomeCountry();
  const geo = useGeolocation();
  const uid = useId();
  const input = useRef<HTMLInputElement>(null);
  const alive = useRef(true);
  const touchY = useRef(0);
  const [q, setQ] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const [recents, setRecents] = useState<RecentPlace[]>(() =>
    readRecents(scope),
  );
  const [cursorState, setCursorState] = useState<{
    key: string;
    index: number;
  } | null>(null);
  const sheet = mode !== 'inline';
  const card = mode === 'card';
  const formPadX = sheet ? SHEET.padX : SP.lg;
  const listPad = card
    ? `0 ${SHEET.padX - 12}px ${SP.sm}px`
    : sheet
      ? `${SP.sm}px ${SHEET.padX - 12}px calc(${SP.xl}px + var(--vw-edge-bottom, env(safe-area-inset-bottom, 0px)))`
      : `${SP.sm}px ${SP.sm}px ${SP.md}px`;
  const query = q.trim();
  const typed = query.length > 0;
  const any = scope === 'any';
  const { prefs } = usePrefs();
  const [naming, setNaming] = useState(false);
  // Routes ranks "nearest" from where the visitor is (GPS if already allowed, else the last fix, else the active place) and learns from picks.
  const origin = useHere(activePlace, { enabled: any });
  const [picks, setPicks] = useState<PlacePick[]>(() =>
    any ? readPicks() : [],
  );
  const [now] = useState(() => Date.now());
  const search = useCitySearch(q, {
    lang,
    home,
    enabled: online,
    scope,
    near: any ? origin : activePlace,
  });
  const optionId = (i: number) => `${uid}-opt-${i}`;

  useEffect(() => {
    alive.current = true;
    const coarse =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(pointer: coarse)').matches;
    if ((autoFocus ?? sheet) && !coarse)
      input.current?.focus({ preventScroll: true });
    return () => {
      alive.current = false;
    };
    // mount only: the focus request is for the first paint
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sections = useMemo<Section[]>(() => {
    const mine: Section = {
      key: 'gps',
      items: [{ type: 'gps', key: 'gps', stale: false }],
    };
    if (!typed) {
      // In a card the places come first: choosing one of them is what it is mostly opened for.
      const out: Section[] = gps && !card ? [mine] : [];
      if (places.length)
        out.push({
          key: 'saved',
          label: s('locSaved'),
          items: places.map((place) => ({
            type: 'saved',
            key: `s:${place.id}`,
            stale: false,
            place,
          })),
        });
      const rest = recents.filter(
        (r) => !nearestWithin(places, r, SAME_PLACE_KM),
      );
      if (rest.length)
        out.push({
          key: 'recent',
          label: t('recent'),
          action: (
            <button
              type="button"
              className="app-focus"
              aria-label={t('clearRecent')}
              onClick={() => {
                clearRecents(scope);
                setRecents([]);
              }}
              style={{
                ...bodyStyle(lang, TYPE.caption),
                fontWeight: 500,
                color: COLORS.accent,
                background: 'none',
                border: 0,
                cursor: 'pointer',
                minHeight: 44,
                minWidth: 44,
                padding: '0 4px',
                margin: '-12px 0',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                touchAction: 'manipulation',
              }}
            >
              {s('clear')}
            </button>
          ),
          items: rest.map((place) => ({
            type: 'recent',
            key: `r:${place.id}`,
            stale: false,
            place,
          })),
        });
      if (gps && card) out.push(mine);
      return out;
    }
    const nq = normaliseText(query);
    const used = new Set<string>();
    const items: Item[] = [];
    // Saved places that match by name or by their first area segment come first, marked "Saved" in the row.
    for (const place of places) {
      const hood = place.area.split(',')[0] ?? '';
      if (
        [
          placeTitle(place, s).title,
          placeLabel(place.name, s),
          place.name,
          hood,
        ].some((v) => normaliseText(v).includes(nq))
      ) {
        items.push({
          type: 'saved',
          key: `s:${place.id}`,
          stale: false,
          place,
        });
        used.add(place.id);
      }
    }
    const raw = search.loading ? (search.previous ?? []) : search.results;
    const shown = any
      ? applyAffinity(raw, picks, {
          query,
          here: origin,
          now,
          toRow: pickToPlace,
        })
      : raw;
    for (const place of shown) {
      // A city or area right on a saved place IS that place; a station or café next to Home is not Home.
      const settlement =
        !place.category ||
        place.category === 'place' ||
        place.category === 'area';
      const saved = nearestWithin(
        places,
        place,
        any && !settlement ? POI_SAME_PLACE_KM : SAME_PLACE_KM,
      );
      if (saved) {
        if (!used.has(saved.id)) {
          items.push({
            type: 'saved',
            key: `s:${saved.id}`,
            stale: search.loading,
            place: saved,
          });
          used.add(saved.id);
        }
        continue;
      }
      items.push({
        type: 'result',
        key: `g:${place.id}`,
        stale: search.loading,
        place,
      });
    }
    const found: Section = { key: 'results', items };
    return gps && card ? [found, mine] : [found];
  }, [
    typed,
    query,
    places,
    recents,
    search.loading,
    search.previous,
    search.results,
    s,
    t,
    lang,
    any,
    scope,
    picks,
    origin,
    now,
    gps,
    card,
  ]);

  const flat = useMemo(() => sections.flatMap((sec) => sec.items), [sections]);
  /** Everything but "use my location", which is there whatever was typed. */
  const found = flat.filter((i) => i.type !== 'gps').length;
  const rowsKey = flat.map((i) => i.key).join('|');
  const cursor = cursorState?.key === rowsKey ? cursorState.index : null;
  const activeIndex = cursor ?? (typed && found > 0 && !flat[0].stale ? 0 : -1);

  const points = useMemo(
    () => flat.flatMap((i) => (i.type === 'gps' ? [] : [i.place])),
    [flat],
  );
  // Searching any place (Routes) is about where it is, not how clean it is: no AQI requests for the list.
  const { aqiFor, loading: aqiLoading } = usePlaceAqi(any ? NO_POINTS : points);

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

  const deliver = (point: LocationPoint, meta: PlacePickMeta) => {
    if (meta.fromGps)
      rememberFix({ latitude: point.lat, longitude: point.lng });
    onPick(point, meta);
    if (!sheet) setQ('');
  };

  const gpsLocating = geo.status === 'locating' || naming;

  const pick = async (item: Item) => {
    if (item.type === 'gps') {
      if (gpsLocating) return;
      const c = await geo.locate();
      if (!c || !alive.current) return;
      // Name the spot after the nearest locality instead of showing coordinates; "My location" only if that can't be found in time.
      setNaming(true);
      const here = await reverseLocality(c.latitude, c.longitude, {
        lang,
        timeoutMs: 2500,
      });
      if (!alive.current) return;
      setNaming(false);
      const approximate = isApproximate(c);
      const spot = here ? nameForFix(here, approximate) : null;
      const name = spot?.name ?? s('myLocation');
      deliver(
        { name, lat: c.latitude, lng: c.longitude },
        {
          fromSaved: false,
          isNew: !findDuplicatePlace(places, c),
          name,
          ...(spot?.area ? { area: spot.area } : {}),
          timeZone: deviceZone(),
          fromGps: true,
          ...(approximate ? { approximate } : {}),
        },
      );
      return;
    }
    const p = item.place;
    if (item.type === 'saved') {
      deliver(
        { name: p.name, lat: p.latitude, lng: p.longitude },
        {
          fromSaved: true,
          isNew: false,
          name: p.name,
          area: p.area,
          timeZone: p.timeZone,
          country: p.country,
          countryCode: p.countryCode,
        },
      );
      return;
    }
    const meta = {
      name: p.name,
      area: p.area,
      timeZone: p.timeZone,
      country: p.country,
      countryCode: p.countryCode,
      ...('category' in p && p.category ? { category: p.category } : {}),
    };
    setRecents(
      addRecent(scope, {
        id: item.type === 'result' ? String(p.id) : p.id,
        ...meta,
        area: p.area,
        latitude: p.latitude,
        longitude: p.longitude,
      }),
    );
    if (any)
      setPicks(
        recordPick(
          {
            id: String(p.id),
            ...meta,
            latitude: p.latitude,
            longitude: p.longitude,
          },
          query,
        ),
      );
    deliver(
      { name: p.name, lat: p.latitude, lng: p.longitude },
      { fromSaved: false, isNew: !findDuplicatePlace(places, p), ...meta },
    );
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!flat.length) return;
      setCursorState({
        key: rowsKey,
        index:
          e.key === 'ArrowDown'
            ? Math.min(activeIndex + 1, flat.length - 1)
            : Math.max(activeIndex - 1, 0),
      });
    } else if (e.key === 'Enter') {
      const item = flat[activeIndex];
      if (item && !item.stale) {
        e.preventDefault();
        void pick(item);
      }
    } else if (e.key === 'Escape' && !sheet && q) {
      e.stopPropagation();
      setQ('');
    }
  };
  useEffect(() => {
    if (cursor == null) return;
    document
      .getElementById(optionId(cursor))
      ?.scrollIntoView({ block: 'nearest' });
    // optionId is derived from uid
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cursor]);

  // The first result set of a visit fades in row by row; later keystrokes just update the list.
  const hadRows = useRef(false);
  const stagger = !hadRows.current;
  useEffect(() => {
    hadRows.current = typed && flat.some((i) => i.type !== 'gps' && !i.stale);
  });

  const short = typed && !meetsMinQuery(query);
  const noMatch =
    typed &&
    !short &&
    online &&
    !search.loading &&
    !search.error &&
    found === 0;
  const announce = !typed
    ? ''
    : search.loading && online
      ? s('loading')
      : !online
        ? t('offline')
        : search.error
          ? s('searchError')
          : found === 0
            ? s('searchEmpty', { q: query })
            : found === 1
              ? t('foundOne')
              : t('foundMany', { n: found });

  const gpsLabel = naming
    ? t('gpsNaming')
    : geo.status === 'locating'
      ? s('locLocating')
      : s('locUseMine');
  const gpsNote =
    geo.status === 'insecure'
      ? t('gpsInsecure')
      : geo.status === 'denied'
        ? t('gpsDenied')
        : geo.status === 'unavailable'
          ? s('locUnavailable')
          : null;

  const trailing = (item: Item): ReactNode => {
    if (item.type === 'gps') return null;
    const here = item.type === 'saved' && item.place.id === activePlace.id;
    if (any) {
      const km = distanceKm(origin, item.place);
      if (here || km < 0.1) return null;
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
    const aqi = aqiFor(item.place);
    const badge =
      typeof aqi === 'number' ? (
        <AqiBadge
          aqi={aqi}
          label={t('aqi', { n: aqi, band: s(bandOf(aqi).label) })}
        />
      ) : aqi === undefined && aqiLoading ? (
        <AqiPending />
      ) : null;
    return badge;
  };

  let offset = 0;
  const listIds = sections.map((sec) => `${uid}-lb-${sec.key}`).join(' ');

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: card ? 'column-reverse' : 'column',
        minHeight: 0,
        flex: sheet || maxHeight == null ? 1 : undefined,
      }}
    >
      <style>{STYLE}</style>
      <form
        role="search"
        onSubmit={(e) => e.preventDefault()}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: SP.xs,
          padding: card
            ? `${SP.sm}px ${SP.md}px ${SP.md}px`
            : `0 ${formPadX}px ${SP.sm}px`,
          flexShrink: 0,
          margin: 0,
        }}
      >
        <div
          className="place-search-field"
          onClick={() => input.current?.focus()}
          style={{
            flex: 1,
            minWidth: 0,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            height: card ? 56 : 48,
            boxSizing: 'border-box',
            padding: '0 4px 0 16px',
            borderRadius: card ? 20 : 999,
            background: INNER_FILL,
            cursor: 'text',
          }}
        >
          <Search
            size={18}
            strokeWidth={1.75}
            color={COLORS.ink2}
            aria-hidden="true"
            style={{ flexShrink: 0 }}
          />
          <input
            ref={input}
            role="combobox"
            aria-expanded="true"
            aria-controls={listIds}
            aria-activedescendant={
              activeIndex >= 0 ? optionId(activeIndex) : undefined
            }
            aria-autocomplete="list"
            aria-label={any ? t('placeholderAny') : s('locSearch')}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={any ? t('placeholderAny') : s('locSearch')}
            type="search"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="words"
            spellCheck={false}
            data-1p-ignore=""
            data-lpignore="true"
            style={{
              flex: 1,
              minWidth: 0,
              height: 48,
              padding: 0,
              border: 0,
              outline: 'none',
              background: 'transparent',
              fontSize: 16,
              fontFamily: 'inherit',
              color: COLORS.ink,
              textOverflow: 'ellipsis',
            }}
          />
          <span
            style={{
              width: 44,
              height: 44,
              flexShrink: 0,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {q && (
              <motion.button
                type="button"
                aria-label={s('clear')}
                onMouseDown={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.stopPropagation();
                  setQ('');
                  input.current?.focus({ preventScroll: true });
                }}
                whileTap={{ scale: PRESS }}
                transition={PRESS_T}
                className="app-focus"
                style={{
                  width: 44,
                  height: 44,
                  border: 0,
                  background: 'transparent',
                  color: COLORS.ink2,
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                  touchAction: 'manipulation',
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: 10,
                    display: 'grid',
                    placeItems: 'center',
                    background: 'rgba(16,22,43,0.62)',
                    color: COLORS.white,
                  }}
                >
                  <X size={12} strokeWidth={2.25} />
                </span>
              </motion.button>
            )}
          </span>
        </div>
        {sheet && onCancel && (
          <motion.button
            type="button"
            onClick={onCancel}
            whileTap={{ scale: PRESS }}
            transition={PRESS_T}
            className="app-focus"
            style={{
              ...bodyStyle(lang, TYPE.bodyL),
              flexShrink: 0,
              minHeight: 44,
              padding: '0 4px 0 8px',
              border: 0,
              background: 'transparent',
              color: ACCENT_TEXT,
              cursor: 'pointer',
              touchAction: 'manipulation',
              fontWeight: 500,
            }}
          >
            {s('cancel')}
          </motion.button>
        )}
      </form>
      {card && gps && (
        <div
          role="listbox"
          id={`${uid}-lb-gps`}
          aria-label={s('locUseMine')}
          style={{ flexShrink: 0, padding: `${SP.sm}px ${SP.sm}px 0` }}
        >
          <GpsRow
            id={optionId(flat.length - 1)}
            active={activeIndex === flat.length - 1}
            label={gpsLabel}
            note={gpsNote}
            locating={gpsLocating}
            onPick={() => void pick(flat[flat.length - 1])}
          />
        </div>
      )}

      <span
        aria-hidden="true"
        style={{
          flex: 'none',
          height: 'var(--border-hairline, 1px)',
          background: COLORS.hairline,
          opacity: scrolled ? 1 : 0,
          transition: reduce
            ? 'none'
            : 'opacity 160ms cubic-bezier(0.23,1,0.32,1)',
          pointerEvents: 'none',
        }}
      />
      <div role="status" aria-live="polite" style={srOnly}>
        {announce}
      </div>

      <div
        className="app-scroll"
        data-place-search-scroll=""
        onScroll={(e) => {
          const el = e.currentTarget;
          if (el.scrollLeft !== 0) el.scrollLeft = 0;
          const next = el.scrollTop > 2;
          if (next !== scrolled) setScrolled(next);
        }}
        onTouchStart={(e) => (touchY.current = e.touches[0]?.clientY ?? 0)}
        onTouchMove={(e) => {
          // Dragging the list puts the keyboard away, like every iOS list.
          if (
            Math.abs((e.touches[0]?.clientY ?? 0) - touchY.current) > 12 &&
            document.activeElement === input.current
          )
            input.current?.blur();
        }}
        style={{
          // A card holds one height while you type, so it does not twitch with every new list.
          flex:
            card && typed
              ? '0 1 320px'
              : sheet || maxHeight == null
                ? '1 1 auto'
                : undefined,
          minHeight: 0,
          maxHeight: sheet ? undefined : maxHeight,
          overflowX: 'hidden',
          overflowY: 'auto',
          overscrollBehaviorX: 'none',
          overscrollBehaviorY: 'contain',
          touchAction: 'pan-y pinch-zoom',
          WebkitOverflowScrolling: 'touch',
          padding: listPad,
        }}
      >
        {typed && !online && (
          <Notice
            icon={<WifiOff size={18} strokeWidth={1.75} aria-hidden="true" />}
          >
            {t('offline')}
          </Notice>
        )}

        {sections.map((sec) => {
          const base = offset;
          offset += sec.items.length;
          if (card && sec.key === 'gps') return null;
          const headId = `${uid}-h-${sec.key}`;
          const tiles = card && !any && sec.key === 'saved';
          return (
            <div key={sec.key}>
              {sec.label && !tiles && (
                <SectionHead id={headId} action={sec.action}>
                  {sec.label}
                </SectionHead>
              )}
              <div
                role="listbox"
                id={`${uid}-lb-${sec.key}`}
                aria-labelledby={sec.label && !tiles ? headId : undefined}
                aria-label={
                  sec.label
                    ? tiles
                      ? sec.label
                      : undefined
                    : sec.key === 'gps'
                      ? s('locUseMine')
                      : t('results')
                }
                style={
                  tiles
                    ? {
                        display: 'grid',
                        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                        gap: SP.sm,
                        margin: `${SP.xs}px 4px ${SP.md}px`,
                      }
                    : undefined
                }
              >
                {sec.items.map((item, i) => {
                  const index = base + i;
                  const id = optionId(index);
                  if (item.type === 'gps')
                    return (
                      <GpsRow
                        key={item.key}
                        id={id}
                        active={activeIndex === index}
                        label={gpsLabel}
                        note={gpsNote}
                        locating={gpsLocating}
                        onPick={() => void pick(item)}
                      />
                    );
                  const p = item.place;
                  const gpsRow = item.type === 'saved' && isGpsPlace(p);
                  const title =
                    item.type === 'saved'
                      ? placeTitle(item.place, s).title
                      : p.name;
                  const areaText = gpsRow
                    ? gpsSubtitle(p)
                    : areaLine(p.name, p.area);
                  if (tiles) {
                    const aqi = aqiFor(p);
                    return (
                      <PlaceTile
                        key={item.key}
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
                        active={activeIndex === index}
                        current={p.id === activePlace.id}
                        currentLabel={t('current')}
                        onPick={() => void pick(item)}
                      />
                    );
                  }
                  return (
                    <PlaceRow
                      key={item.key}
                      id={id}
                      first={i === 0}
                      active={activeIndex === index}
                      stale={item.stale}
                      reduce={reduce}
                      enter={
                        typed && stagger && !item.stale ? { index: i } : null
                      }
                      title={
                        typed ? (
                          <Highlighted text={title} query={query} />
                        ) : (
                          title
                        )
                      }
                      current={
                        item.type === 'saved' &&
                        item.place.id === activePlace.id
                      }
                      currentLabel={t('current')}
                      leading={
                        any ? (
                          <KindTile
                            category={'category' in p ? p.category : undefined}
                          />
                        ) : undefined
                      }
                      sub={subLine(
                        any && 'category' in p && p.category
                          ? [t(CATEGORY_KEY[p.category]), areaText]
                              .filter(Boolean)
                              .join(' · ')
                          : areaText,
                        item.type === 'saved' && typed,
                      )}
                      trailing={trailing(item)}
                      onPick={() => void pick(item)}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}

        {typed &&
          online &&
          search.loading &&
          search.previous === null &&
          !short && <SkeletonRows count={found ? 2 : 3} label={s('loading')} />}
        {typed && online && search.error && (
          <Notice action={{ label: s('retry'), onClick: search.retry }}>
            {s('searchError')}
          </Notice>
        )}
        {noMatch && (
          <EmptyNote
            title={s('searchEmpty', { q: query })}
            tip={any ? t('tipAny') : t('tip')}
          />
        )}
        {short && found === 0 && <EmptyNote title={s('searchHint')} />}
        {!typed && places.length === 0 && recents.length === 0 && (
          <p
            style={{
              margin: `${SP.xl}px 0 0`,
              textAlign: 'center',
              ...bodyStyle(lang, TYPE.body),
              color: COLORS.ink2,
              textWrap: 'balance',
            }}
          >
            {s('noPlacesHint')}
          </p>
        )}
      </div>
    </div>
  );
}

/** Place-kind icon in a soft tile, so a list of stations, cafés and streets reads at a glance. */
function KindTile({ category }: { category?: PlaceCategory }) {
  const Icon = CATEGORY_ICON[category ?? 'place'];
  return (
    <span
      aria-hidden="true"
      style={{
        width: 36,
        height: 36,
        borderRadius: 11,
        display: 'grid',
        placeItems: 'center',
        background: INNER_FILL,
        color: COLORS.ink2,
        flexShrink: 0,
      }}
    >
      <Icon size={18} strokeWidth={1.75} />
    </span>
  );
}

/** The "use my location" action: a tinted row that swaps straight into a spinner and status label on tap with zero layout shift. */
function GpsRow({
  id,
  active,
  label,
  note,
  locating,
  onPick,
}: {
  id: string;
  active: boolean;
  label: string;
  note: string | null;
  locating: boolean;
  onPick: () => void;
}) {
  const { lang } = useI18n();
  const showNote = !locating && !!note;
  return (
    <motion.div
      id={id}
      role="option"
      aria-selected={active}
      aria-busy={locating || undefined}
      aria-disabled={locating || undefined}
      tabIndex={-1}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onPick}
      whileTap={locating ? undefined : { scale: PRESS }}
      transition={PRESS_T}
      style={{
        display: 'flex',
        alignItems: showNote ? 'flex-start' : 'center',
        gap: SP.md,
        minHeight: 56,
        boxSizing: 'border-box',
        margin: '0 4px',
        padding: `${SP.md - 2}px ${SP.lg}px`,
        borderRadius: 18,
        background: locating
          ? 'rgba(47,111,219,0.12)'
          : active
            ? 'rgba(47,111,219,0.14)'
            : 'rgba(47,111,219,0.08)',
        cursor: locating ? 'progress' : 'pointer',
        touchAction: 'pan-y',
        WebkitTapHighlightColor: 'transparent',
        transition: 'background-color 160ms cubic-bezier(0.23,1,0.32,1)',
        ...bodyStyle(lang, TYPE.bodyL),
      }}
    >
      <span
        aria-hidden="true"
        style={{
          display: 'inline-flex',
          flexShrink: 0,
          marginTop: showNote ? 3 : 0,
          color: COLORS.accent,
        }}
      >
        {locating ? (
          <Loader2 size={20} strokeWidth={2} className="place-search-spin" />
        ) : (
          <LocateFixed size={20} strokeWidth={1.75} />
        )}
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span
          aria-live={locating ? 'polite' : undefined}
          style={{
            display: 'block',
            fontWeight: 500,
            color: locating ? ACCENT_TEXT : COLORS.ink,
            transition: 'color 160ms cubic-bezier(0.23,1,0.32,1)',
          }}
        >
          {label}
        </span>
        {showNote && (
          <span
            aria-live="polite"
            style={{
              display: 'block',
              ...bodyStyle(lang, TYPE.caption),
              color: COLORS.ink2,
              textWrap: 'pretty',
            }}
          >
            {note}
          </span>
        )}
      </span>
    </motion.div>
  );
}

function Notice({
  icon,
  action,
  children,
}: {
  icon?: ReactNode;
  action?: { label: string; onClick: () => void };
  children: ReactNode;
}) {
  const { lang } = useI18n();
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: SP.md,
        padding: `${SP.md}px 0 ${SP.xs}px`,
        ...bodyStyle(lang, TYPE.body),
        color: COLORS.ink2,
      }}
    >
      {icon && (
        <span style={{ display: 'inline-flex', flexShrink: 0 }}>{icon}</span>
      )}
      <span style={{ flex: 1, minWidth: 0, textWrap: 'pretty' }}>
        {children}
      </span>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="app-focus"
          style={{
            flexShrink: 0,
            minHeight: 44,
            padding: '0 8px',
            border: 0,
            background: 'transparent',
            color: COLORS.accent,
            cursor: 'pointer',
            fontFamily: 'inherit',
            fontSize: TYPE.body,
            fontWeight: 500,
            touchAction: 'manipulation',
          }}
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

/** Teaches in two lines, top-aligned (the keyboard covers the middle of the sheet). */
function EmptyNote({ title, tip }: { title: string; tip?: string }) {
  const { lang } = useI18n();
  return (
    <div
      style={{
        display: 'grid',
        justifyItems: 'center',
        gap: SP.xs,
        padding: `${SP.xxl}px ${SP.md}px`,
        textAlign: 'center',
      }}
    >
      <p
        style={{
          margin: 0,
          ...bodyStyle(lang, TYPE.bodyL),
          fontWeight: 500,
          maxWidth: 300,
          textWrap: 'balance',
        }}
      >
        {title}
      </p>
      {tip && (
        <p
          style={{
            margin: 0,
            ...bodyStyle(lang, TYPE.body),
            color: COLORS.ink2,
            maxWidth: 280,
            textWrap: 'balance',
          }}
        >
          {tip}
        </p>
      )}
    </div>
  );
}
