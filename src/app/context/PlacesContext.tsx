import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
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
import { gpsPatch } from '../lib/geo/gpsPlace';
import { fetchIpCity, ipCityToPlace } from '../lib/geo/ipCity';

interface PlacesContextValue {
  places: SavedPlace[];
  activePlace: SavedPlace;
  setActivePlaceId: (id: string) => void;
  addPlace: (place: Omit<SavedPlace, 'id'>) => SavedPlace | null;
  removePlace: (id: string) => void;
  /** Changes the saved fields of one place (the id never changes). */
  updatePlace: (id: string, patch: Partial<Omit<SavedPlace, 'id'>>) => void;
  /** Adds (or reuses a place at the same ~100 m spot) and makes it active. */
  addAndActivate: (place: Omit<SavedPlace, 'id'>) => SavedPlace | null;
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
    Number.isFinite(p.longitude) &&
    (p.fromGps === undefined || typeof p.fromGps === 'boolean') &&
    (p.approximate === undefined || typeof p.approximate === 'boolean') &&
    (p.namedV === undefined || typeof p.namedV === 'number')
  );
}

const round3 = (n: number) => Math.round(n * 1000) / 1000;

/** Places work anywhere on Earth: the only thing refused is a point that is not a coordinate. */
const isCoordinate = (p: Pick<SavedPlace, 'latitude' | 'longitude'>) =>
  Number.isFinite(p.latitude) &&
  Number.isFinite(p.longitude) &&
  Math.abs(p.latitude) <= 90 &&
  Math.abs(p.longitude) <= 180;

/** Finds a saved place at the same spot (lat/lng rounded to 3 decimals). */
export function findDuplicatePlace(
  places: SavedPlace[],
  place: Pick<SavedPlace, 'latitude' | 'longitude'>,
): SavedPlace | undefined {
  return places.find(
    (p) =>
      round3(p.latitude) === round3(place.latitude) &&
      round3(p.longitude) === round3(place.longitude),
  );
}

export function parsePlaces(raw: string): SavedPlace[] {
  const parsed: unknown = JSON.parse(raw);
  const places = Array.isArray(parsed) ? parsed.filter(isPlace) : [];
  return places.length ? places : DEFAULT_PLACES;
}

let placeSeq = 0;

export function PlacesProvider({ children }: { children: ReactNode }) {
  const [firstVisit] = useState(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(PLACE_STORAGE_KEY) === null;
    } catch {
      return false;
    }
  });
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

  const activePlace = useMemo(
    () => places.find((p) => p.id === activeId) ?? places[0],
    [places, activeId],
  );

  const activeIdRef = useRef(activeId);
  activeIdRef.current = activeId;
  const initialActiveId = useRef(activeId).current;
  const placesRef = useRef(places);
  placesRef.current = places;

  const updatePlace = useCallback(
    (id: string, patch: Partial<Omit<SavedPlace, 'id'>>) => {
      placesRef.current = placesRef.current.map((p) =>
        p.id === id ? { ...p, ...patch } : p,
      );
      setPlaces(placesRef.current);
    },
    [],
  );

  const addAndActivate = useCallback(
    (place: Omit<SavedPlace, 'id'>) => {
      if (!isCoordinate(place)) return null;
      const existing = findDuplicatePlace(placesRef.current, place);
      if (existing) {
        // A GPS pick on an old unnamed "My location" place names it; the visitor's own names are never touched.
        const patch = gpsPatch(existing, place);
        const result = patch ? { ...existing, ...patch } : existing;
        if (patch) updatePlace(existing.id, patch);
        setActiveId(existing.id);
        return result;
      }
      const created = {
        ...place,
        id: `place-${Date.now().toString(36)}-${++placeSeq}`,
      };
      placesRef.current = [...placesRef.current, created];
      setPlaces(placesRef.current);
      setActiveId(created.id);
      return created;
    },
    [updatePlace],
  );

  const addPlace = useCallback((place: Omit<SavedPlace, 'id'>) => {
    if (!isCoordinate(place)) return null;
    const existing = findDuplicatePlace(placesRef.current, place);
    if (existing) return existing;
    const created = {
      ...place,
      id: `place-${Date.now().toString(36)}-${++placeSeq}`,
    };
    placesRef.current = [...placesRef.current, created];
    setPlaces(placesRef.current);
    return created;
  }, []);

  // First visit: use the IP-derived city so the app opens on the visitor's city without a permission prompt.
  useEffect(() => {
    if (!firstVisit) return;
    const controller = new AbortController();
    void fetchIpCity(controller.signal).then((city) => {
      if (!city || controller.signal.aborted) return;
      // Don't override a place the visitor picked while the request was in flight.
      if (activeIdRef.current === initialActiveId)
        addAndActivate(ipCityToPlace(city));
      else addPlace(ipCityToPlace(city));
    });
    return () => controller.abort();
  }, [firstVisit, addAndActivate, addPlace, initialActiveId]);

  const removePlace = useCallback((id: string) => {
    if (placesRef.current.length <= 1) return;
    placesRef.current = placesRef.current.filter((p) => p.id !== id);
    setPlaces(placesRef.current);
  }, []);

  const value = useMemo(
    () => ({
      places,
      activePlace,
      setActivePlaceId: setActiveId,
      addPlace,
      removePlace,
      updatePlace,
      addAndActivate,
    }),
    [places, activePlace, addPlace, removePlace, updatePlace, addAndActivate],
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
