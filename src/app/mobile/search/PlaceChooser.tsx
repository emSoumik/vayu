/** Place chooser. A card over the screen holding the worldwide place search (search/PlaceSearch): one tap on a saved place, a result or "use my location" picks it. */
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import type { LocationPoint } from '../../data/navigation';
import { PlaceSearch, type PlacePickMeta } from './PlaceSearch';
import { SearchCard } from './SearchCard';

export type { PlacePickMeta } from './PlaceSearch';

export interface PlaceChooserProps {
  open: boolean;
  /** Sheet title already translated, e.g. s('locChange'). Routes passes "Choose destination" etc., so it stays visible. */
  title: string;
  /** Called with the chosen point (saved place, search result or GPS). The chooser closes itself afterwards. A saved pick carries the saved place's own coordinates (fromSaved true); the meta also carries timeZone, country and countryCode of a searched place. */
  onPick: (point: LocationPoint, meta: PlacePickMeta) => void;
  onClose: () => void;
  /** 'city' (default): cities worldwide with live AQI. 'any': stations, restaurants, streets, areas and cities, ranked near the active place (Routes). */
  scope?: 'city' | 'any';
  /** Offer "Use my location" (default). Off for a destination: nobody travels to where they already are. */
  gps?: boolean;
  /** The dock is on screen (default): the card stands above it. */
  dock?: boolean;
}

export function PlaceChooser({
  open,
  title,
  scope = 'city',
  gps = true,
  dock = true,
  onPick,
  onClose,
}: PlaceChooserProps) {
  const picked = useRef(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>();

  useLayoutEffect(() => {
    if (open) picked.current = false;
  }, [open]);
  useEffect(() => () => clearTimeout(closeTimer.current), []);

  /** One pick per open: a double tap must not fire onPick twice. The sheet closes a beat later so the pressed row is seen. */
  const finish = useCallback(
    (point: LocationPoint, meta: PlacePickMeta) => {
      if (picked.current) return;
      picked.current = true;
      onPick(point, meta);
      clearTimeout(closeTimer.current);
      closeTimer.current = setTimeout(onClose, 140);
    },
    [onPick, onClose],
  );

  return (
    <SearchCard
      open={open}
      title={title}
      dock={dock}
      // Over the map the streets stay readable; elsewhere the page steps back.
      dim={scope === 'any' ? 0.08 : 0.24}
      onClose={onClose}
    >
      <PlaceSearch mode="card" scope={scope} gps={gps} onPick={finish} />
    </SearchCard>
  );
}
