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
  type KeyboardEvent,
} from 'react';
import { useReducedMotion } from 'motion/react';
import { WifiOff } from 'lucide-react';
import type { LocationPoint } from '../../data/navigation';
import { usePlaces } from '../../context/PlacesContext';
import { useCitySearch } from '../../hooks/useCitySearch';
import { useHere } from '../../hooks/useHere';
import { useI18n } from '../../i18n/useI18n';
import { useOnlineStatus } from '../../lib/air/connectivity';
import { meetsMinQuery } from '../../lib/geo/search';
import { useHomeCountry } from '../../lib/geo/useHomeCountry';
import { usePlaceAqi } from '../../lib/geo/usePlaceAqi';
import { srOnly } from '../chrome/srOnly';
import { useCopy } from '../copy';
import { COLORS, SHEET, SP, TYPE, bodyStyle } from '../theme';
import { GpsRow } from './GpsRow';
import { SearchField } from './SearchField';
import { EmptyNote, Notice } from './SearchNotes';
import { SearchResult } from './SearchResult';
import { SectionHead, SkeletonRows } from './SearchRows';
import { SEARCH_COPY } from './copy';
import { SEARCH_STYLE } from './searchStyle';
import { answers, offered, withGps } from './sections';
import type { PlacePickMeta, SearchScope } from './types';
import { usePlacePick } from './usePlacePick';

export interface PlaceSearchProps {
  /** 'city' (default): cities worldwide with live AQI. 'any': stations, restaurants, streets, areas and cities, ranked near the active place. */
  scope?: SearchScope;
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

const NO_POINTS: never[] = [];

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
  const uid = useId();
  const input = useRef<HTMLInputElement>(null);
  const touchY = useRef(0);
  const [q, setQ] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const [cursorState, setCursorState] = useState<{
    key: string;
    index: number;
  } | null>(null);
  const sheet = mode !== 'inline';
  const card = mode === 'card';
  const listPad = card
    ? `0 ${SHEET.padX - 12}px ${SP.sm}px`
    : sheet
      ? `${SP.sm}px ${SHEET.padX - 12}px calc(${SP.xl}px + var(--vw-edge-bottom, env(safe-area-inset-bottom, 0px)))`
      : `${SP.sm}px ${SP.sm}px ${SP.md}px`;
  const query = q.trim();
  const typed = query.length > 0;
  const any = scope === 'any';
  // Routes ranks "nearest" from where the visitor is (GPS if already allowed, else the last fix, else the active place) and learns from picks.
  const origin = useHere(activePlace, { enabled: any });
  const {
    pick,
    picks,
    recents,
    forgetRecents,
    gps: mine,
  } = usePlacePick(scope, (point, meta) => {
    onPick(point, meta);
    if (!sheet) setQ('');
  });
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
    const coarse =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(pointer: coarse)').matches;
    if ((autoFocus ?? sheet) && !coarse)
      input.current?.focus({ preventScroll: true });
    // mount only: the focus request is for the first paint
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const results = search.loading
    ? (search.previous ?? NO_POINTS)
    : search.results;
  const sections = useMemo(() => {
    const rows = typed
      ? answers({
          query,
          places,
          results,
          stale: search.loading,
          any,
          picks,
          origin,
          now,
          s,
        })
      : offered({ places, recents });
    // Typing outside a card is about the answer alone.
    return gps && (card || !typed) ? withGps(rows, card) : rows;
  }, [
    typed,
    query,
    places,
    recents,
    results,
    search.loading,
    s,
    any,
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
        void pick(item, query);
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

  let offset = 0;
  const label = {
    gps: undefined,
    results: undefined,
    saved: s('locSaved'),
    recent: t('recent'),
  };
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
      <style>{SEARCH_STYLE}</style>
      <SearchField
        input={input}
        mode={mode}
        hint={any ? t('placeholderAny') : s('locSearch')}
        value={q}
        onChange={setQ}
        onKeyDown={onKeyDown}
        onCancel={onCancel}
        listIds={listIds}
        activeId={activeIndex >= 0 ? optionId(activeIndex) : undefined}
      />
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
            {...mine}
            onPick={() => void pick(flat[flat.length - 1], query)}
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
          const name = label[sec.key];
          return (
            <div key={sec.key}>
              {name && !tiles && (
                <SectionHead
                  id={headId}
                  action={
                    sec.key === 'recent' ? (
                      <ClearRecents onClear={forgetRecents} />
                    ) : undefined
                  }
                >
                  {name}
                </SectionHead>
              )}
              <div
                role="listbox"
                id={`${uid}-lb-${sec.key}`}
                aria-labelledby={name && !tiles ? headId : undefined}
                aria-label={
                  name
                    ? tiles
                      ? name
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
                        {...mine}
                        onPick={() => void pick(item, query)}
                      />
                    );
                  return (
                    <SearchResult
                      key={item.key}
                      item={item}
                      id={id}
                      first={i === 0}
                      active={activeIndex === index}
                      query={query}
                      enter={
                        typed && stagger && !item.stale ? { index: i } : null
                      }
                      tile={tiles}
                      any={any}
                      origin={origin}
                      aqi={aqiFor(item.place)}
                      aqiLoading={aqiLoading}
                      reduce={reduce}
                      onPick={() => void pick(item, query)}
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

function ClearRecents({ onClear }: { onClear: () => void }) {
  const { s, lang } = useI18n();
  const t = useCopy(SEARCH_COPY);
  return (
    <button
      type="button"
      className="app-focus"
      aria-label={t('clearRecent')}
      onClick={onClear}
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
  );
}
