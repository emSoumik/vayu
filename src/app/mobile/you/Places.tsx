/** You > Places. One row per place (name and area; tap to switch), Edit/Done to remove with a confirm sheet, Add place opens the chooser. */
import { useRef, useState, type KeyboardEvent } from 'react';
import { motion } from 'motion/react';
import { CircleMinus } from 'lucide-react';
import { usePlaces } from '../../context/PlacesContext';
import type { SavedPlace } from '../../data/profile';
import { useI18n } from '../../i18n/useI18n';
import { placeFromPick } from '../lib/newPlace';
import { placeLabel, placeTitle } from '../helpers';
import { useCopy } from '../copy';
import { PlaceChooser } from '../search/PlaceChooser';
import { SwapText } from '../chrome/Ui';
import { PRESS, PRESS_T, SP, TYPE, bodyStyle } from '../theme';
import {
  ACCENT_TEXT,
  AddRow,
  Cell,
  Check,
  DANGER,
  Group,
  RowText,
} from './YouParts';
import { ConfirmSheet } from './ConfirmSheet';
import { YOU_COPY } from './copy';
import { rovingKeys } from './hooks';

/** Header action. 44px target without making the label row taller (negative margins). */
function EditButton({
  editing,
  onToggle,
}: {
  editing: boolean;
  onToggle: () => void;
}) {
  const { s, lang } = useI18n();
  const t = useCopy(YOU_COPY);
  return (
    <motion.button
      type="button"
      onClick={onToggle}
      whileTap={{ scale: PRESS }}
      transition={PRESS_T}
      className="app-focus"
      style={{
        ...bodyStyle(lang, TYPE.caption),
        fontWeight: 600,
        color: ACCENT_TEXT,
        background: 'transparent',
        border: 'none',
        cursor: 'pointer',
        touchAction: 'manipulation',
        WebkitTapHighlightColor: 'transparent',
        minHeight: 44,
        minWidth: 44,
        padding: '0 8px',
        margin: '-10px -8px',
        borderRadius: 12,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'flex-end',
      }}
    >
      <span
        style={{
          display: 'inline-grid',
          alignItems: 'center',
          justifyItems: 'end',
        }}
      >
        <span
          aria-hidden="true"
          style={{ gridArea: '1 / 1', visibility: 'hidden' }}
        >
          {t('edit')}
        </span>
        <span
          aria-hidden="true"
          style={{ gridArea: '1 / 1', visibility: 'hidden' }}
        >
          {s('done')}
        </span>
        <span style={{ gridArea: '1 / 1' }}>
          <SwapText id={editing ? 'done' : 'edit'}>
            {editing ? s('done') : t('edit')}
          </SwapText>
        </span>
      </span>
    </motion.button>
  );
}

/** The area under a place's name, without repeating the city ("London, England" under "London" says London twice). */
function areaOf(place: SavedPlace, s: Parameters<typeof placeTitle>[1]) {
  const gps = placeTitle(place, s);
  const caption = gps.gps
    ? gps.sub
    : place.area.startsWith(`${place.name}, `)
      ? place.area.slice(place.name.length + 2)
      : place.area === place.name
        ? ''
        : place.area;
  return { label: gps.title, caption };
}

interface RowProps {
  place: SavedPlace;
  active: boolean;
  editing: boolean;
  tabbable: boolean;
  onSelect: () => void;
  onAsk: () => void;
  onKeys: (e: KeyboardEvent<HTMLElement>) => void;
  refEl: (el: HTMLElement | null) => void;
}

/** One saved place: its name, the area under it, and a check on the active one. Editing swaps the check for a remove button. */
function PlaceRow({
  place,
  active,
  editing,
  tabbable,
  onSelect,
  onAsk,
  onKeys,
  refEl,
}: RowProps) {
  const { s } = useI18n();
  const { label, caption } = areaOf(place, s);
  const text = <RowText title={label} caption={caption || undefined} />;
  if (!editing) {
    return (
      <Cell
        role="radio"
        checked={active}
        label={`${label}${caption ? `, ${caption}` : ''}${active ? `, ${s('yoActive')}` : ''}`}
        tabIndex={tabbable ? 0 : -1}
        onClick={onSelect}
        onKeyDown={onKeys}
        innerRef={refEl}
        minHeight={60}
      >
        {text}
        <Check on={active} />
      </Cell>
    );
  }
  return (
    <div role="listitem">
      <Cell
        minHeight={60}
        padding={`${SP.sm}px ${SP.xs}px ${SP.sm}px ${SP.lg}px`}
      >
        {text}
        <motion.button
          type="button"
          aria-label={s('yoRemovePlace', { name: label })}
          onClick={onAsk}
          whileTap={{ scale: PRESS, transition: PRESS_T }}
          className="app-focus"
          style={{
            flexShrink: 0,
            width: 44,
            height: 44,
            border: 'none',
            borderRadius: 22,
            background: 'transparent',
            color: DANGER,
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
            touchAction: 'manipulation',
            WebkitTapHighlightColor: 'transparent',
          }}
        >
          <CircleMinus size={22} strokeWidth={2} aria-hidden="true" />
        </motion.button>
      </Cell>
    </div>
  );
}

export function PlacesGroup({ i }: { i: number }) {
  const { s } = useI18n();
  const t = useCopy(YOU_COPY);
  const { places, activePlace, setActivePlaceId, addAndActivate, removePlace } =
    usePlaces();
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [target, setTarget] = useState<SavedPlace | null>(null);
  const [confirm, setConfirm] = useState(false);
  const refs = useRef<(HTMLElement | null)[]>([]);
  // The last place cannot be removed, so there is nothing to edit.
  const canEdit = places.length > 1;
  const isEditing = editing && canEdit;
  const active = places.findIndex((p) => p.id === activePlace.id);
  const go = (n: number) => {
    const p = places[n];
    if (!p) return;
    setActivePlaceId(p.id);
    refs.current[n]?.focus();
  };
  return (
    <>
      <Group
        i={i}
        label={s('yoPlaces')}
        trailing={
          canEdit ? (
            <EditButton
              editing={isEditing}
              onToggle={() => setEditing((v) => !v)}
            />
          ) : undefined
        }
      >
        <div
          className="you-list"
          role={isEditing ? 'list' : 'radiogroup'}
          aria-label={s('yoPlaces')}
        >
          {places.map((p, n) => (
            <PlaceRow
              key={p.id}
              place={p}
              active={n === active}
              editing={isEditing}
              tabbable={n === Math.max(0, active)}
              onSelect={() => setActivePlaceId(p.id)}
              onAsk={() => {
                setTarget(p);
                setConfirm(true);
              }}
              onKeys={(e) => rovingKeys(e, n, places.length, go)}
              refEl={(el) => {
                refs.current[n] = el;
              }}
            />
          ))}
          <AddRow onClick={() => setAdding(true)}>{s('locAdd')}</AddRow>
        </div>
      </Group>
      <PlaceChooser
        open={adding}
        title={s('locAdd')}
        onClose={() => setAdding(false)}
        onPick={(pt, meta) => {
          // Same rule as Today: a saved place just becomes active; a search or GPS pick is saved and activated.
          if (meta.fromSaved) {
            const saved = places.find(
              (x) =>
                Math.abs(x.latitude - pt.lat) < 1e-6 &&
                Math.abs(x.longitude - pt.lng) < 1e-6,
            );
            if (saved) setActivePlaceId(saved.id);
            return;
          }
          addAndActivate(placeFromPick(pt, meta));
        }}
      />
      <ConfirmSheet
        open={confirm}
        onClose={() => setConfirm(false)}
        title={t('removeQ', { name: target ? placeLabel(target.name, s) : '' })}
        confirm={s('locRemove')}
        onConfirm={() => {
          if (target) {
            if (places.length <= 2) setEditing(false);
            removePlace(target.id);
          }
          setConfirm(false);
        }}
      />
    </>
  );
}
