import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Check, ChevronRight, MapPin, Search, X } from 'lucide-react';
import {
  Caption,
  EASE,
  FONT,
  Group,
  IconButton,
  Row,
  TEXT,
  Tile,
  UI,
  useT,
} from '../ui';
import {
  HOME_LOCATION,
  PRESET_LOCATIONS,
  type LocationPoint,
} from '../../data/navigation';
import type { SavedPlace } from '../../data/profile';
import { locationFromPlace, sameLocation } from '../lib/routes-view';

interface PlacePickerProps {
  target: 'start' | 'end';
  current: LocationPoint;
  places: readonly SavedPlace[];
  onSelect: (location: LocationPoint) => void;
  onPickOnMap: () => void;
  onClose: () => void;
}

interface Entry {
  key: string;
  location: LocationPoint;
  detail?: string;
}

const matches = (entry: Entry, query: string) =>
  `${entry.location.name} ${entry.detail ?? ''}`
    .toLowerCase()
    .includes(query.trim().toLowerCase());

/** Bottom sheet for choosing a Bengaluru start or destination. Escape, backdrop and the close button all dismiss it. */
export function PlacePicker({
  target,
  current,
  places,
  onSelect,
  onPickOnMap,
  onClose,
}: PlacePickerProps) {
  const { t } = useT();
  const reduced = useReducedMotion();
  const [query, setQuery] = useState('');
  const returnFocus = useRef<Element | null>(null);
  const isStart = target === 'start';

  const saved = useMemo<Entry[]>(
    () =>
      places.map((p) => ({
        key: `place-${p.id}`,
        location: locationFromPlace(p),
        detail: p.area,
      })),
    [places],
  );
  const bengaluru = useMemo<Entry[]>(
    () =>
      [HOME_LOCATION, ...PRESET_LOCATIONS].map((l) => ({
        key: `preset-${l.name}`,
        location: { name: l.name, lat: l.lat, lng: l.lng },
      })),
    [],
  );
  const filteredSaved = saved.filter((e) => matches(e, query));
  const filteredCity = bengaluru.filter((e) => matches(e, query));

  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    returnFocus.current = document.activeElement;
    const onKey = (e: KeyboardEvent) =>
      e.key === 'Escape' && onCloseRef.current();
    window.addEventListener('keydown', onKey);
    const trigger = returnFocus.current;
    return () => {
      window.removeEventListener('keydown', onKey);
      if (trigger instanceof HTMLElement)
        trigger.focus({ preventScroll: true });
    };
  }, []);

  const renderRows = (entries: Entry[]) =>
    entries.map((entry) => {
      const on = sameLocation(entry.location, current);
      return (
        <Row
          key={entry.key}
          role="option"
          ariaSelected={on}
          onClick={() => onSelect(entry.location)}
          minHeight={entry.detail ? 56 : 48}
        >
          <span
            style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}
          >
            <span
              style={{
                fontFamily: FONT.text,
                fontSize: 17,
                color: UI.label,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {entry.location.name}
            </span>
            {entry.detail && <Caption size={13}>{entry.detail}</Caption>}
          </span>
          {on && (
            <Check
              size={18}
              strokeWidth={2.6}
              color={TEXT.blue}
              aria-label="Selected"
            />
          )}
        </Row>
      );
    });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3, ease: EASE }}
      onClick={onClose}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 60,
        background: 'rgba(20,18,58,0.28)',
        display: 'flex',
        alignItems: 'flex-end',
      }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={isStart ? 'Choose start point' : 'Choose destination'}
        initial={reduced ? { opacity: 0 } : { y: '100%' }}
        animate={reduced ? { opacity: 1 } : { y: 0 }}
        exit={reduced ? { opacity: 0 } : { y: '100%' }}
        transition={{ duration: reduced ? 0.2 : 0.5, ease: EASE }}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          height: '86%',
          display: 'flex',
          flexDirection: 'column',
          background: UI.bg,
          borderRadius: '34px 34px 0 0',
          boxShadow: '0 -10px 40px rgba(20,18,58,0.18)',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            display: 'flex',
            justifyContent: 'center',
            padding: '8px 0 0',
          }}
        >
          <span
            style={{
              width: 36,
              height: 5,
              borderRadius: 999,
              background: UI.label3,
            }}
          />
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '44px 1fr 44px',
            alignItems: 'center',
            padding: '4px 12px 6px',
          }}
        >
          <span />
          <div
            style={{
              textAlign: 'center',
              fontFamily: FONT.text,
              fontSize: 17,
              fontWeight: 600,
              color: UI.label,
            }}
          >
            {isStart
              ? `Start · ${t('से', 'ಇಂದ')}`
              : `Destination · ${t('तक', 'ವರೆಗೆ')}`}
          </div>
          <IconButton label="Close" onClick={onClose} size={44}>
            <X size={17} strokeWidth={2.4} color={UI.label2} />
          </IconButton>
        </div>
        <div style={{ padding: '0 16px 6px' }}>
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              height: 44,
              padding: '0 12px',
              borderRadius: 14,
              background: UI.fill,
            }}
          >
            <Search
              size={17}
              strokeWidth={2.2}
              color={UI.label3}
              aria-hidden="true"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Bengaluru"
              aria-label="Search locations"
              autoFocus
              style={{
                flex: 1,
                border: 'none',
                outline: 'none',
                background: 'transparent',
                fontFamily: FONT.text,
                fontSize: 17,
                color: UI.label,
                minWidth: 0,
              }}
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery('')}
                style={{
                  border: 'none',
                  background: 'transparent',
                  display: 'flex',
                  padding: 14,
                  margin: -14,
                }}
              >
                <X size={15} strokeWidth={2.4} color={UI.label3} />
              </button>
            )}
          </label>
        </div>
        <div
          style={{
            overflowY: 'auto',
            padding: '0 16px 32px',
            overscrollBehavior: 'contain',
          }}
        >
          <Group>
            <Row onClick={onPickOnMap} role="button">
              <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Tile hue="blue">
                  <MapPin size={17} strokeWidth={2.2} />
                </Tile>
                <span
                  style={{
                    fontFamily: FONT.text,
                    fontSize: 17,
                    color: TEXT.blue,
                  }}
                >
                  Pick on map
                </span>
              </span>
              <ChevronRight size={17} strokeWidth={2.4} color={UI.label3} />
            </Row>
          </Group>
          {filteredSaved.length > 0 && (
            <Group
              header={t('सहेजे गए स्थान', 'ಉಳಿಸಿದ ಸ್ಥಳಗಳು')}
              role="listbox"
              label="Saved places"
            >
              {renderRows(filteredSaved)}
            </Group>
          )}
          <Group header="Bengaluru" role="listbox" label="Bengaluru locations">
            {filteredCity.length ? (
              renderRows(filteredCity)
            ) : (
              <Row key="none">
                <Caption size={15}>No results for “{query}”</Caption>
              </Row>
            )}
          </Group>
        </div>
      </motion.div>
    </motion.div>
  );
}
