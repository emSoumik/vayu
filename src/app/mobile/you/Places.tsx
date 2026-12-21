/** You > Places. Chips (tap one to switch; the ink fill slides between them), Edit/Done to remove with a confirm sheet, + Add place opens the chooser. */
import {
  forwardRef,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { X } from 'lucide-react';
import { usePlaces } from '../../context/PlacesContext';
import type { SavedPlace } from '../../data/profile';
import { useI18n } from '../../i18n/useI18n';
import { placeFromPick } from '../lib/newPlace';
import { placeLabel, placeTitle } from '../helpers';
import { useCopy } from '../copy';
import { PlaceChooser } from '../search/PlaceChooser';
import { SwapText } from '../chrome/Ui';
import {
  DUR,
  EASE,
  PRESS,
  PRESS_T,
  SP,
  SPRING,
  TYPE,
  COLORS,
  bodyStyle,
} from '../theme';
import { ACCENT_TEXT, Block } from './YouParts';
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

const CHIP: CSSProperties = {
  position: 'relative',
  display: 'inline-flex',
  alignItems: 'center',
  minHeight: 44,
  maxWidth: '100%',
  boxSizing: 'border-box',
  borderRadius: 22,
  border: `1px solid ${COLORS.hairline}`,
  background: COLORS.white,
  margin: 0,
  textAlign: 'left',
};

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

interface ChipProps {
  place: SavedPlace;
  active: boolean;
  editing: boolean;
  tabbable: boolean;
  onSelect: () => void;
  onAsk: () => void;
  onKeys: (e: KeyboardEvent<HTMLElement>) => void;
  refEl: (el: HTMLElement | null) => void;
}

/** forwardRef: AnimatePresence (popLayout) measures the chip it is about to remove. */
const PlaceChip = forwardRef<HTMLDivElement, ChipProps>(function PlaceChip(
  { place, active, editing, tabbable, onSelect, onAsk, onKeys, refEl },
  ref,
) {
  const { s, lang } = useI18n();
  const reduce = useReducedMotion();
  const { label, caption } = areaOf(place, s);
  const color = active ? COLORS.white : COLORS.ink;
  const text = {
    ...bodyStyle(lang, TYPE.bodyL),
    fontWeight: 500,
    color,
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    transition: 'color 200ms cubic-bezier(0.23,1,0.32,1)',
  } as CSSProperties;
  const mark = active && (
    <motion.span
      layoutId="place-active"
      aria-hidden="true"
      transition={reduce ? { duration: 0 } : SPRING}
      style={{
        position: 'absolute',
        inset: -1,
        borderRadius: 22,
        background: COLORS.ink,
      }}
    />
  );
  return (
    <motion.div
      ref={ref}
      layout="position"
      role={editing ? 'listitem' : undefined}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: DUR.swapOut, ease: EASE } }}
      transition={{
        layout: reduce ? { duration: 0 } : SPRING,
        opacity: { duration: DUR.swapIn, ease: EASE },
      }}
      style={{ minWidth: 0, maxWidth: '100%' }}
    >
      {editing ? (
        <div
          style={{
            ...CHIP,
            paddingLeft: SP.lg,
            paddingRight: 2,
            gap: 2,
            background: active ? COLORS.ink : COLORS.white,
          }}
        >
          <span style={text}>{label}</span>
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
              color,
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
              touchAction: 'manipulation',
              WebkitTapHighlightColor: 'transparent',
            }}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </motion.button>
        </div>
      ) : (
        <motion.button
          ref={refEl as (el: HTMLButtonElement | null) => void}
          type="button"
          role="radio"
          aria-checked={active}
          aria-label={`${label}${caption ? `, ${caption}` : ''}${active ? `, ${s('yoActive')}` : ''}`}
          tabIndex={tabbable ? 0 : -1}
          onClick={onSelect}
          onKeyDown={onKeys}
          whileTap={{ scale: PRESS }}
          transition={PRESS_T}
          className="app-focus"
          style={{
            ...CHIP,
            padding: `0 ${SP.lg}px`,
            cursor: 'pointer',
            touchAction: 'manipulation',
            WebkitTapHighlightColor: 'transparent',
          }}
        >
          {mark}
          <span style={{ ...text, position: 'relative' }}>{label}</span>
        </motion.button>
      )}
    </motion.div>
  );
});

export function PlacesGroup({ i }: { i: number }) {
  const { s, lang } = useI18n();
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
  const area = areaOf(activePlace, s).caption;
  return (
    <>
      <Block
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
          role={isEditing ? 'list' : 'radiogroup'}
          aria-label={s('yoPlaces')}
          style={{ display: 'flex', flexWrap: 'wrap', gap: SP.sm }}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {places.map((p, n) => (
              <PlaceChip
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
          </AnimatePresence>
          <motion.button
            layout="position"
            type="button"
            onClick={() => setAdding(true)}
            whileTap={{ scale: PRESS }}
            transition={{ layout: SPRING, default: PRESS_T }}
            className="app-focus"
            style={{
              ...CHIP,
              padding: `0 ${SP.lg}px`,
              ...bodyStyle(lang, TYPE.bodyL),
              fontWeight: 500,
              color: ACCENT_TEXT,
              cursor: 'pointer',
              touchAction: 'manipulation',
              WebkitTapHighlightColor: 'transparent',
            }}
          >
            + {s('locAdd')}
          </motion.button>
        </div>
        <p
          style={{
            margin: `${SP.sm}px 0 0`,
            minHeight: 22,
            ...bodyStyle(lang, 15),
            color: COLORS.ink2,
          }}
        >
          {area}
        </p>
      </Block>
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
