import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  ACTIVE_PLACE_STORAGE_KEY,
  DEFAULT_PLACES,
  PLACE_STORAGE_KEY,
  type SavedPlace,
} from '../data/profile';
import { readStorage, writeStorage } from '../lib/storage';
import { isWithinBengaluruDemoBounds } from '../data/navigation';

interface PlacesContextValue {
  places: SavedPlace[];
  activePlace: SavedPlace;
  setActivePlaceId: (id: string) => void;
  addPlace: (place: Omit<SavedPlace, 'id'>) => SavedPlace | null;
  removePlace: (id: string) => void;
}

const PlacesContext = createContext<PlacesContextValue | null>(null);

function isPlace(value: unknown): value is SavedPlace {
  const p = value as SavedPlace;
  return (
    !!p &&
    typeof p.id === 'string' &&
    typeof p.name === 'string' &&
    typeof p.area === 'string' &&
    Number.isFinite(p.latitude) &&
    Number.isFinite(p.longitude)
  );
}

export function parsePlaces(raw: string): SavedPlace[] {
  const parsed: unknown = JSON.parse(raw);
  const places = Array.isArray(parsed) ? parsed.filter(isPlace) : [];
  return places.length ? places : DEFAULT_PLACES;
}

export function PlacesProvider({ children }: { children: ReactNode }) {
  const [places, setPlaces] = useState<SavedPlace[]>(() =>
    readStorage(PLACE_STORAGE_KEY, DEFAULT_PLACES, parsePlaces),
  );
  const [activeId, setActiveId] = useState<string>(() =>
    readStorage(ACTIVE_PLACE_STORAGE_KEY, DEFAULT_PLACES[0].id),
  );

  useEffect(() => void writeStorage(PLACE_STORAGE_KEY, places), [places]);
  useEffect(
    () => void writeStorage(ACTIVE_PLACE_STORAGE_KEY, activeId),
    [activeId],
  );

  const activePlace = places.find((p) => p.id === activeId) ?? places[0];

  const addPlace = useCallback((place: Omit<SavedPlace, 'id'>) => {
    if (
      !isWithinBengaluruDemoBounds({
        name: place.name,
        lat: place.latitude,
        lng: place.longitude,
      })
    )
      return null;
    const created = { ...place, id: `place-${Date.now().toString(36)}` };
    setPlaces((current) => [...current, created]);
    return created;
  }, []);

  const removePlace = useCallback((id: string) => {
    setPlaces((current) =>
      current.length > 1 ? current.filter((p) => p.id !== id) : current,
    );
  }, []);

  const value = useMemo(
    () => ({
      places,
      activePlace,
      setActivePlaceId: setActiveId,
      addPlace,
      removePlace,
    }),
    [places, activePlace, addPlace, removePlace],
  );
  return (
    <PlacesContext.Provider value={value}>{children}</PlacesContext.Provider>
  );
}

export function usePlaces(): PlacesContextValue {
  const ctx = useContext(PlacesContext);
  if (!ctx) throw new Error('usePlaces must be used inside <PlacesProvider>.');
  return ctx;
}
